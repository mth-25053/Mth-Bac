import { RosterView, rosterMetadata, type RosterParams } from "@/components/pages/roster-view";

export const revalidate = 300;

export function generateStaticParams() {
  return [];
}

export function generateMetadata({ params }: { params: Promise<RosterParams> }) {
  return rosterMetadata(params);
}

export default function SchoolPage({ params }: { params: Promise<RosterParams> }) {
  return <RosterView kind="school" params={params} />;
}
