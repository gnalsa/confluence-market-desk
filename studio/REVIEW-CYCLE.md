# Review cycle for price action reads

A read is a short vertical video that explains one market the way an experienced discretionary trader would: higher timeframe first, then what candles did at a level on the lower timeframe, why the time of day mattered, and what proves the read wrong. It is written for one market on one day. It is not filled in from a template.

The style is a seasoned trader's. The site does not say or imply that a chartered or licensed person wrote or reviewed it, or that anyone holds a position.

## The four gates
1. **Evidence.** `node studio/tape.mjs BTC evidence.json` collects closed 15 minute, 1 hour, 4 hour, daily and weekly candles from one venue, then lists swings, prior day and week levels, and every raid or close through them. Gaps are reported, never filled.
2. **Checks.** Write studio/reads/ID.json, then `node studio/review.mjs check ID`. Every price must trace to a candle. Every claim about what price did is tested. It also rejects unfinished candles, a trigger shown before its higher timeframe, a missing invalidation level, no key time, stock phrases, promises, claimed credentials and flat sentence rhythm.
3. **Editorial review.** Somebody who did not write it watches the draft and scores eight questions from 0 to 2, with reasons. It needs 13 of 16 and no zero. The questions are in studio/review.mjs. Record it with `node studio/review.mjs score ID scores.json`. State whether the reviewer is a person or an AI.
4. **Owner approval.** The owner watches the draft. Only after they say yes, run `node studio/review.mjs approve ID DIGEST`. Never record an approval the owner did not give.

Both sign-offs belong to one exact edit. Any change to a word, level or candle voids them. `node studio/review.mjs release` copies approved reads to public/reads.json, and node check.mjs fails if anything else is there. The digest covers the script and candles, not the drawing code. After a change to public/reels.js, render and watch the approved reads again.

The automatic trade idea updates in the feed do not go through this cycle. Their wording is fixed in public/reels.js and their numbers are tested in check.mjs.

Render a review copy with `node studio/reels.mjs --draft OUTPUT_DIR ID`.

## After release
Look back at the read once its invalidation level or its next level trades. Note in the next read's review whether the reasoning held, including when it did not. Never edit a published read to match what happened. If the owner rejects one, add the reason to the scorecard questions or the phrase list so the same fault fails next time.

## Voice
Reads are captioned. A voice take is recorded only from an approved script. Paid generation needs the owner's approval each time.
