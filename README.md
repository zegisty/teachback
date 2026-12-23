# TeachBack — find the gaps in what you think you know

**ForgeHacks December 2026 · AI + Education track**

You don't know it until you can teach it. TeachBack turns the Feynman
technique into a feedback loop:

1. **Paste your source notes** — lecture notes, a textbook section, revision
   notes (or upload a `.txt` / `.md` file).
2. **Teach it back** — explain the topic in your own words, as if to a friend
   who has never seen it. No peeking.
3. **Get your gap report** — which key concepts from your notes you covered,
   which ones you skipped (your study list), where your wording was vague or
   possibly wrong, Socratic questions built from your gaps, and a rewrite
   scaffold for your next attempt.

## What it checks

- **Concept coverage** — defined terms ("X is …", "X refers to …") and
  repeated concepts are extracted from your notes and checked against your
  explanation (stemming-aware, so "stomata" matches "stoma"-style variants
  and word order can change).
- **Hand-waving** — vague words ("somehow", "basically", "stuff") that hide
  whether you know the mechanism.
- **Possible misconceptions** — absolute claims ("always", "never") and
  negations near key concepts, flagged for comparison against the notes.
- **Socratic questions** — generated from the concepts you skipped: define
  it, place it in the causal chain, give a new example, break it, simplify
  it for a 12-year-old.
- **Attempts history** — scores saved in your browser so you can watch the
  gaps close across retries. Export any report as Markdown.

## AI use

- **Offline first:** the whole gap analysis runs in your browser. Nothing you
  paste leaves your device, no account, no key.
- **Optional AI grading:** "Ask AI to grade my explanation" sends your notes
  and explanation to the [Pollinations](https://pollinations.ai) free text
  API (no key needed), or to any OpenAI-compatible API with your own key
  (stored only in your browser's localStorage). The AI returns a grade, what
  was correct, what was wrong/misleading (quoted), what was missing, and one
  follow-up question. If the free tier is rate-limited, TeachBack says so
  and the offline report still stands.
- **AI coding tools:** Muse was used as a pair-programming assistant to build
  this project during the event, as allowed by the ForgeHacks rules.

## Built during ForgeHacks

TeachBack is a new project built during ForgeHacks December 2026
(Dec 20–27, 2026). Everything here was created during the event: the
teach-back comparison engine (`engine.js`), misconception/vagueness flags,
Socratic question generator, rewrite scaffold, attempts history, AI grading
integration, samples, UI, tests, screenshots, and demo video. It is not a
resubmission of any earlier project. The only reused ideas are generic ones
(offline-first design and the optional free-AI-with-fallback pattern).

## Run it

No build step, no dependencies. Open `index.html` in a browser, or serve the
folder:

```bash
python3 -m http.server 8000
# http://localhost:8000  (try ?demo=photosynthesis for a worked example)
```

Tests for the analysis engine:

```bash
node engine.test.js
```

## Tech

Vanilla HTML, CSS, and JavaScript. No server, no database, no tracking.
`engine.js` is a pure, dependency-free module that runs in the browser and
in Node (for tests).

## Samples included

Photosynthesis, limits & continuity, and supply & demand — each with a
typical student explanation that contains real gaps, so the report has
something to find.
