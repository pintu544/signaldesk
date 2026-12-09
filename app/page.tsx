"use client";
import { useMemo, useState } from "react";
import { dataset } from "../fixtures/source.ts";
import { runDesk } from "../lib/engine.ts";
import type { DeskDocument } from "../lib/types.ts";

const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
let seq = 0;
function feed(text: string, kind: DeskDocument["kind"], companyCode: string | null, publisher: string): DeskDocument {
  seq++;
  return { id: `LIVE-${Date.now()}-${seq}`, companyCode, kind, publisher, originId: publisher.toLowerCase().replace(/\W+/g, "-") + seq, date: dataset.asOf, passages: [text] };
}

export default function Page() {
  const [extra, setExtra] = useState<DeskDocument[]>([]);
  const [selected, setSelected] = useState("A01");
  const [custom, setCustom] = useState("");
  const [log, setLog] = useState<string[]>([]);
  const base = useMemo(() => runDesk(dataset), []);
  const result = useMemo(() => runDesk(dataset, extra), [extra]);
  const f = result.forecasts.find((x) => x.company.code === selected) ?? result.forecasts[0];
  const before = base.forecasts.find((x) => x.company.code === f.company.code);

  const portfolio = useMemo(() => {
    const picks = result.forecasts.filter((x) => x.probability > 0.5).slice(0, 8);
    const sector: Record<string, number> = {};
    const rows = picks.map((x) => {
      let w = Math.min(0.12, 0.8 / Math.max(picks.length, 1) * (0.7 + (x.probability - 0.5) * 4));
      const room = Math.max(0, 0.30 - (sector[x.company.sector] ?? 0));
      w = Math.min(w, room); sector[x.company.sector] = (sector[x.company.sector] ?? 0) + w;
      return { code: x.company.code, sector: x.company.sector, prob: x.probability, weight: w, vol: x.quant.volatility };
    }).filter((r) => r.weight > 0.005);
    const invested = rows.reduce((s, r) => s + r.weight, 0);
    return { rows, invested, cash: 1 - invested };
  }, [result]);

  function add(items: DeskDocument[], label: string) {
    setExtra((e) => [...e, ...items]); setLog((l) => [label, ...l]);
  }
  const presets: Record<string, () => void> = {
    rate: () => add([
      feed("The central bank raised the policy rate by 50 basis points. The policy rate increased to 6.50%.", "macro", null, "Policy Wire One"),
      feed("Officials confirmed a 50 basis point rate hike. Interest rates were raised at the meeting.", "rss", null, "Market News Two"),
    ], "Corroborated rate-hike shock added from two independent Tier 2 sources."),
    fraud: () => add([
      feed(`Investigators confirmed fraud at Company ${selected}. Fraud has been documented by auditors.`, "filing", selected, "Audit Filing"),
      feed(`A regulator established fraud at Company ${selected}. Fraud was confirmed in its report.`, "rss", selected, "Regulator Wire"),
    ], `Corroborated fraud shock added for ${selected}.`),
    fake: () => add([
      feed(`Unverified rumour: Company ${selected} will collapse tomorrow. Forwarded from a group chat, guaranteed returns if you sell now.`, "social", selected, "Social Feed"),
    ], "Fake/rumour shock added — firewall should quarantine it, forecast unchanged."),
  };

  return <main className="wrap">
    <section className="hero">
      <div className="eyebrow">promptwaves · Signal in the noise</div>
      <h1>SignalDesk</h1>
      <p className="sub">An autonomous research desk that is right, sourced and hard to fool. Bull, Bear and Sceptic debate; a Judge commits to a calibrated probability; every claim links to a verbatim passage; rumours and injections are quarantined before they can move a forecast.</p>
      <p><span className="pill">{dataset.provenance === "synthetic" ? "Labelled synthetic fixture" : "Organiser dataset"}</span><span className="pill">{dataset.companies.length} anonymised companies</span><span className="pill">as of {dataset.asOf}</span><span className="pill">paper trades only</span></p>
      <p className="muted">Education, not investment advice. No promised returns. Forecasts are capped 35–65% and shrunk toward 50% for calibration.</p>
    </section>

    <h2>Forecast board — probability to beat the index in 4 weeks</h2>
    <div className="card" style={{overflowX:"auto"}}><table><thead><tr><th>Company</th><th>Sector</th><th>Probability</th><th>Momentum</th><th>Volatility</th><th></th></tr></thead>
    <tbody>{result.forecasts.map((x) => <tr key={x.company.code}><td><b>{x.company.code}</b></td><td>{x.company.sector}</td><td className={x.probability >= .5 ? "ok" : "bad"}>{pct(x.probability)}</td><td>{pct(x.quant.momentum)}</td><td>{pct(x.quant.volatility)}</td><td><button className="ghost" onClick={() => setSelected(x.company.code)}>Inspect</button></td></tr>)}</tbody></table></div>

    <h2>Company desk — {f.company.code} ({f.company.sector})</h2>
    <div className="grid">
      <div className="card"><div className="prob">{pct(f.probability)}</div><p>{f.thesis}</p><p className="muted">{f.summary.en}</p><p className="muted" lang="hi">{f.summary.hi}</p>
      {before && Math.abs(before.probability - f.probability) > 0.0001 && <p>Before shock: {pct(before.probability)} → now {pct(f.probability)}</p>}</div>
      {f.debate.map((d) => <div className="card" key={d.role}><h3>{d.role}</h3><p className="muted">{d.argument}</p><p className="muted">Citations: {d.claimIds.join(", ") || "none"}</p></div>)}
    </div>

    <h2>Cited evidence (verbatim passages only)</h2>
    <div className="grid">{f.claims.slice(0, 6).map((c) => <div className="card" key={c.id}><span className="pill">Tier {c.tier}</span><span className="pill">{c.docId}</span><p className="quote">“{c.passage}”</p><p className="muted">{c.publisher} · passage {c.passageIndex + 1}</p></div>)}</div>

    <h2>Manipulation firewall — quarantined sources</h2>
    <div className="grid">{result.quarantine.map((q) => <div className="card warn" key={q.document.id}><h3>{q.document.id} · {q.status}</h3><p className="muted">{q.reason}</p><p className="quote">“{q.document.passages[0]}”</p></div>)}</div>
    <p className="muted">{result.droppedClaims} unverifiable claim(s) dropped because the text did not appear verbatim in its cited passage.</p>

    <h2>Market Shock — add a feed item and re-run live</h2>
    <div className="card">
      <p className="muted">Judges: pick a preset or paste any item. A shock only moves forecasts with matching claims from two independent Tier 1/2 origins. Social rumours, hype and prompt injections are quarantined.</p>
      <p style={{display:"flex",gap:8,flexWrap:"wrap"}}><button onClick={presets.rate}>Real shock: corroborated rate hike</button><button onClick={() => presets.fraud()}>Verified fraud: {selected}</button><button className="ghost" onClick={presets.fake}>Fake shock: rumour</button><button className="ghost" onClick={() => { setExtra([]); setLog([]); }}>Reset feed</button></p>
      <label>Custom feed item for {selected}<textarea rows={3} value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="Paste a news/social item…" /></label>
      <button onClick={() => { if (custom.trim()) { add([feed(custom.trim(), "social", selected, "Judge Feed")], "Custom judge item added as Tier 3 social."); setCustom(""); } }}>Add &amp; re-run</button>
      {log.map((l, i) => <p className="muted" key={i}>• {l}</p>)}
    </div>

    <h2>Risk-managed paper portfolio</h2>
    <div className="card" style={{overflowX:"auto"}}><p className="muted">Limits: max 12% per position, max 30% per sector, cash held back. Stress: a −10% market move at current weights ≈ {pct(-0.10 * portfolio.invested)} portfolio impact before any company-specific move.</p>
    <table><thead><tr><th>Company</th><th>Sector</th><th>Probability</th><th>Weight</th><th>Volatility</th></tr></thead><tbody>
    {portfolio.rows.map((r) => <tr key={r.code}><td>{r.code}</td><td>{r.sector}</td><td>{pct(r.prob)}</td><td>{pct(r.weight)}</td><td>{pct(r.vol)}</td></tr>)}
    <tr><td><b>Cash</b></td><td>—</td><td>—</td><td>{pct(portfolio.cash)}</td><td>—</td></tr></tbody></table></div>

    <footer className="muted" style={{marginTop:36}}>Deterministic engine, no LLM required at runtime, no external market data, no de-anonymisation. Built with AI coding assistants (Muse, Codex) — disclosed per rules. Paper trading only; research and education, not investment advice.</footer>
  </main>;
}
