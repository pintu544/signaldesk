# SignalDesk architecture

## Architecture and contracts

The fixture or organiser JSON passes through `adaptDataset(input: unknown): Dataset`. `runDesk(dataset, extraFeedItems?)` consumes validated documents and returns ranked forecasts, audit decisions and portfolio analytics without mutating inputs. Next.js serves the desk at `/`. The client replays extra documents against the same frozen base dataset. Presets and custom input are ephemeral.

A dataset provides version, provenance, ordered dates, benchmark closes, companies with closes and dated results, and documents with kind, issuer scope, publisher, origin, publication date and passages. Optional extraction candidates identify a passage index so the engine can test the exact substring. The adapter validates alignment, references and numeric ranges.

Quantitative inputs use a 20-session relative return, annualised daily-return volatility and the latest dated earnings surprise. Fixed Bull, Bear, Sceptic and quant weights feed a shrinkage rule. Text rules flag suspicious instructions and hype, and verify matching events against canonical origins and distinct quotes before admitting corroborated effects. The historical simulation uses price-only signals and rolling, prior-close weights to avoid future evidence.

## Audience research and interface

Watchlist research puts issuer navigation and source categories next to one another. A desk table with a nearby thesis and a dedicated evidence view applies that pattern. Hindi education material motivates an everyday-language forecast summary. Risk disclosures stay visible beside the forecast and the paper portfolio. See [research.md](research.md) for sources.

Use an uncluttered navy, off-white and teal palette with a consistent table grid and readable numeric columns. At narrow widths, open the selected thesis below the company list with intentional focus and scrolling. Use a separate Market Shock panel with its own classification and cited audit trail. Portfolio stress and historical performance sit together.

## Risks

Treat provenance as supplied metadata and collapse matching origins and copies. Guard literal claim matching at runtime. State the lack of sealed outcomes and disclose zero modeled costs and the limited price-only replay. Validate organiser imports and show their declared provenance in the UI.
