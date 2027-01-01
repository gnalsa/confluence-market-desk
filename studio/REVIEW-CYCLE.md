# Review cycles for the social videos

There are two. Price action reads are written one at a time and each needs the owner's approval. Trade idea videos are drawn from the published data every day, so the review covers how they are made. Whether a trade idea, lesson or system was any good is a separate critique and is not decided here.

# Price action reads

A read is a short vertical video that explains one market the way an experienced discretionary trader would: higher timeframe first, then what candles did at a level on the lower timeframe, why the time of day mattered, and what proves the read wrong. It is written for one market on one day. It is not filled in from a template.

The style is a seasoned trader's. The site does not say or imply that a chartered or licensed person wrote or reviewed it, or that anyone holds a position.

## The four gates
1. **Evidence.** `node studio/tape.mjs BTC evidence.json` collects closed 15 minute, 1 hour, 4 hour, daily and weekly candles from one venue, then lists swings, prior day and week levels, and every raid or close through them. Gaps are reported, never filled.
2. **Checks.** Write studio/reads/ID.json, then `node studio/review.mjs check ID`. Every price must trace to a candle. Every claim about what price did is tested. It also rejects unfinished candles, a trigger shown before its higher timeframe, a missing invalidation level, no key time, stock phrases, promises, claimed credentials, flat sentence rhythm, more than two prices read aloud and more than five scenes.
3. **Editorial review.** Somebody who did not write it watches the draft and scores eight questions from 0 to 2, with reasons. It needs 13 of 16 and no zero. The questions are in studio/review.mjs. Record it with `node studio/review.mjs score ID scores.json`. State whether the reviewer is a person or an AI.
4. **Owner approval.** The owner watches the draft. Only after they say yes, run `node studio/review.mjs approve ID DIGEST`. Never record an approval the owner did not give.

Both sign-offs belong to one exact edit. Any change to a word, level or candle voids them. `node studio/review.mjs release` copies approved reads to public/reads.json, and node check.mjs fails if anything else is there. The digest covers the script and candles, not the drawing code. After a change to public/reels.js, render and watch the approved reads again.

Render a review copy with `node studio/reels.mjs --draft OUTPUT_DIR ID`.

## After release
Look back at the read once its invalidation level or its next level trades. Note in the next read's review whether the reasoning held, including when it did not. Never edit a published read to match what happened. If the owner rejects one, add the reason to the scorecard questions or the phrase list so the same fault fails next time.

## Voice
Reads are captioned. A voice take is recorded only from an approved script. Paid generation needs the owner's approval each time.

Keep the raw take private. Compare a fresh transcription with the script, then store the start of every caption word, the file name and the file's SHA-256 under `voice` in the read. The checks fail if the words and times do not match. Adding a voice makes a new edit, so it needs a new review and a new approval. Render it with `node studio/reels.mjs --draft --voice=FOLDER OUTPUT_DIR ID`. The recording is not committed. A released read with a voice needs its file in public/ on the hosting side before node build.mjs.

# Trade idea videos

Each one tells a single idea in the same order: the weekly chart, the daily chart, the plan, what proves it wrong, a question with the chart stopped, then what happened and one thing to take from it. Nothing after the publication date is drawn until the question has been up in silence.

**Written scripts.** `public/scripts.json` holds one script per idea for one edition. Every line about price carries its claims in `is`, such as `"12-14.close<trigger"` or `"w11-30.low==min(w.low)"`, and the checks work each one out from the candles. `12-14` is a day and `w11-30` is the week that starts that Monday. `mark` rings a candle, `on` shows a level, and `show` brings a level back when a later line names it. A script is used only while the edition and the idea's status match, and `through` ties it to one last day when its ending could change.

**Automatic wording.** An edition or an idea without a matching script falls back to the wording in public/reels.js, in the same order. A new edition never waits for a script.

Write them the way a trader talks to another trader. No figures of speech, no lists of prices, one name for each level, and no certainty about what comes next.

 Captions are full sentences without prices, and always sit in the same place.

1. **Every day, on every video.** node check.mjs runs `node studio/stories.mjs check`. It redraws each video and fails on text that is too small, off the safe area, colliding or gone too soon to read, on a price inside a caption, on any statement the candles do not support, on more than five seconds with nothing new, on stock phrases and promises, and on more than two videos with the same opening or closing line. It also draws all eight possible outcomes, including the ones not in today's feed.
2. **After any change to public/reels.js or public/scripts.json.** The review is tied to both files. Run `node studio/stories.mjs sheet DIR` for review copies. Somebody who did not make the change scores the eight questions in studio/stories.mjs from 0 to 2 and checks the statements against the candles. It needs 13 of 16 and no zero. Record it with `node studio/stories.mjs score SCORES.json`. Until it passes, node check.mjs fails.
3. **Once a week, or after new outcomes appear.** Repeat step 2 on the current feed even when nothing changed, because new data can make old wording repetitive or wrong. Turn each fault into a check where that is possible.

Failed reviews stay in studio/stories.review.json.

# Lower timeframe studies (trial)

A study takes one published plan from the daily chart down to the 4 hour, 1 hour or 15 minute and names at most one pattern. The first three are in studio/studies/. They are drawn only by `node studio/reels.mjs --draft` and **the site does not read them**.

- Patterns come from the fixed rules in studio/PATTERNS.md. `node studio/studies.mjs check` finds each one again from the candles, and fails if a label appears before the close that made it a pattern.
- The plan's levels and daily candles must match the published ones exactly. Everything smaller is marked ADDED LATER with its exchange named. It never changes a status.
- Every scene shows only what has happened so far, on both scales. There is one question, and it stays up in silence.
- `node studio/studies.mjs score SCORES.json` records an independent score of the whole set in studio/studies.review.json, pass or fail. A change to a study or to public/reels.js needs a new one. The first round scored 8 of 16 and the set was largely rewritten.
- Crypto only for now. Stocks need an intraday feed that is licensed for publishing.

# The chart

Reads and trade idea videos share one chart, `chart()` in public/reels.js. It follows a desktop charting layout and stays clean. If something is on the chart, the video should be talking about it.

- **Studies.** Bollinger Bands (20,2), EMA 34 and SMA 200. Nothing else.
- **Levels.** The ones the script names, the month's open, and the plan's trigger, entry, stop and target. Prices are read off the chart. They are not read out.
- **Supply and demand.** From a fixed rule in `drawings()`: the nearest swing that no candle has closed through. A trade idea draws the box only when price is back at it, and the caption says so. It uses only candles from before the plan was published. A read shows boxes only where its script sets `boxes`.
- **Volume** appears only in a scene that talks about it.
- **Movement.** A trade idea changes from the weekly to the daily chart once, and moves in once, when the setup starts. Fewer than 20 finished weeks means no weekly chart.

A study that lacks enough real candles is left out. It is never started early or filled. `node studio/depth.mjs` refreshes the year of daily candles in public/depth.json, and leaves out a symbol whose closes do not match the published feed. Run it with each new edition. If the file no longer overlaps the edition, the 200-day average disappears and the videos still work. A read carries its own earlier closes in `warm`, and every missing one is named in `warmGaps`.

Colors, line weights and shading live in the `CHART` constant.

# Sound

A recorded voice or nothing. There is no music and there are no sound effects.
