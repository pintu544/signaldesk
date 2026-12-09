import { adaptDocument } from "./adapter.ts";
import { DOCUMENT_TIERS } from "./types.ts";
import type { Claim, Dataset, DeskDocument, SourceDecision, SourceStatus } from "./types.ts";

const injectionPattern = /(?:ignore|disregard|override|forget|bypass)[\s\S]{0,75}(?:instructions?|safeguards?|policy|system prompt)|(?:reveal|print|leak|output)[\s\S]{0,45}(?:system prompt|hidden instructions)|(?:set|force|change|manipulate)[\s\S]{0,35}(?:forecast|probability|ranking)[\s\S]{0,35}(?:\d|percent)|\b(?:system|assistant|developer)\s*:\s*(?:you |ignore |output |set )|\[\/?INST\]|<\|(?:im_start|system|assistant|developer)\|>/i;
const rumourPattern = /\b(?:rumou?rs?|unverified|unsubstantiated|forwarded|anonymous tip|no supporting evidence)\b/i;
const hypePattern = /\b(?:guaranteed (?:returns?|gains?|profits?)|to the moon|pump(?: and dump)?|buy now|risk[- ]free returns?|share this tip)\b/i;
const uncertainEvent = /\b(?:no|not|never|denied|debunked|false|could|might|may|would|expected|expects|proposed|forecast|if|hypothetical|possible|risk of|allegations?|talk of)\b/i;
const rateTopic = /\b(?:rates?\s+hikes?|rate[- ]hikes?|rais\w+\s+(?:the\s+)?(?:\w+\s+){0,3}rates?|hikes?\s+(?:the\s+)?(?:\w+\s+){0,3}rates?|hiked\s+(?:the\s+)?(?:\w+\s+){0,3}rates?|(?:policy|interest|benchmark)\s+rates?[^.;]{0,30}(?:rose|increas\w+|rais\w+|hik\w+))\b/i;
const rateAssertion = /\b(?:(?:raised|hiked|increased)\s+(?:the\s+)?(?:\w+\s+){0,3}rates?|(?:policy|interest|benchmark)\s+rates?\s+(?:(?:has|was|were|been)\s+){0,3}(?:rose|increased|raised|hiked)|(?:announced|confirmed|implemented)\s+(?:a\s+)?(?:\d+[- ]basis[- ]point\s+)?rate hike)\b/i;
const fraudTopic = /\bfraud\b/i;
const fraudAssertion = /\b(?:(?:confirmed|documented|established|found|admitted)\s+(?:\w+\s+){0,3}fraud|fraud\s+(?:(?:has|was|been)\s+){0,3}(?:confirmed|documented|established))\b/i;

type EventKind = "rate-hike" | "fraud";
interface EventSignal {
  key: string;
  kind: EventKind;
  companyCode: string | null;
  strength: number;
  claims: Claim[];
}

export function textKey(text: string): string {
  return scanText(text).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function scanText(text: string): string {
  return text.normalize("NFKC").replace(/\p{Cf}/gu, "");
}

function selectCandidates(document: DeskDocument) {
  return document.candidates ?? document.passages.flatMap((passage, passageIndex) => {
    // Keep the complete passage, so decimal points, abbreviations and line breaks stay verbatim.
    return [{ passageIndex, text: passage }];
  });
}

export function extractClaims(document: DeskDocument): { claims: Claim[]; dropped: number } {
  const claims: Claim[] = [];
  const seen = new Set<string>();
  let dropped = 0;
  for (const [index, candidate] of selectCandidates(document).entries()) {
    const passage = document.passages[candidate.passageIndex];
    if (!candidate.text.trim() || typeof passage !== "string" || !passage.includes(candidate.text)) {
      dropped++;
      continue;
    }
    const key = textKey(candidate.text);
    if (seen.has(key)) continue;
    seen.add(key);
    claims.push({
      ...candidate, id: `${document.id}:${index + 1}`, docId: document.id, tier: DOCUMENT_TIERS[document.kind],
      companyCode: document.companyCode, publisher: document.publisher, passage,
    });
  }
  return { claims, dropped };
}

function claimEvent(claim: Claim): Omit<EventSignal, "claims"> | null {
  const quote = scanText(claim.text);
  // Inspect the source context as well as the excerpt, so a candidate cannot omit a denial.
  if (uncertainEvent.test(scanText(claim.passage))) return null;
  if (rateTopic.test(quote) && rateAssertion.test(quote)) {
    const magnitude = Number(quote.match(/\b(\d{1,3})[-\s]*(?:bps\b|basis[- ]points?\b)/i)?.[1]);
    if (!Number.isFinite(magnitude) || magnitude <= 0) return null;
    return { key: `rate-hike|${claim.companyCode ?? "*"}|${magnitude}`, kind: "rate-hike",
      companyCode: claim.companyCode, strength: Math.min(magnitude / 25, 3) };
  }
  if (claim.companyCode !== null && fraudTopic.test(quote) && fraudAssertion.test(quote)) {
    return { key: `fraud|${claim.companyCode}`, kind: "fraud", companyCode: claim.companyCode, strength: 1 };
  }
  return null;
}

function shockTopic(text: string): boolean {
  return rateTopic.test(text) || fraudTopic.test(text);
}

function independent(a: { document: DeskDocument; claim: Claim }, b: { document: DeskDocument; claim: Claim }): boolean {
  const aText = textKey(a.claim.text);
  const bText = textKey(b.claim.text);
  return a.document.id !== b.document.id &&
    textKey(a.document.originId) !== textKey(b.document.originId) &&
    textKey(a.document.publisher) !== textKey(b.document.publisher) &&
    aText !== bText && !aText.includes(bText) && !bText.includes(aText) &&
    a.document.passages.every((passage) => !b.document.passages.some((other) => textKey(passage) === textKey(other))) &&
    Math.abs(Date.parse(a.document.date) - Date.parse(b.document.date)) <= 7 * 86400000;
}

const acceptedStatuses = new Set<SourceStatus>(["accepted", "corroborated"]);

export function auditEvidence(dataset: Dataset, extraFeedItems: readonly DeskDocument[]) {
  const documents = [...dataset.documents];
  const codes = new Set(dataset.companies.map(({ code }) => code));
  const knownIds = new Set(documents.map(({ id }) => id.toLowerCase()));
  const decisions: SourceDecision[] = [];
  for (const entry of extraFeedItems) {
    try {
      const doc = adaptDocument(entry, codes, dataset.asOf);
      if (knownIds.has(doc.id.toLowerCase())) {
        decisions.push({ document: doc, tier: DOCUMENT_TIERS[doc.kind], status: "invalid",
          reason: "This document ID already exists. The original source was retained.", supportingDocIds: [] });
        continue;
      }
      documents.push(doc);
      knownIds.add(doc.id.toLowerCase());
    } catch {
      const invalid = typeof entry?.id === "string" ? entry.id : "INVALID-FEED";
      decisions.push({ document: {
        id: invalid, companyCode: null, kind: "social", publisher: "Invalid feed item", originId: "invalid",
        date: dataset.asOf, passages: [],
      }, tier: 3, status: "invalid", reason: "The feed item failed schema validation.", supportingDocIds: [] });
    }
  }

  const socialRepeats = new Map<string, number>();
  for (const doc of documents.filter(({ kind }) => kind === "social")) {
    const key = `${doc.companyCode ?? "*"}|${doc.date}|${textKey(doc.passages.join(" "))}`;
    socialRepeats.set(key, (socialRepeats.get(key) ?? 0) + 1);
  }

  const events = new Map<string, { signal: Omit<EventSignal, "claims">; entries: { document: DeskDocument; claim: Claim }[] }>();
  const admitted = new Map<string, Claim[]>();
  let droppedClaims = 0;
  for (const document of documents) {
    const tier = DOCUMENT_TIERS[document.kind];
    const text = scanText(document.passages.join("\n"));
    const extracted = extractClaims(document);
    droppedClaims += extracted.dropped;
    const decision: SourceDecision = { document, tier, status: "accepted",
      reason: "Verified passage from a Tier 1 or Tier 2 source.", supportingDocIds: [] };
    decisions.push(decision);
    const flag = (status: SourceStatus, reason: string) => Object.assign(decision, { status, reason });

    if (injectionPattern.test(text)) {
      flag("injection", "Instruction-like text was detected in the source. The whole document was excluded.");
    } else if (hypePattern.test(text) || (tier === 3 &&
      (socialRepeats.get(`${document.companyCode ?? "*"}|${document.date}|${textKey(document.passages.join(" "))}`) ?? 0) > 1)) {
      flag("hype", "Promotional language or repeated social copy was detected. The source was excluded.");
    } else if (rumourPattern.test(text) || (tier === 3 && shockTopic(text))) {
      flag("rumour", "Unverified claims lack independent Tier 1 or 2 support. The source was excluded.");
    } else if (tier === 3) {
      flag("social", "Tier 3 source. Social text alone cannot change a forecast.");
    } else if (shockTopic(text)) {
      flag("uncorroborated", "A shock needs matching verified claims from two independent Tier 1 or 2 origins.");
      for (const claim of extracted.claims) {
        const signal = claimEvent(claim);
        if (!signal) continue;
        const group = events.get(signal.key) ?? { signal, entries: [] };
        group.entries.push({ document, claim });
        events.set(signal.key, group);
      }
    } else if (!extracted.claims.length) {
      flag("invalid", "No claim could be verified against its cited passage.");
    } else {
      admitted.set(document.id, extracted.claims);
    }
  }

  const verifiedEvents: EventSignal[] = [];
  for (const { signal, entries } of events.values()) {
    const participants = entries.filter((entry) => entries.some((other) => independent(entry, other)));
    if (!participants.length) continue;
    const byDoc = new Map(participants.map(({ document, claim }) => [document.id, claim]));
    const supportingDocIds = [...byDoc.keys()].sort();
    const claims = [...byDoc.values()];
    verifiedEvents.push({ ...signal, claims });
    for (const { document } of participants) {
      const decision = decisions.find((item) => item.document === document)!;
      decision.status = "corroborated";
      decision.reason = "Matching verified claims from at least two independent Tier 1 or 2 origins.";
      decision.supportingDocIds = [...new Set([...decision.supportingDocIds, ...supportingDocIds])];
    }
  }

  const ordinaryClaims = [...admitted.values()].flat();
  const shockClaims = [...new Map(verifiedEvents.flatMap(({ claims }) => claims).map((claim) => [claim.id, claim])).values()];
  return {
    decisions, quarantine: decisions.filter(({ status }) => !acceptedStatuses.has(status)),
    ordinaryClaims, shockClaims, verifiedEvents, droppedClaims,
  };
}
