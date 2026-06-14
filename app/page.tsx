"use client";

import { useEffect, useState } from "react";
import { comparePage, getPillarScore } from "@/lib/diff";
import { pages } from "@/lib/fixtures";
import type { Claim, ModelVersion, PageDiff } from "@/lib/types";

// Drop Wrodium's real extractor into src/extractor-bridge.ts; this UI reads only that bridge output.
const modelVersions: ModelVersion[] = ["v1", "v2"];

export default function Home() {
  const [runA, setRunA] = useState<ModelVersion>("v1");
  const [runB, setRunB] = useState<ModelVersion>("v2");
  const [submitted, setSubmitted] = useState({ runA: "v1" as ModelVersion, runB: "v2" as ModelVersion });
  const [expanded, setExpanded] = useState<string | null>("harbor-dental");
  const [diffs, setDiffs] = useState<PageDiff[]>([]);
  const driftedCount = diffs.filter((diff) => diff.drifted).length;
  const pageCount = diffs.length || pages.length;

  useEffect(() => {
    let comparisonCancelled = false;

    async function runComparison() {
      const pageDiffs = await Promise.all(pages.map((page) => comparePage(page, submitted.runA, submitted.runB)));

      if (!comparisonCancelled) {
        setDiffs(pageDiffs);
      }
    }

    runComparison();

    return () => {
      comparisonCancelled = true;
    };
  }, [submitted]);

  return (
    <main className="min-h-screen px-4 py-5 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-5">
        <header className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-end">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.12em] text-teal-700">Regression harness demo</p>
            <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Claim Drift Checker</h1>
          </div>
          <div className="rounded-md border border-slate-200 bg-white px-4 py-3 shadow-soft">
            <p className="text-lg font-semibold">
              {driftedCount} of {pageCount} pages drifted between {submitted.runA} and {submitted.runB}.
            </p>
          </div>
        </header>

        <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
          <aside className="h-fit rounded-md border border-slate-200 bg-white p-4 shadow-soft">
            <h2 className="text-base font-semibold">Comparison Setup</h2>
            <div className="mt-4 grid gap-4">
              <ModelSelect label="Run A" value={runA} onChange={setRunA} />
              <ModelSelect label="Run B" value={runB} onChange={setRunB} />
              <button
                type="button"
                onClick={() => setSubmitted({ runA, runB })}
                className="min-h-11 rounded-md bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2"
              >
                Run Comparison
              </button>
            </div>
          </aside>

          <section className="overflow-hidden rounded-md border border-slate-200 bg-white shadow-soft">
            <div className="grid grid-cols-[minmax(190px,1.5fr)_110px_120px_120px_110px] gap-3 border-b border-slate-200 bg-slate-100 px-4 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-slate-600 max-md:hidden">
              <span>Page</span>
              <span>Status</span>
              <span>Count Delta</span>
              <span>Jaccard</span>
              <span>JSON-LD</span>
            </div>
            <div className="divide-y divide-slate-200">
              {diffs.map((diff) => (
                <PageRow
                  key={diff.page.slug}
                  diff={diff}
                  expanded={expanded === diff.page.slug}
                  onToggle={() => setExpanded(expanded === diff.page.slug ? null : diff.page.slug)}
                />
              ))}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

function ModelSelect({
  label,
  value,
  onChange
}: {
  label: string;
  value: ModelVersion;
  onChange: (value: ModelVersion) => void;
}) {
  return (
    <label className="grid gap-2 text-sm font-medium text-slate-700">
      {label} model version
      <select
        value={value}
        onChange={(event) => onChange(event.target.value as ModelVersion)}
        className="h-11 rounded-md border border-slate-300 bg-white px-3 text-slate-950 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
      >
        {modelVersions.map((version) => (
          <option key={version} value={version}>
            {version}
          </option>
        ))}
      </select>
    </label>
  );
}

function PageRow({ diff, expanded, onToggle }: { diff: PageDiff; expanded: boolean; onToggle: () => void }) {
  return (
    <article>
      <button
        type="button"
        onClick={onToggle}
        className="grid w-full gap-3 px-4 py-4 text-left transition hover:bg-slate-50 md:grid-cols-[minmax(190px,1.5fr)_110px_120px_120px_110px] md:items-center"
      >
        <span className="min-w-0">
          <span className="block truncate font-semibold text-slate-950">{diff.page.url}</span>
          <span className="mt-1 block text-sm text-slate-500">{diff.runA.claims.length} claims vs {diff.runB.claims.length} claims</span>
        </span>
        <Badge tone={diff.drifted ? "amber" : "green"}>{diff.drifted ? "Drifted" : "Stable"}</Badge>
        <Metric label="Count Delta" value={formatDelta(diff.claimCountDelta)} />
        <Metric label="Jaccard" value={diff.jaccardSimilarity.toFixed(2)} />
        <Badge tone={diff.jsonLdFlags.length > 0 ? "red" : "blue"}>{diff.jsonLdFlags.length || "Valid"}</Badge>
      </button>
      {expanded ? <DiffDetails diff={diff} /> : null}
    </article>
  );
}

function DiffDetails({ diff }: { diff: PageDiff }) {
  return (
    <div className="grid gap-4 border-t border-slate-200 bg-slate-50 px-4 py-4 lg:grid-cols-[1.25fr_0.75fr]">
      <div className="grid gap-3">
        <h3 className="text-sm font-semibold uppercase tracking-[0.08em] text-slate-600">Claim Diff</h3>
        <div className="grid gap-3">
          {diff.removed.map((claim) => (
            <ClaimLine key={`removed-${claim.id}`} claim={claim} label="Removed" tone="red" />
          ))}
          {diff.added.map((claim) => (
            <ClaimLine key={`added-${claim.id}`} claim={claim} label="Added" tone="green" />
          ))}
          {diff.changed.map((change) => (
            <div key={`changed-${change.before.id}`} className="rounded-md border border-amber-200 bg-white p-3">
              <Badge tone="amber">Changed</Badge>
              <div className="mt-3 grid gap-2 text-sm">
                <p><span className="font-semibold">Before:</span> {change.before.text} <Score value={change.before.pillar} /></p>
                <p><span className="font-semibold">After:</span> {change.after.text} <Score value={change.after.pillar} /></p>
              </div>
            </div>
          ))}
          {!diff.drifted ? (
            <p className="rounded-md border border-emerald-200 bg-white p-3 text-sm text-slate-700">No added, removed, or changed claims for this comparison.</p>
          ) : null}
        </div>
      </div>

      <div className="grid gap-3 content-start">
        <h3 className="text-sm font-semibold uppercase tracking-[0.08em] text-slate-600">JSON-LD Validity</h3>
        <div className="rounded-md border border-slate-200 bg-white p-3">
          {diff.jsonLdFlags.length > 0 ? (
            <ul className="grid gap-2 text-sm text-slate-700">
              {diff.jsonLdFlags.map((flag) => (
                <li key={flag} className="border-l-4 border-red-400 pl-3">{flag}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-700">No structural flags found.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function ClaimLine({ claim, label, tone }: { claim: Claim; label: string; tone: "red" | "green" }) {
  return (
    <div className="rounded-md border border-slate-200 bg-white p-3">
      <Badge tone={tone}>{label}</Badge>
      <p className="mt-3 text-sm text-slate-800">{claim.text} <Score value={claim.pillar} /></p>
      <p className="mt-2 text-xs text-slate-500">Source span {claim.sourceSpan ?? "not provided"}</p>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <span className="flex items-center justify-between gap-3 text-sm md:block">
      <span className="font-medium text-slate-500 md:hidden">{label}</span>
      <span className="font-semibold text-slate-900">{value}</span>
    </span>
  );
}

function Badge({ children, tone }: { children: React.ReactNode; tone: "amber" | "blue" | "green" | "red" }) {
  const classes = {
    amber: "border-amber-300 bg-amber-50 text-amber-800",
    blue: "border-sky-300 bg-sky-50 text-sky-800",
    green: "border-emerald-300 bg-emerald-50 text-emerald-800",
    red: "border-red-300 bg-red-50 text-red-800"
  };

  return (
    <span className={`inline-flex w-fit min-w-16 items-center justify-center rounded-md border px-2.5 py-1 text-xs font-semibold ${classes[tone]}`}>
      {children}
    </span>
  );
}

function Score({ value }: { value?: string }) {
  const score = getPillarScore({ pillar: value });
  const displayValue = Number.isFinite(score) ? score.toFixed(2) : "n/a";

  return <span className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 text-xs font-semibold text-slate-600">pillar {displayValue}</span>;
}

function formatDelta(value: number) {
  return value > 0 ? `+${value}` : `${value}`;
}
