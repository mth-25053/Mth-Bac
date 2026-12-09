import { beforeEach, describe, expect, it, vi } from "vitest";

type Row = { key: string; attempts: number; windowStart: Date; blockedUntil: Date | null };
const rows = vi.hoisted(() => new Map<string, Row>());

vi.mock("@/lib/db", () => ({
  db: {
    loginThrottle: {
      findMany: async ({ where }: { where: { key: { in: string[] } } }) => where.key.in.flatMap((key) => (rows.has(key) ? [rows.get(key)!] : [])),
      findUnique: async ({ where }: { where: { key: string } }) => rows.get(where.key) ?? null,
      upsert: async ({ where, create }: { where: { key: string }; create: Row }) => { rows.set(where.key, { ...create, blockedUntil: create.blockedUntil ?? null }); },
      update: async ({ where, data }: { where: { key: string }; data: Partial<Row> }) => { rows.set(where.key, { ...rows.get(where.key)!, ...data }); },
      deleteMany: async ({ where }: { where: { key: string } }) => { rows.delete(where.key); }
    }
  }
}));

import { checkLoginThrottle, clearLoginThrottle, loginThrottlePolicies, recordLoginFailure } from "@/lib/security";

async function fail(ip: string, email: string, times: number) {
  for (let i = 0; i < times; i += 1) await recordLoginFailure(loginThrottlePolicies(ip, email));
}

describe("admin login throttle", () => {
  beforeEach(() => rows.clear());

  it("blocks one IP after 5 failures on the same email", async () => {
    await fail("1.1.1.1", "admin@x.mr", 4);
    expect(await checkLoginThrottle(loginThrottlePolicies("1.1.1.1", "admin@x.mr"))).toBe(true);
    await fail("1.1.1.1", "admin@x.mr", 1);
    expect(await checkLoginThrottle(loginThrottlePolicies("1.1.1.1", "admin@x.mr"))).toBe(false);
  });

  it("blocks an email targeted from many IPs, even from a fresh IP", async () => {
    for (let i = 0; i < 15; i += 1) await fail(`10.0.0.${i}`, "admin@x.mr", 1);
    expect(await checkLoginThrottle(loginThrottlePolicies("10.9.9.9", "admin@x.mr"))).toBe(false);
    expect(await checkLoginThrottle(loginThrottlePolicies("10.9.9.9", "other@x.mr"))).toBe(true);
  });

  it("blocks one IP spraying many emails", async () => {
    for (let i = 0; i < 20; i += 1) await fail("2.2.2.2", `guess${i}@x.mr`, 1);
    expect(await checkLoginThrottle(loginThrottlePolicies("2.2.2.2", "admin@x.mr"))).toBe(false);
    expect(await checkLoginThrottle(loginThrottlePolicies("3.3.3.3", "admin@x.mr"))).toBe(true);
  });

  it("a successful login resets only its own IP+email counter", async () => {
    await fail("1.1.1.1", "admin@x.mr", 3);
    await clearLoginThrottle(loginThrottlePolicies("1.1.1.1", "admin@x.mr"));
    expect(rows.has("1.1.1.1:admin@x.mr")).toBe(false);
    expect(rows.get("account:admin@x.mr")?.attempts).toBe(3);
  });
});
