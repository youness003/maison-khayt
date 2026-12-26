import { preload } from "react-dom";

import { RailHero } from "@/components/rail/rail-hero";
import { SHEETS } from "@/lib/garments";

export default function HomePage() {
  preload(SHEETS.side, { as: "image", fetchPriority: "high" });
  preload(SHEETS.front, { as: "image", fetchPriority: "high" });
  return (
    <>
      <a href="#collection" className="skip-link">
        Passer à la collection
      </a>
      <RailHero />
      <main id="collection" tabIndex={-1} className="h-[600px]" />
    </>
  );
}
