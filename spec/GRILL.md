# GRILL — SignalDesk (promptwaves)
1. Completion evidence? One screen: pick Company A17 → debate → cited thesis → 58% forecast → portfolio impact; then inject fake fraud rumour → quarantined, forecast unchanged; inject real rate-hike macro → forecast updates with cited reason.
2. LLM or deterministic? Deterministic extractive core (claims are extracted verbatim, never generated) + optional LLM polish behind env flag with fallback. Reason: citation/Brier/manipulation = 60%, hallucination is the named enemy, cost score.
3. Dataset? Adapter for CSV/JSON in documented schema + seeded synthetic fixture (~20 anonymised companies, filings/news/social incl. planted rumours + one poisoned doc). If organiser dataset appears in WhatsApp, swap fixture, re-run, regenerate outputs.
4. Forecast form? "P(beat index in 4 weeks)" per company, shrunk toward 50%, hard cap 35–65%, from quant signal (momentum, vol, results surprise) + evidence score, fixed judge weights.
5. Manipulation rule? Tier 1 filing/transcript, Tier 2 RSS/macro, Tier 3 social. Tier-3-only claims never move a forecast; shock needs 2 independent Tier 1/2 corroborations; instruction-like text in documents = injection, quarantined and shown.
6. Portfolio? Paper ₹10,00,000, position ≤10%, sector ≤25%, ≥15% cash, vol-targeted sizing, stress: rate hike, sector −10%, single-name −20%; report Sharpe/drawdown on visible-history backtest.
7. Stack/deploy? Next.js + TypeScript single app, no DB, fixtures in repo; deploy Azure/Netlify (personal, not company Vercel/Render keys).
8. Submissions? Tonight: public GitHub repo (description/homepage/topics) + Hack2Skill Round 1 before 23:00 if build allows (late accepted). Thu before 12:00: Devfolio with demo video, screenshots, deployed link, repo; README carries forecast + portfolio outputs.
9. Out of scope? Real data, brokerage, accounts/auth, Hindi voice synthesis (Hindi text toggle only; browser TTS optional), >20-company fixture polish.
10. Failure mode? If LLM key absent/dead, app fully works. If dataset schema differs, adapter mapping is the only change.
