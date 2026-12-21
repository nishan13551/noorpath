import Ramadan from "@/components/Ramadan";
import { metadataFor } from "@/lib/page-meta";

export const metadata = metadataFor(["ramadan"]);

export default function RamadanPage() {
  return <Ramadan />;
}
