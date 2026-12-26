import Today from "@/components/Today";
import { metadataFor } from "@/lib/page-meta";

export const metadata = metadataFor(["today"]);

export default function TodayPage() {
  return <Today />;
}
