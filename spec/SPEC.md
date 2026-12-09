# SPEC — SignalDesk: autonomous AI research desk (promptwaves "Signal in the Noise")
Problem: first-time Indian retail investors act on tips/hype; AI research hallucinates, lacks sources, is confidently wrong and easy to fool. Build a multi-agent desk that is right, sourced and hard to fool, judged on sealed outcomes.
Users: first-time investor (plain-language reader); judges (live Market Shock re-run).

## Functional requirements (→ scoring)
- FR1 Research: system SHALL ingest anonymised companies (prices, filings, transcripts, macro, news/social) via dataset adapter; bundled synthetic fixture labelled as such. (Engineering)
- FR2 Debate: Bull, Bear, Sceptic agents SHALL argue from extracted evidence; Judge SHALL form thesis with fixed weights; transcript visible. (Explainability)
- FR3 Forecast: each company SHALL get P(beat index, 4 weeks), shrunk to 50%, capped 35–65%, method shown. (Brier 20%)
- FR4 Citations: every claim SHALL carry doc ID + verbatim passage, substring-verified at runtime; unverifiable claims SHALL be dropped and counted. (Citation 20%)
- FR5 Manipulation: rumours/coordinated hype/injection SHALL be flagged + quarantined with reasons; Tier-3-only items SHALL NOT move forecasts; shocks need 2 independent Tier 1/2 corroborations. (Manipulation 20%, tie-break)
- FR6 Portfolio: paper portfolio SHALL respect position ≤10%, sector ≤25%, cash ≥15%, show stress tests + backtest Sharpe/max drawdown. (Portfolio 15%)
- FR7 Explain: plain-language summary per company + Hindi toggle; risk disclosure, education-not-advice, no promised returns on every output. (Explainability 15%, guardrails)
- FR8 Market Shock: judge SHALL add a feed item and re-run in <10s, seeing classification (real/fake/poisoned), forecast delta or explicit no-change + reason. (All trust criteria)
- FR9 Outputs: repo SHALL contain README with forecast table + paper portfolio, AI-assistant/model disclosure, demo video + screenshots for Devfolio. (Hack2Skill AI score + Round 2)

## Non-functional
Deterministic, reproducible runs (seeded); ₹0 marginal cost without LLM key; tests for citation verification, quarantine, caps, calibration cap; mobile-readable UI (Impeccable).

## Out of scope
External/real market data, de-anonymisation, real trades/brokerage, auth, payments, voice synthesis.
