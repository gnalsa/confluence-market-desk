# Boiler Room Market

Public static research publication. Serve public over HTTP for a static preview. No credentials, accounts, wallet access, order API or private state required. TradingView loads on demand. All price data represents dated research. Data sources and provider terms apply. This project does not grant redistribution rights to third-party feed data.

## Reproduce and review
Use Node 22 or later. Run node engine.mjs and node check.mjs. Each edition is frozen in research/editions. The read-only endpoint /ideas.json contains the cutoff, rule, candles, source URLs, conditional scenarios and hypothetical observations. Side 1 means long and -1 means short. The feed is a research document only. Never infer order authority, an instrument ID, an approved token or an amount from a symbol or an idea.

## Update workflow
1. Read research/markets.json and history.json. Obtain complete public bars from each stated price URL, using the same instrument, venue and date. Use the last common completed US session and UTC daily crypto bars including intervening weekends. Validate contracts against the exchange and hold publication at a roll or split until old and new observations are separated. Do not mix contracts or substitute values. Never access private accounts.
2. Use a local input file shaped like {"close":"YYYY-MM-DD","bars":{"NQ":[["YYYY-MM-DD",1,2,1,2,123]]}} with real observations for every symbol. Run node ingest.mjs /absolute/path/to/input.json. It requires all symbols, validates, rolls back failures, and regenerates the agent feed. The six discretionary plans and original equity screen are dated separately. Update research/metrics.json from Stock Analysis statistics with documented as-of dates or keep its historical label. Never change frozen plans.
3. Review public channel pages listed in research/sources.json for the last 30 days. Verify author, title, publication date and video ID. Include only confirmed material and distinguish descriptions from transcripts. Verify macro statements against primary data. Write independent notes. Keep earlier evidence in source history, deduplicate IDs, and rotate out-of-window items. Add one verified older window at a time in a separate archive. Never move a backtest into the forward record.
4. Examine forward outcomes and replay ambiguity, record one lesson with dates, instrument and sample limitations in REVIEW.md. Add a regression test for any corrected bug. Never optimize for winning trades on the same data. If rules change, version and evaluate them separately on later observations. Run node engine.mjs then node check.mjs. Inspect diffs and review public content for untrusted links or markup. Release only a passing, reviewed revision to the existing Site with existing audience. No external communications, signing, approvals, orders, real-money transfers or secrets.
5. A new release updates static research, while embedded charts update independently. Report stale sources and skipped dates. GitHub is a source archive only. Exclude .openai, private configuration, credentials and build archives from any public mirror.
After checks, run python3 archive.py to refresh the allowlisted source download. The published field is the UTC release date. Verify the release date before publishing and evaluate only subsequent complete days.

## Worker hosting and owner analytics
The public directory is the client. The hosted Worker requires a D1 binding named DB, the SQL migration in drizzle and the ADMIN_EMAIL runtime secret. The host must strip client identity headers and supply verified ChatGPT identity. Never use this authentication model behind an untrusted forwarding proxy. Never include any actual owner identity in the source archive. Counts only include approved labels and are approximate. Verify anonymous denial after deployment. GeckoTerminal queries go directly from a visitor browser to the provider, outside the analytics pipeline.

For new editions run node check.mjs, python3 archive.py, node build.mjs, node verify.mjs in that order. Package the Worker output, not a static deployment. Use Node 24 for the SQLite checks.

## Bittensor review
Open /#subnets. The browser reads paginated TAO.com market data and requests daily and weekly candles on demand. See https://docs.tao.com/data/ for API details. Returns use TAO as numeraire. The technical study excludes unfinished bars and checks the prior 20-bar range, using an SMA seed for EMA20. History can span a change of operator. Check registration history before using a chart.

During each rolling review, check the active names and registrations against public/subnets.js, verify product links and business assumptions, and extend coverage using primary sources. Record changes and failures in REVIEW.md. Distinguish customer payments, costs, retention and token utility from emissions and speculative flows. Never infer earnings from emissions. Verify both intervals on SN64 and a newly registered subnet before publishing. Keep uncertain figures unscored.

## Daily maintenance and feedback
Use the existing linked job at 18:30 America/Chicago. Each run begins with the last REVIEW.md entry and checks whether its change helped. Use get_site for the current URL and version. Check the homepage, /api/health, /ideas.json, public source archive, anonymous admin denial, Worker errors, DEX and subnet feed availability. Distinguish a failed check from an unavailable test. Compare with node check.mjs, session calendars and the last verified edition. A three-day age warning needs calendar review. Weekend work includes crypto, data gaps and maintenance without inventing equity closes.

Prioritize broken access or incorrect data, then stale feeds, evidence gaps and usability. Select one reproducible issue. Log the date, baseline, hypothesis, acceptance test, result, release and next check in REVIEW.md. Add a failing regression test when practical. Re-run node check.mjs, python3 archive.py, node build.mjs and node verify.mjs. Reject changes that weaken validation, alter frozen plans or regress prior checks. Keep strategy experiments separate and evaluate on unseen dates before proposing rule changes. Never tune against the displayed track record. No release just to change dates.

Publish only tested in-scope changes to this same Site. Recheck affected paths and compare the indicator after deployment and at the next run. Revert only the offending change on a confirmed regression, preserving concurrent work. Mirror the allowlisted source archive plus .gitignore to the existing GitHub archive after checking the branch head and scanning for secrets. Never force push. Report unresolved failures and the next measurable improvement. Exclude private counts, raw logs and identities from public files.

## Contributions from GitHub
ChatGPT Sites hosts the site and is the only publisher. Changes reach it through pull requests merged into main.

Contributors branch from the latest main, keep each change small, add a regression test where practical, and run node engine.mjs, node check.mjs, python3 archive.py, node build.mjs, node verify.mjs and node local-client/test.mjs. The build needs the MP4 and JPEG files that the public mirror omits. Add any new source file to the list in archive.py. Do not commit media, narration masters, hosting configuration, secrets or analytics. Do not edit past REVIEW.md entries. The publisher records the release.

At the start of each run the publisher finds the newest commit on main that matches the Site source, imports everything after it with a three-way merge, and runs the release checks. After publishing it mirrors on top of the same head and confirms the imported changes are still there. On a conflict, a failed check or a protected change it keeps both versions and reports instead of publishing.

Merging is not approval to change frozen plans, levels, publication dates, past observations, scoring rules, sign-in, admin access, analytics, payment or recovery routes, secrets, hosting, migrations or this process. Those need the owner's explicit approval.

## Social Feed
Run `sh studio/run draft my-first-episode --symbol NQ` from the source directory. See [the LangGraph production guide](studio/NEWSROOM.md) for local AI, review gates and rendering.

Open /#social or share /#social/lab/listen. The studio folder contains original scripts, dated data snapshots and an illustrated video renderer. The GitHub and ZIP source archives omit generated MP4 and JPEG binaries. Rebuild the media with the production procedure in studio/NEWSROOM.md. The renderer also generates chapters, captions and the catalog. Production keeps generated media with the site checkout. Verify source dates, price labels, transcript and timing before release. Keep lessons frozen when new daily data arrives. Audio mode plays the audio track of the same file. Starts are aggregate player events and may include mode changes.

## Default dashboard
public/board.js builds the first page from public/ideas.json. Winning and losing describe price direction since publication, in the direction each idea called. They are not results. The baseline is the last close on or before the publication date and the comparison is the latest reviewed close. Plan results come unchanged from followUp, and on-hold markets show no move. An open plan also shows its unrealized R.

GET /api/quotes returns the latest closed hourly candle for BTC, ETH and ZEC in USD from Bitfinex, cached until the next hour closes. It is display only. Never copy it into the research files or use it to score a plan. If a market fails, reasons gives the cause and the page falls back to the reviewed daily close. The TradingView ticker loads with the page and shows provider quotes that the page cannot read. Stocks advance only when a reviewed edition is published. Futures stay out until their contracts are verified.

## Daily trade ideas
After the reviewed bars in research/sources.json are updated, run node daily.mjs once, then node engine.mjs and the usual checks. It applies the unchanged range-v1 rule to every market whose newest reviewed close is current and freezes the ideas in research/daily under the real publication time. A market gets a new idea only when it has no running idea, original or daily. Markets on hold are skipped and reported.

Daily ideas are a forward series of their own. They never change the December 11 edition and are never merged with the replay. Only sessions that begin after publication count: later UTC days for crypto and later New York dates for everything else. engine.mjs rebuilds each idea from its bars and stops if a frozen level no longer matches. Never edit, backdate or delete a published file. If a release fails before it is live, delete that unreleased file and run daily.mjs again at the next attempt so that its time stays true.

## Chart intervals and replay media
Every marketplace card identifies the candle interval and the first and last displayed source dates. Weekly context aggregates available daily candles into Monday weeks. Edge weeks may be incomplete. Daily plans do not change with the viewing interval. Subnet projections use the selected native interval in TAO. DEX projections use hourly USD bars. Token scenarios take ten previous bars and the latest closed candle, following the same range logic as the market board without exchange-specific tick rounding. A later close must confirm the break before a retest. They do not imply borrowing access, execution or audited outcomes.

Use studio/NEWSROOM.md for the production process. Master narration stays in the site source and out of the public code mirror. A source-only build requires the approved audio or published MP4s and posters.



## Agent access and chart studies

Open /agents for examples and /api/v1/manifest for schemas. The ten read-only resources are also offered via the authenticated site MCP endpoint. Extract /brm-mac.zip for the independent Node client. Run node --test local-client/test.mjs with Node 22+.

The free API requires no wallet. The separate optional /api/v1/brief test challenges for 0.01 Base Sepolia test USDC. Configure SEPOLIA_RECIPIENT using the hosting secret manager. Never commit wallet material. Only use optional SEPOLIA_UNLOCK with a separately held encrypted test keystore and ADMIN_EMAIL. The owner recovery route requires authenticated matching owner and a one-time public wrapping key. The server never needs the signing key. Test payments are experimental. Validate settlement on testnet before relying on them.

Pool context and subnet interval=1H compare closed UTC bars across 1H, 4H, 1D and Monday weeks. A frame votes with a hypothetical long if its latest three bars have a higher high and higher low versus the preceding three. Reverse for shorts. Mixed or missing frames cannot add votes. Prior 3 and 20 bar levels exclude the last closed candle. The count is descriptive. Do not infer a win rate. Archived stock and futures plans remain daily. TradingView embeds are separate provider views.


## Contract research

Open /#dex. A contract query uses the network slug and exact token address. Read GET /api/v1/contract?chain=eth&address=0xd533a949740bb3306d119cc777fa900ba034cd52 or the contract MCP tool. Five EVM networks use the public Blockscout v2 token, holders and smart contract endpoints, plus DEX Screener token-pairs/v1. Fetch time is not chain finality. The first page of balances includes custody and escrow addresses. It cannot establish ownership. Liquidity covers only the returned venues with EVM address identifiers and positive USD reserves. It excludes bytes32 pool IDs. Inspect the pool itself before inferring depth. The dated Curve and Frax fallback contains complete matched sets to avoid silently mixing observation dates. Only exact Ethereum addresses receive those profiles. Unknown value capture remains unpriced.
