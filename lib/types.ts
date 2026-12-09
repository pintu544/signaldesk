export const DOCUMENT_TIERS = { filing: 1, transcript: 1, rss: 2, macro: 2, social: 3 } as const;

export type DocumentKind = keyof typeof DOCUMENT_TIERS;
export type Tier = (typeof DOCUMENT_TIERS)[DocumentKind];

export interface ResultReport {
  date: string;
  actual: number;
  expected: number;
}

export interface Company {
  code: string;
  sector: string;
  closes: number[];
  results: ResultReport[];
  rateSensitivity: number;
}

export interface ClaimCandidate {
  passageIndex: number;
  text: string;
}

export interface DeskDocument {
  id: string;
  companyCode: string | null;
  kind: DocumentKind;
  publisher: string;
  originId: string;
  date: string;
  passages: string[];
  candidates?: ClaimCandidate[];
}

export interface Dataset {
  version: 1;
  provenance: "synthetic" | "organiser";
  asOf: string;
  dates: string[];
  indexCloses: number[];
  companies: Company[];
  documents: DeskDocument[];
}

export interface Claim extends ClaimCandidate {
  id: string;
  docId: string;
  tier: Tier;
  companyCode: string | null;
  publisher: string;
  passage: string;
}

export type SourceStatus = "accepted" | "corroborated" | "social" | "rumour" | "hype" | "injection" | "uncorroborated" | "invalid";

export interface SourceDecision {
  document: DeskDocument;
  tier: Tier;
  status: SourceStatus;
  reason: string;
  supportingDocIds: string[];
}
