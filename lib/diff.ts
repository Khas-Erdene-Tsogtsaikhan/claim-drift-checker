import { runExtractor } from "@/src/extractor-bridge";
import { validateJsonLd } from "./jsonld";
import type { Claim, ClaimChange, FixturePage, ModelVersion, PageDiff } from "./types";

export async function comparePage(page: FixturePage, runAModel: ModelVersion, runBModel: ModelVersion): Promise<PageDiff> {
  const runA = { page, modelVersion: runAModel, claims: await runExtractor(page, runAModel) };
  const runB = { page, modelVersion: runBModel, claims: await runExtractor(page, runBModel) };
  const claimsA = new Map(runA.claims.map((claim) => [claim.id, claim]));
  const claimsB = new Map(runB.claims.map((claim) => [claim.id, claim]));
  const added = runB.claims.filter((claim) => !claimsA.has(claim.id));
  const removed = runA.claims.filter((claim) => !claimsB.has(claim.id));
  const changed: ClaimChange[] = runB.claims.flatMap((after) => {
    const before = claimsA.get(after.id);

    if (!before) {
      return [];
    }

    const textChanged = normalizeText(before.text) !== normalizeText(after.text);
    const pillarChanged = Math.abs(getPillarScore(before) - getPillarScore(after)) >= 0.1;

    return textChanged || pillarChanged ? [{ before, after, textChanged, pillarChanged }] : [];
  });

  const jaccardSimilarity = getJaccardSimilarity(runA.claims, runB.claims);
  const claimCountDelta = runB.claims.length - runA.claims.length;
  const jsonLdFlags = validateJsonLd(page.jsonLd);
  const drifted = added.length > 0 || removed.length > 0 || changed.length > 0 || claimCountDelta !== 0 || jaccardSimilarity < 0.98;

  return {
    page,
    runA,
    runB,
    claimCountDelta,
    jaccardSimilarity,
    added,
    removed,
    changed,
    jsonLdFlags,
    drifted
  };
}

function getJaccardSimilarity(claimsA: Claim[], claimsB: Claim[]) {
  const tokensA = new Set(claimsA.flatMap((claim) => tokenize(claim.text)));
  const tokensB = new Set(claimsB.flatMap((claim) => tokenize(claim.text)));
  const intersection = [...tokensA].filter((token) => tokensB.has(token)).length;
  const union = new Set([...tokensA, ...tokensB]).size;

  return union === 0 ? 1 : Number((intersection / union).toFixed(2));
}

function tokenize(text: string) {
  return normalizeText(text)
    .split(" ")
    .filter((token) => token.length > 2);
}

function normalizeText(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function getPillarScore(claim: Pick<Claim, "pillar">) {
  return Number.parseFloat(claim.pillar ?? "0");
}
