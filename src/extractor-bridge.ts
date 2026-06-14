import { seededRandom } from "@/lib/rng";

/**
 * ┌─────────────────────────────────────────────────────────────┐
 * │  WRODIUM EXTRACTOR GOES HERE — this is the only file to edit │
 * └─────────────────────────────────────────────────────────────┘
 * Replace the body of `runExtractor` with a call to Wrodium's real
 * extractor. Keep the return type (Claim[]) the same and the rest of
 * the harness works unchanged.
 */

export interface Claim {
  id: string;
  text: string;
  sourceSpan?: string;
  pillar?: string;
}

export interface ExtractorInput {
  url: string;
  rawText: string;
  jsonLd?: unknown;
}

interface MockClaimSeed extends Claim {
  phrase: string;
  pillarBase: number;
}

const mockClaimsByPage: Record<string, MockClaimSeed[]> = {
  "evergreen-roofing": [
    { id: "roof-services", text: "Installs asphalt and metal roofs for residential homes.", phrase: "installs asphalt and metal roofs", pillarBase: 0.91 },
    { id: "workmanship-warranty", text: "Offers a 10-year workmanship warranty.", phrase: "10-year workmanship warranty", pillarBase: 0.95 },
    { id: "emergency-repair", text: "Provides emergency leak repairs within 24 hours.", phrase: "emergency leak repairs within 24 hours", pillarBase: 0.89 }
  ],
  "harbor-dental": [
    { id: "dental-services", text: "Provides family dentistry, same-day crowns, and clear aligner consultations.", phrase: "family dentistry, same-day crowns, and clear aligner consultations", pillarBase: 0.92 },
    { id: "insurance", text: "Accepts most major PPO insurance plans.", phrase: "most major PPO insurance plans are accepted", pillarBase: 0.86 },
    { id: "saturday-hours", text: "Lists Saturday appointments from 9 AM to 1 PM.", phrase: "Saturday appointments from 9 AM to 1 PM", pillarBase: 0.83 }
  ],
  "pine-state-solar": [
    { id: "solar-design", text: "Designs rooftop solar systems and battery backup packages.", phrase: "designs rooftop solar systems and battery backup packages", pillarBase: 0.9 },
    { id: "production-estimate", text: "Provides a production estimate before contract signing.", phrase: "production estimate before contract signing", pillarBase: 0.88 },
    { id: "monitoring", text: "Includes panel monitoring for the first year.", phrase: "panel monitoring for the first year", pillarBase: 0.82 }
  ],
  "metro-language-academy": [
    { id: "course-offerings", text: "Offers evening Spanish, Mandarin, and French classes for adults.", phrase: "evening Spanish, Mandarin, and French classes for adults", pillarBase: 0.93 },
    { id: "placement-tests", text: "Provides free placement tests.", phrase: "Placement tests are free", pillarBase: 0.8 },
    { id: "class-size", text: "Caps class sizes at 12 students.", phrase: "class sizes are capped at 12 students", pillarBase: 0.87 }
  ]
};

export async function runExtractor(input: ExtractorInput, modelVersion: string): Promise<Claim[]> {
  // Real integration slot:
  // return wrodiumExtractor.extract({ url: input.url, text: input.rawText, jsonLd: input.jsonLd });
  const pageKey = getPageKey(input.url);
  const random = seededRandom(`${pageKey}:${modelVersion}`);
  let claimSeeds = [...(mockClaimsByPage[pageKey] ?? [])];

  if (modelVersion === "v2" && pageKey === "harbor-dental") {
    claimSeeds = claimSeeds
      .filter((claim) => claim.id !== "insurance")
      .map((claim) =>
        claim.id === "saturday-hours"
          ? { ...claim, text: "Offers Saturday appointment windows between 9 AM and 1 PM.", pillarBase: 0.72 }
          : claim
      );
  }

  if (modelVersion === "v2" && pageKey === "pine-state-solar") {
    claimSeeds = claimSeeds.map((claim) =>
      claim.id === "production-estimate"
        ? { ...claim, text: "Shares a solar production estimate before customers sign.", pillarBase: 0.74 }
        : claim.id === "monitoring"
          ? { ...claim, pillarBase: 0.69 }
          : claim
    );
  }

  return claimSeeds.map((claim) => {
    const phraseStart = input.rawText.toLowerCase().indexOf(claim.phrase.toLowerCase());
    const sourceStart = Math.max(0, phraseStart);
    const sourceEnd = phraseStart >= 0 ? sourceStart + claim.phrase.length : Math.min(input.rawText.length, sourceStart + claim.text.length);
    const jitter = Math.round((random() - 0.5) * 2) / 100;

    return {
      id: claim.id,
      text: claim.text,
      sourceSpan: `${sourceStart}-${sourceEnd}`,
      pillar: clampScore(claim.pillarBase + jitter).toFixed(2)
    };
  });
}

function getPageKey(url: string) {
  return url.split("/").filter(Boolean).at(-1) ?? "";
}

function clampScore(value: number) {
  return Math.max(0, Math.min(1, Number(value.toFixed(2))));
}
