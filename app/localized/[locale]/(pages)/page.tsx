import { notFound } from "next/navigation";
import { HomeView } from "@/components/pages/home-view";
import { isLocale } from "@/lib/public-routes";

export const revalidate = 300;

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <HomeView locale={locale} />;
}
