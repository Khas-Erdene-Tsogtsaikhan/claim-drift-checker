import type { Claim } from "@/src/extractor-bridge";

export type { Claim } from "@/src/extractor-bridge";

export type ModelVersion = "v1" | "v2";

export type FixturePage = {
  slug: string;
  url: string;
  rawText: string;
  jsonLd: unknown;
};

export type ExtractionRun = {
  page: FixturePage;
  modelVersion: ModelVersion;
  claims: Claim[];
};

export type ClaimChange = {
  before: Claim;
  after: Claim;
  textChanged: boolean;
  pillarChanged: boolean;
};

export type PageDiff = {
  page: FixturePage;
  runA: ExtractionRun;
  runB: ExtractionRun;
  claimCountDelta: number;
  jaccardSimilarity: number;
  added: Claim[];
  removed: Claim[];
  changed: ClaimChange[];
  jsonLdFlags: string[];
  drifted: boolean;
};
