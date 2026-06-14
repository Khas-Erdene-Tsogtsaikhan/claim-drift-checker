import evergreen from "@/public/fixtures/evergreen-roofing.json";
import harbor from "@/public/fixtures/harbor-dental.json";
import metro from "@/public/fixtures/metro-language-academy.json";
import pine from "@/public/fixtures/pine-state-solar.json";
import type { FixturePage } from "./types";

export const pages: FixturePage[] = [
  { slug: "evergreen-roofing", ...evergreen },
  { slug: "harbor-dental", ...harbor },
  { slug: "pine-state-solar", ...pine },
  { slug: "metro-language-academy", ...metro }
];
