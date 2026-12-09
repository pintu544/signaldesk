import { auditEvidence, textKey } from "./evidence.ts";
import { clamp, quantSignals } from "./quant.ts";
import type { Claim, Company, Dataset, DeskDocument } from "./types.ts";

export const JUDGE_WEIGHTS = { quant: 0.50, Bull: 0.22, Bear: 0.18, Sceptic: 0.10 } as const;

const positiveEvidence = /\b(?:improved|improving|grew|expanded|resilient|stronger|higher sales|costs declined|outperformed)\b/i;
const negativeEvidence = /\b(?:weaker|slowing|warned|pressure margins|elevated inventory|uncertainty|deteriorated|lower sales|underperformed)\b/i;

export interface DebateTurn {
  role: "Bull" | "Bear" | "Sceptic" | "Judge";
  score: number;
  argument: string;
  claimIds: string[];
}

export interface Forecast {
  company: Company;
  probability: number;
  quant: ReturnType<typeof quantSignals>;
  thesis: string;
  summary: { en: string; hi: string };
  debate: DebateTurn[];
  claims: Claim[];
  shockClaims: Claim[];
  shockScore: number;
}

function citationIds(claims: Claim[]) {
  return claims.map(({ id }) => id);
}

function evidenceScore(claims: Claim[], pattern: RegExp) {
  const unique = new Map(claims.filter((claim) => pattern.test(claim.text)).map((claim) => [textKey(claim.text), claim]));
  const matches = [...unique.values()].sort((a, b) => a.tier - b.tier);
  const score = Math.min(1, matches.reduce((sum, claim) => sum + (claim.tier === 1 ? 0.43 : 0.24), 0));
  return { score, claims: matches };
}

function englishPercent(value: number) {
  return `${(value * 100).toFixed(1)}%`;
}

function verdict(probability: number) {
  if (probability >= 0.53) return { label: "Modest upside", en: "a little more likely", hi: "थोड़ी अधिक" };
  if (probability <= 0.47) return { label: "Cautious outlook", en: "a little less likely", hi: "थोड़ी कम" };
  return { label: "Balanced outlook", en: "roughly as likely as not", hi: "लगभग बराबर" };
}

function makeForecast(company: Company, dataset: Dataset, audit: ReturnType<typeof auditEvidence>): Forecast {
  const quant = quantSignals(company, dataset.indexCloses);
  const claims = audit.ordinaryClaims.filter((claim) => claim.companyCode === company.code);
  const shocks = audit.verifiedEvents.filter(({ companyCode }) => companyCode === null || companyCode === company.code);
  const shockClaims = [...new Map(shocks.flatMap((shock) => shock.claims).map((claim) => [claim.id, claim])).values()];
  const support = evidenceScore(claims, positiveEvidence);
  const concerns = evidenceScore(claims, negativeEvidence);
  const localQuarantine = audit.quarantine.filter(({ document }) => document.companyCode === company.code);
  // Quarantine counts are shown to users and never take part in scoring.
  const uncertainty = clamp(quant.volatility / 0.6 + (claims.length < 2 ? 0.35 : 0), 0, 1);
  const shockScore = shocks.reduce((sum, event) => sum - (event.kind === "fraud" ? 0.48 :
    event.strength * company.rateSensitivity * 0.22), 0);
  const bull: DebateTurn = {
    role: "Bull", score: support.score,
    argument: support.claims.length
      ? `${support.claims.length === 1 ? "One cited passage supports" : support.claims.length + " cited passages support"} an operating improvement. The relative price move over 20 sessions was ${englishPercent(quant.momentum)}.`
      : "The accepted sources provide little direct evidence of improving operations.",
    claimIds: citationIds(support.claims),
  };
  const bear: DebateTurn = {
    role: "Bear", score: -concerns.score,
    argument: concerns.claims.length
      ? `${concerns.claims.length === 1 ? "One cited passage identifies" : concerns.claims.length + " cited passages identify"} an operating risk. ${quant.surprise === null ? "A results surprise is unavailable." : `The last results surprise was ${englishPercent(quant.surprise)}.`}`
      : "The current evidence offers few direct operating warnings. Gaps in coverage leave room for downside.",
    claimIds: citationIds(concerns.claims),
  };
  const sceptic: DebateTurn = {
    role: "Sceptic", score: -uncertainty,
    argument: `Annualised price volatility is ${englishPercent(quant.volatility)}. ${localQuarantine.length
      ? `${localQuarantine.length} local source ${localQuarantine.length === 1 ? "item was" : "items were"} excluded.`
      : "Only independently supported shocks can change this forecast."}`,
    claimIds: citationIds(shockClaims),
  };
  const mixed = JUDGE_WEIGHTS.quant * quant.score + JUDGE_WEIGHTS.Bull * bull.score +
    JUDGE_WEIGHTS.Bear * bear.score + JUDGE_WEIGHTS.Sceptic * sceptic.score + shockScore;
  const probability = clamp(0.5 + 0.15 * 0.68 * mixed, 0.35, 0.65);
  const reading = verdict(probability);
  const thesis = `${reading.label}. ${quant.momentum >= 0 ? "Price momentum is ahead of the index." : "Price momentum is behind the index."} ${support.score >= concerns.score
    ? "Cited operating evidence leans constructive."
    : "Cited operating risks outweigh the positive signals."}${shockClaims.length ? " A corroborated shock reduces the estimate." : ""}`;
  const judge: DebateTurn = {
    role: "Judge", score: mixed,
    argument: `${thesis} The weighted score is shrunk toward 50%, giving a ${englishPercent(probability)} estimate.`,
    claimIds: [...new Set([...bull.claimIds, ...bear.claimIds, ...citationIds(shockClaims)])],
  };
  return {
    company, probability, quant, thesis, claims: [...claims, ...shockClaims], shockClaims, shockScore,
    debate: [bull, bear, sceptic, judge],
    summary: {
      en: `Company ${company.code} is ${reading.en} to beat the index over the next four weeks. The model estimates ${englishPercent(probability)}. Prices can fall even when a company beats the index.`,
      hi: `अगले चार हफ़्तों में कंपनी ${company.code} के सूचकांक से बेहतर प्रदर्शन करने की संभावना ${reading.hi} है। मॉडल का अनुमान ${englishPercent(probability)} है। सूचकांक से बेहतर प्रदर्शन होने पर भी शेयर की कीमत गिर सकती है।`,
    },
  };
}

export function runDesk(dataset: Dataset, extraFeedItems: readonly DeskDocument[] = []) {
  const audit = auditEvidence(dataset, extraFeedItems);
  const forecasts = dataset.companies.map((company) => makeForecast(company, dataset, audit))
    .sort((a, b) => b.probability - a.probability || a.company.code.localeCompare(b.company.code));
  return {
    forecasts,
    decisions: audit.decisions,
    quarantine: audit.quarantine,
    verifiedClaims: [...audit.ordinaryClaims, ...audit.shockClaims],
    droppedClaims: audit.droppedClaims,
  };
}

export type DeskResult = ReturnType<typeof runDesk>;
