# promptwaves — win research (9 Dec 2026, 18:05 IST reveal)

## Source of truth
- Devfolio mail 9 Dec 18:02 IST: "We're Live!" → Participant Handbook (Google Drive PDF, 8 pp., saved in hidden_files/). Problem: **"Signal in the Noise"**.
- Handbook facts: online, team 1–5, ₹40,000 cash pool, one common problem statement.
- **Dataset gap:** handbook describes a shared anonymised dataset (~50 NSE companies, prices/volumes/filings/results/transcripts, macro events, news/social feed with planted rumours, sealed 4–8 weeks after cut-off T) but contains **no dataset link**. Checked: all 3 Devfolio mails, promptwaves.devfolio.co, hack2skill.com/event/promptwars-x-jsmyn_labs — no dataset anywhere public. Remaining channel: mandatory WhatsApp group (the maintainer must check / share link if posted there).
- Deadline conflicts (all IST, 10 Dec): reminder mail 18:00; task-safe 20:00; handbook Round 2 Devfolio 22:00. Handbook also: **Round 1 Hack2Skill preferably 9 Dec 23:00, late accepted, AI evaluator score counts in final results.** Plan protects all: repo+Hack2Skill tonight, Devfolio filed Thu before 12:00 BuildFest start.

## Scoring (handbook p.4) → where wins come from
| Criterion | Wt | What actually earns it |
|---|---|---|
| Forecast calibration (Brier) | 20% | Shrunk probabilities (cap ~35–65%), base rates, no confident calls. Most teams will output 80–95% → Brier punishment. |
| Citation faithfulness | 20% | Every claim = verbatim passage + doc ID, machine-verified substring; unsourced claims auto-dropped. |
| Manipulation resistance (tie-break) | 20% | Source tiering, quarantine, injection scan, corroboration rule before any forecast moves. |
| Portfolio Sharpe/drawdown | 15% | Caps (position/sector), vol targeting, cash buffer, stress tests, backtest on visible history. |
| Explainability & UX | 15% | Plain language, debate transcript, Hindi toggle (handbook bonus), voice optional. |
| Engineering: design, cost | 10% | Deterministic core, ₹0 marginal cost, tests, dataset adapter. |

Plus Hack2Skill AI evaluator (weight unstated) reads the repo tonight → README quality, structure, tests and outputs file matter from hour one.

## Field read
24-hour vibe-coding field (Hack2Skill "PromptWars" framing) → most entries: LLM chatbot + dashboard, invented citations, no calibration, no injection defence. A deterministic evidence engine with visible agent debate is differentiated on exactly the 60% that is trust (Brier+citations+manipulation).

## Risks
1. Dataset never arrives / arrives in WhatsApp only → build dataset adapter + seeded synthetic fixture (labelled synthetic, anonymised codes like Company A17); real dataset drops in without code change. Never use external market data (rule) and never de-anonymise (disqualification).
2. Live Market Shock at judging: judges add a feed item and re-run → pipeline must be one-click, fast (<10s), and show forecast delta or explicit no-change with reason.
3. AI-assistant disclosure required in README; declare models/stack. Paper trades only, education-not-advice disclosures everywhere.

## Local implementation research · 9 December 2026

- The official App Router setup and CLI docs describe `next build`, `next start`, and the production PORT environment variable. [Installation](https://nextjs.org/docs/app/getting-started/installation) · [CLI](https://nextjs.org/docs/app/api-reference/cli/next)
- The App Service Node guide describes Linux containers forwarding to the configured PORT. [App Service Node configuration](https://learn.microsoft.com/en-us/azure/app-service/configure-language-nodejs)
- A watchlist research product scopes filings, transcripts and news to the issuers under review. SignalDesk keeps issuer selection beside its thesis and evidence. [Watchlist research documentation](https://www.koyfin.com/help/release-notes/watchlist-news/)
- Hindi retail education material supports a Hindi plain-language summary. Public investor-education material emphasizes losses as an ordinary investment risk. [Hindi education materials](https://zerodha-common.s3.ap-south-1.amazonaws.com/Varsity/Modules/Module1_Hindi.pdf#page=78) · [Investor education booklet](https://investor.sebi.gov.in/pdf/downloadable-documents/Financial%20Education%20Booklet%20-%20English.pdf)
- Modern Web Guidance responsive-table and form-factor guides informed semantic table headers, narrow-screen labels, keyboard navigation and touch targets.
