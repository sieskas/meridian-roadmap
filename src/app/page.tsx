import { getRoadmapSnapshot } from "@/lib/queries";
import { MeridianApp } from "@/components/MeridianApp";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const initialSnapshot = getRoadmapSnapshot();
  return <MeridianApp initialSnapshot={initialSnapshot} />;
}
