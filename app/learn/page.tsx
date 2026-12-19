import { Suspense } from "react";
import { LearnFromAddress } from "@/components/Learn";
import { metadataFor } from "@/lib/page-meta";

export const metadata = metadataFor(["learn"]);

export default function LearnPage() {
  return (
    <Suspense>
      <LearnFromAddress />
    </Suspense>
  );
}
