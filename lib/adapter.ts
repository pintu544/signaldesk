import { DOCUMENT_TIERS } from "./types.ts";
import type { ClaimCandidate, Company, Dataset, DeskDocument, DocumentKind, ResultReport } from "./types.ts";

function invalid(path: string, message: string): never {
  throw new TypeError(`Invalid SignalDesk dataset at ${path}: ${message}`);
}

function record(value: unknown, path: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) invalid(path, "expected an object");
  return value as Record<string, unknown>;
}

function array(value: unknown, path: string): unknown[] {
  if (!Array.isArray(value)) invalid(path, "expected an array");
  return value;
}

function string(value: unknown, path: string): string {
  if (typeof value !== "string" || !value.trim()) invalid(path, "expected non-empty text");
  return value;
}

function date(value: unknown, path: string): string {
  const day = string(value, path);
  const parsed = new Date(day);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(parsed.valueOf()) ||
      parsed.toISOString().slice(0, 10) !== day) invalid(path, "expected a valid YYYY-MM-DD date");
  return day;
}

function number(value: unknown, path: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) invalid(path, "expected a finite number");
  return value;
}

function identifier(value: unknown, path: string): string {
  const id = string(value, path);
  if (!/^[a-z0-9][a-z0-9_.-]{0,63}$/i.test(id)) invalid(path, "expected a stable identifier");
  return id;
}

function unique(items: string[], path: string) {
  if (new Set(items.map((item) => item.toLowerCase())).size !== items.length) invalid(path, "identifiers must be unique");
}

function prices(value: unknown, length: number, path: string): number[] {
  const values = array(value, path);
  if (values.length !== length) invalid(path, "closes must align with dates");
  return values.map((entry, index) => {
    const close = number(entry, `${path}[${index}]`);
    if (close < 0.000001 || close > 1e12) invalid(path, "closes must be between 0.000001 and 1 trillion");
    return close;
  });
}

export function adaptDocument(value: unknown, companyCodes: ReadonlySet<string>, asOf: string, path = "document"): DeskDocument {
  const input = record(value, path);
  const id = identifier(input.id, `${path}.id`);
  const companyCode = input.companyCode === null ? null : string(input.companyCode, `${path}.companyCode`);
  if (companyCode !== null && !companyCodes.has(companyCode)) invalid(path, "unknown company code");
  const kind = string(input.kind, `${path}.kind`);
  if (!Object.hasOwn(DOCUMENT_TIERS, kind)) invalid(path, "unknown document kind");
  const published = date(input.date, `${path}.date`);
  if (published > asOf) invalid(path, "document is published after asOf");
  const passages = array(input.passages, `${path}.passages`).map((item, index) => string(item, `${path}.passages[${index}]`));
  if (!passages.length) invalid(path, "expected at least one passage");

  const candidates = input.candidates === undefined ? undefined : array(input.candidates, `${path}.candidates`).map((item, index): ClaimCandidate => {
    const location = `${path}.candidates[${index}]`;
    const entry = record(item, location);
    const passageIndex = number(entry.passageIndex, `${location}.passageIndex`);
    if (!Number.isSafeInteger(passageIndex) || passageIndex < 0) invalid(location, "expected a non-negative passage index");
    return { passageIndex, text: string(entry.text, `${location}.text`) };
  });

  return {
    id, companyCode, kind: kind as DocumentKind, date: published, passages, ...(candidates === undefined ? {} : { candidates }),
    publisher: string(input.publisher, `${path}.publisher`).trim(),
    originId: identifier(input.originId, `${path}.originId`).toLowerCase(),
  };
}

export function adaptDataset(value: unknown): Dataset {
  const input = record(value, "dataset");
  if (input.version !== 1) invalid("version", "expected schema version 1");
  if (input.provenance !== "synthetic" && input.provenance !== "organiser") invalid("provenance", "expected synthetic or organiser");
  const asOf = date(input.asOf, "asOf");
  const dates = array(input.dates, "dates").map((day, index) => date(day, `dates[${index}]`));
  if (dates.length < 21 || dates.at(-1) !== asOf || dates.some((day, i) => i > 0 && day <= dates[i - 1])) {
    invalid("dates", "expected at least 21 strictly increasing dates ending on asOf");
  }
  const indexCloses = prices(input.indexCloses, dates.length, "indexCloses");
  const sectors = new Map<string, string>();
  const companies = array(input.companies, "companies").map((item, i): Company => {
    const path = `companies[${i}]`;
    const entry = record(item, path);
    const code = identifier(entry.code, `${path}.code`);
    const sectorLabel = string(entry.sector, `${path}.sector`).trim();
    const sectorKey = sectorLabel.replace(/\s+/g, " ").toLowerCase();
    const sector = sectors.get(sectorKey) ?? sectorLabel;
    sectors.set(sectorKey, sector);
    const rateSensitivity = entry.rateSensitivity === undefined ? 1 : number(entry.rateSensitivity, `${path}.rateSensitivity`);
    if (rateSensitivity < 0.1 || rateSensitivity > 3) invalid(path, "rateSensitivity must be between 0.1 and 3");
    const results = array(entry.results ?? [], `${path}.results`).map((item, index): ResultReport => {
      const location = `${path}.results[${index}]`;
      const report = record(item, location);
      const published = date(report.date, `${location}.date`);
      if (published > asOf) invalid(location, "result is published after asOf");
      return {
        date: published,
        actual: number(report.actual, `${location}.actual`),
        expected: number(report.expected, `${location}.expected`),
      };
    }).sort((a, b) => a.date.localeCompare(b.date));
    unique(results.map((report) => report.date), `${path}.results`);
    return { code, sector, closes: prices(entry.closes, dates.length, `${path}.closes`), results, rateSensitivity };
  });
  if (!companies.length) invalid("companies", "expected at least one company");
  unique(companies.map((company) => company.code), "companies");
  const companyCodes = new Set(companies.map(({ code }) => code));
  const documents = array(input.documents, "documents").map((item, index) => adaptDocument(item, companyCodes, asOf, `documents[${index}]`));
  unique(documents.map((doc) => doc.id), "documents");
  return { version: 1, provenance: input.provenance, asOf, dates, indexCloses, companies, documents };
}
