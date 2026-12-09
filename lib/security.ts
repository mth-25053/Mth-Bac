import { db } from "@/lib/db";

const WINDOW_MS = 15 * 60 * 1000;

export function clientIp(request: Request) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}

type ThrottlePolicy = { key: string; maxAttempts: number; blockMs: number };

/**
 * Three independent counters guard the admin login (all must allow the attempt):
 * - this IP + this email: the original per-attacker limit;
 * - this email from any IP: stops a password-guessing campaign spread over many IPs;
 * - this IP for any email: stops one IP spraying guesses across many emails.
 */
export function loginThrottlePolicies(ip: string, email: string): ThrottlePolicy[] {
  return [
    { key: `${ip}:${email}`, maxAttempts: 5, blockMs: 30 * 60 * 1000 },
    { key: `account:${email}`, maxAttempts: 15, blockMs: 15 * 60 * 1000 },
    { key: `ip:${ip}`, maxAttempts: 20, blockMs: 30 * 60 * 1000 }
  ];
}

export async function checkLoginThrottle(policies: ThrottlePolicy[]) {
  const now = new Date();
  const records = await db.loginThrottle.findMany({ where: { key: { in: policies.map((policy) => policy.key) } } });
  return records.every((record) => !record.blockedUntil || record.blockedUntil <= now);
}

async function recordFailure({ key, maxAttempts, blockMs }: ThrottlePolicy, now: Date) {
  const record = await db.loginThrottle.findUnique({ where: { key } });
  if (!record || now.getTime() - record.windowStart.getTime() > WINDOW_MS) {
    await db.loginThrottle.upsert({ where: { key }, create: { key, attempts: 1, windowStart: now }, update: { attempts: 1, windowStart: now, blockedUntil: null } });
    return;
  }
  const attempts = record.attempts + 1;
  await db.loginThrottle.update({ where: { key }, data: { attempts, blockedUntil: attempts >= maxAttempts ? new Date(now.getTime() + blockMs) : null } });
}

export async function recordLoginFailure(policies: ThrottlePolicy[]) {
  const now = new Date();
  await Promise.all(policies.map((policy) => recordFailure(policy, now)));
}

/** After a successful login only the per-IP+email counter resets: the wider counters keep counting a campaign that happens to include one legitimate login. */
export async function clearLoginThrottle(policies: ThrottlePolicy[]) {
  await db.loginThrottle.deleteMany({ where: { key: policies[0].key } });
}

export function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (!origin || !host) return false;
  try { return new URL(origin).host === host; } catch { return false; }
}
