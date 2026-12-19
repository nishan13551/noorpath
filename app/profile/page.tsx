import Profile from "@/components/Profile";
import { metadataFor } from "@/lib/page-meta";

export const metadata = metadataFor(["profile"]);

export default function ProfilePage() {
  return <Profile />;
}
