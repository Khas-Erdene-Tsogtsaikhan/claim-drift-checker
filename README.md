# Claim Drift Checker

Claim Drift Checker is a schema-agnostic regression harness that catches when claim extraction drifts across runs or model versions.

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

The demo uses four committed synthetic fixtures in `public/fixtures`. It does not need API keys, scraping, model calls, or environment variables.

## Plug in your extractor

Edit one file: `src/extractor-bridge.ts`.

Keep this function signature:

```ts
export async function runExtractor(input: ExtractorInput, modelVersion: string): Promise<Claim[]>
```

Keep this return shape:

```ts
export interface Claim {
  id: string;
  text: string;
  sourceSpan?: string;
  pillar?: string;
}
```

Replace the mock body of `runExtractor` with Wrodium's extractor call. Everything else in the harness reads `Claim[]` from that file and stays unchanged.
