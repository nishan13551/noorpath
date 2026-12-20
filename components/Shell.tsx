"use client";
import { BookOpen } from "lucide-react";
import PulseShell from "./designs/PulseShell";

export function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <BookOpen size={20} />
    </span>
  );
}

/** The site has one interface: Pulse. */
export default function Shell({ children }: { children: React.ReactNode }) {
  return <PulseShell>{children}</PulseShell>;
}
