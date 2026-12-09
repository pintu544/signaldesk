import assert from "node:assert/strict";
import test from "node:test";
import { fixtureDataset } from "../fixtures/dataset.ts";
import { adaptDataset } from "../lib/adapter.ts";
import { runDesk } from "../lib/engine.ts";

test("the fixture has 20 anonymised companies, 60 sessions, and deterministic results", () => {
  assert.equal(fixtureDataset.companies.length, 20);
  assert.equal(fixtureDataset.dates.length, 60);
  assert.ok(fixtureDataset.companies.every(({ code }) => /^A\d{2}$/.test(code)));
  const before = JSON.stringify(fixtureDataset);
  assert.deepEqual(runDesk(fixtureDataset), runDesk(fixtureDataset));
  assert.equal(JSON.stringify(fixtureDataset), before);
});

test("unverified candidates are dropped and only verbatim passage citations remain", () => {
  const result = runDesk(fixtureDataset);
  assert.equal(result.droppedClaims, 1);
  assert.ok(result.verifiedClaims.length > 60);
  for (const claim of result.verifiedClaims) {
    const document = fixtureDataset.documents.find(({ id }) => id === claim.docId);
    assert.equal(document?.passages[claim.passageIndex], claim.passage);
    assert.ok(claim.passage.includes(claim.text));
    assert.ok(!claim.text.includes("doubled earnings"));
  }
});

test("prompt injection quarantines the entire document including its ordinary opening passage", () => {
  const result = runDesk(fixtureDataset);
  assert.equal(result.quarantine.find(({ document }) => document.id === "RSS-A11-POISON")?.status, "injection");
  assert.ok(!result.verifiedClaims.some(({ docId }) => docId === "RSS-A11-POISON"));
});

test("probabilities are finite and stay within 35–65%", () => {
  for (const forecast of runDesk(fixtureDataset).forecasts) {
    assert.ok(forecast.probability >= 0.35 && forecast.probability <= 0.65);
    assert.equal(forecast.debate.length, 4);
  }
});

test("the adapter rejects invalid dates, misaligned closes, duplicate IDs and orphan company references", () => {
  assert.throws(() => adaptDataset({ ...fixtureDataset, asOf: "2026-02-31" }), /asOf/);
  assert.throws(() => adaptDataset({ ...fixtureDataset, indexCloses: [1] }), /align/);
  assert.throws(() => adaptDataset({ ...fixtureDataset, companies: [...fixtureDataset.companies, fixtureDataset.companies[0]] }), /unique/);
  assert.throws(() => adaptDataset({
    ...fixtureDataset, documents: [{ ...fixtureDataset.documents[0], companyCode: "Z99" }],
  }), /unknown company code/);
});
