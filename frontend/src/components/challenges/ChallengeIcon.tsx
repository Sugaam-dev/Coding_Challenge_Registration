import React from "react";
import { Pill, Droplets, BookOpen, ShieldAlert } from "lucide-react";

export function ChallengeIcon({ slug, className = "h-6 w-6" }: { slug: string; className?: string }) {
  switch (slug) {
    case "medicine":
      return <Pill className={className} />;
    case "water":
      return <Droplets className={className} />;
    case "reading":
      return <BookOpen className={className} />;
    case "fraud":
      return <ShieldAlert className={className} />;
    default:
      return <Pill className={className} />;
  }
}
