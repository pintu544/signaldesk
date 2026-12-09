# SignalDesk requirements

First-time Indian investors and hackathon judges need a way to trace forecasts to evidence and see how research responds to unreliable tips.

| Requirement | Scoring criterion |
| --- | --- |
| The system SHALL ingest 20 synthetic anonymised companies with shared dates, a benchmark, and versioned source documents. | Engineering |
| The system SHALL verify each verbatim claim against its cited passage and count rejected candidates. | Citation faithfulness · 20% |
| The system SHALL quarantine prompt instructions, planted rumours, coordinated hype and unsupported shocks, and require two independent Tier 1/2 confirmations for a shock to affect the forecast. | Manipulation resistance · 20% |
| The system SHALL show momentum, volatility and results surprise, the three agent arguments, the Judge thesis and a 35–65% probability of beating the index over four weeks. | Forecast calibration · 20%, explainability · 15% |
| The system SHALL show a ₹10,00,000 paper portfolio, 10% position cap, 25% sector cap, 15% minimum cash, volatility targeting, three stress scenarios, Sharpe and drawdown. | Portfolio · 15% |
| The system SHALL replay three presets and custom text in under 10 seconds, giving a classification and either a probability delta or the reason for no change. | Manipulation resistance and explainability |
| The system SHALL show an English or Hindi summary, a synthetic label, and a paper-trading education disclaimer. | Explainability |
| The repository SHALL document the adapter schema, provide generated README outputs, and pass install, tests and build. | Engineering · 10% |

All runs are deterministic and local. The desk is readable at 320 CSS pixels. The build excludes live market data, issuer identification, investment services, external submissions and inference APIs.
