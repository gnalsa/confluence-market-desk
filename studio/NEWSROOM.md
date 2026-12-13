# The Desk | Production and review

## Assignment
The price of waiting · December 13, 2026. Audience is a trader who understands a stop but may overlook how confirmation changes both risk and reward. The editorial question is whether a reassuring candle improves a trade. The counterargument is selection. Waiting could skip losers. No frequency estimate is supported by one week of observations.

## Editorial process for every cut
1. Assign a specific decision, an opposing case, the event that would change the read and a measurable takeaway. Decide what the viewer should see before the narrator explains it. Keep the pitch and rejected angles with the source.
2. Freeze source observations, venue, interval, dates and units. Check against a primary source where available. Record assumptions. Distinguish a hypothetical entry from a fill, a threshold from a forecast and an illustration from a price path. Withhold an unsupported claim.
3. Write the entire voice track in conversational paragraphs. Read it aloud for repetition. Establish a numerical example before discussing ratios. Have a second pass challenge every number independently. Check units, rounding, short versus long logic, costs, causality and sample size.
4. Map each line to a visual change. Hide future candles during a rewind. Keep reference levels fixed as the entry moves. Animate only the variable under discussion. Recompose shorts for a phone. Include instrument, timeframe, date, scope and visible captions. Do not crop a landscape chart to make a short.
5. Approved voice is Boiler Room Market — Ellis, English, speed 1.08, expressiveness boost 0.65, automatic plan model. Retain the unprocessed narration. Reuse original takes across edits. Check remaining credits before and after. This release's 40-credit authorization is specific to this episode. Never infer standing paid generation permission from it.
6. Align captions from timed words and compare a fresh transcription of each take against the original text. Verify market names, spoken decimals, polarity and emphasis. Inspect a contact sheet, then encoded samples on both aspect ratios. Check waveform loudness, end frames, timeline gaps, transcript parity, seeking and source links. Request human listening review if uncertain. Document actual reviewers and unresolved issues. Do not invent a human sign-off.
7. Run the checks below before publication. Preserve the previous version for rollback. Log corrections in REVIEW.md. Recheck after release. Do not silently rewrite historical analysis when quotes refresh. Use aggregate start counts only as evidence of starts. Do not infer completion or learning.

## Fact sheet and direction
The 17 approved-voice takes use script.json and the six sessions ending Dec 11 in bars.json. Source https://stockanalysis.com/stocks/nvda/history/ . Compare Friday with Thursday, then with Dec 4. Rewind through Thursday, reveal Friday and challenge the bullish interpretation with declining daily highs. Fix the Friday low and Wednesday high, animate the change of entry and reverse the ratio. Use the two schematic intraday paths to teach ambiguity. Finish with the maximum entry, risk budget and a falsifiable alternative. The implied 2R threshold assumes exact fills with no costs. The 100-trade illustrations are arithmetic only.

## Render and verify
From the site source, use Python 3, NumPy, SciPy, Pillow, FFmpeg, ffprobe, Barlow Condensed, Playfair Display, Space Grotesk and DejaVu Sans Mono. Font paths are in produce.py. The earlier scripts.txt, audition.md, render.py and voice.py are historical and are not release commands.

    export VOICE_DIR=$(mktemp -d)
    for f in studio/masters/*.flac; do ffmpeg -v error -i "$f" "$VOICE_DIR/$(basename "$f" .flac).wav"; done
    cp studio/masters/*.wav.json "$VOICE_DIR/"
    python3 studio/produce.py
    python3 studio/covers.py
    python3 studio/qa.py
    node check.mjs
    python3 archive.py
    node build.mjs
    node verify.mjs

The site source retains lossless speech and timed words. The public mirror omits media. No credential is required to edit approved takes. Replace source checks and illustrative graphics when commissioning a new story. These are editorial passes and automated checks, not independent staff endorsements.
