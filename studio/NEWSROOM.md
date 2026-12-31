# Trade idea stories

public/reels.js turns public/ideas.json into 1080x1920 stories of about 40 seconds, silent unless a voice was recorded. The feed page and the exporter share the same drawing code. Stories use the frozen plan, the reviewed daily closes and the engine status. They never set a status, change a level or fill a missing bar. Ideas on hold appear only as a count on the scoreboard. A candle appears whole because daily data does not show the path inside the day. There is no music, no sound effects and no narration, so no paid voice is used.

    node studio/reels.mjs ~/Desktop/brm-stories
    node studio/reels.mjs ~/Desktop/brm-stories scoreboard nvda-plan

Export needs FFmpeg and Chrome. Set CHROME if it is installed elsewhere. Do not commit the MP4s. Watch each file before posting and check the date in its corner. Visitors can also save the current story from the feed.

# Run the content studio

Use Python 3.11 or 3.12, FFmpeg and ffprobe. From the unzipped source root on macOS or Linux, the runner sets up an isolated Python environment on its first run. No Docker, hosted LLM or HeyGen token is required.

    sh studio/run test
    sh studio/run draft nq-week-01 --symbol NQ
    sh studio/run status nq-week-01

For local AI, open Ollama and use an installed local model. Choose a fresh run name.

    ollama pull qwen3:4b
    sh studio/run draft nq-week-01-ai --symbol NQ --model qwen3:4b

LangGraph freezes the dated daily bars, computes returns and prior boundaries, proposes a question, writes the script, checks it, and revises up to three drafts. Ollama runs the producer, writer and critic separately against the same local model. Those passes can share biases. The offline path uses templates and deterministic checks only. Neither path does independent external research. Verify the source and date before signing off. No trace service or external language model is required. Use a local-only Ollama configuration.

Each run has its own checkpoint in .studio-runs/JOB. The default input is the dated public/ideas.json, not a current quote. For a fresh desk, supply --input filename.json with symbol, interval "1D", asOf (YYYY-MM-DD), url (HTTPS evidence) and bars (at least six chronological [date,open,high,low,close] rows). Confirm session completeness independently. A changed input needs a new name. Retry an interrupted job with sh studio/run resume JOB. Repeating the same draft command shows its saved state.

Review evidence.json, each draft and storyboard.json. Approval is tied to the exact source and scene list. It does not authorize generation, spending or publication.

    sh studio/run approve JOB --hash HASH_PRINTED_BY_DRAFT

Record the six approved scenes once. In .studio-runs/JOB store 0.wav through 5.wav as mono 24 kHz signed 16-bit PCM. Supply optional starts.json keyed by scene index string, with one start time in seconds per whitespace-separated word. Without these timestamps captions are approximate for editorial review. Listen and check text alignment before binding the takes.

    sh studio/run manifest JOB
    sh studio/run import JOB

Review wide.mp4, vertical.mp4, VTTs, posters, chapters and qa.json. The general daily briefing is a six-scene draft with a shorter vertical edit. The feature-length Nvidia episode has its own motion graphics and renderer below. Run sh studio/run replay nvda-01 in the hosting checkout with published media present to verify and copy the exact release. The public archive omits binary media. No job writes into the live feed. Publication is a separate editorial decision.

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
