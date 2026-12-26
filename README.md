# Enterprise AI Knowledge Assistant

**Liam Worthington-Eyre · Independent, AI-assisted portfolio prototype**

[**Open the live interactive demo**](https://liamwjeyre.github.io/enterprise-ai-knowledge-assistant/)

A practical retrieval-augmented generation (RAG) reference prototype for support and operational knowledge discovery. The goal is to make the answer traceable to approved, versioned information and to withhold an answer when evidence is inadequate.

The public GitHub Pages app is a dependency-free lexical retrieval and evidence-only answering demo. It does **not** make live LLM requests. An optional local Node.js service implements the actual retrieval-to-Claude generation path using only curated fictional sample IDs. The provider call has been mock-tested, not executed with live credentials.

## Run the evidence pilot yourself

[Setup and evidence-capture guide](LIVE_PILOT.md) · `node run-pilot.js` runs offline with no provider call · `node pilot-test.js` tests the evidence receipt using a mock. An explicitly authorised `node run-pilot.js --live` uses your securely configured account and reports returned metadata, validation status and zero delivery. No live call has been performed here.

## Personal project case study

[Read the full case study](https://liamwjeyre.github.io/enterprise-ai-knowledge-assistant/case-study.html) · [Open the interactive prototype](https://liamwjeyre.github.io/enterprise-ai-knowledge-assistant/)

**Find the right answer—and know where it came from.**

- **Business problem:** Enterprise specialists can lose time searching historical conversations, confirming when guidance changed or checking which information is still current. Without source visibility, a generated answer may compound ambiguity rather than resolve it.
- **Experience informing the design:** At Shopify, I developed AI-assisted search tools to help teams find historical conversations across Slack and other platforms and verify earlier changes. I built one such tool with Claude and estimate it reduced search effort by 2–3 hours per person per week. That is a self-reported practical estimate, not a measured result of this public prototype or a business-wide saving.
- **Solution decision:** I chose approved, versioned sources and an inspectable lexical retrieval baseline before adding optional model generation. The public demo quotes evidence, cites passages and abstains when relevance is too low. This makes the retrieval stage measurable independently from generation; the optional Claude path remains isolated and subject to source checks and human review.
- **Enterprise implementation proposal:** Choose an authorised knowledge domain, confirm document ownership and permission model, and build an independent set of representative answerable and unanswerable questions. Compare the retrieval baseline with the current search process; evaluate quality, latency, cost and source freshness, including deliberately unsupported questions. Pilot with trained specialists, track incorrect answers and escalation, and only expand after validated permission-aware indexing and quality safeguards.
- **Success measures:** Search effort, Retrieval quality, Grounded answers, Operational adoption.

**Prototype evidence (not production results):** The public demo indexes 10 approved fictional documents and includes 16 constructed evaluation scenarios. At K=3, its expected outcomes matched all 16 fixtures, including four withheld cases; this is not an independent benchmark or production accuracy. The optional Claude request path is mock-tested, not verified against a live provider.

## Walkthrough

- **Ask knowledge:** ask a fictional support question, filter by source area and candidate limit, inspect BM25-ranked passages and matched terms, follow citation links to the original passage, and see an explicit abstention or block when evidence is insufficient.
- **Source library:** 13 original fictional documents, 10 approved, one archived, one draft, one quarantined. Each document has a stable ID, version, owner, date and heading-level passages. Non-approved sources are excluded from the index and model context.
- **Evaluation:** 16 hand-labelled scenarios, including 12 answerable questions, unsupported questions, scoped-out retrieval and an instruction-override test. Adjust K, see Hit@1, Hit@K, MRR and abstention, inspect each row and export a CSV.
- **Architecture & controls:** retrieval method, evidence gate, optional generation setup, candidate validation and responsible enterprise pilot plan.

## Architecture

```mermaid
flowchart LR
    A[Approved fictional documents] --> B[Section-level lexical index]
    Q[Fictional question] --> C[Query gate and alias normalisation]
    B --> D[BM25 ranked passages]
    C --> D
    D --> E{Relevance gate}
    E -->|Insufficient| F[Abstain and escalate]
    E -->|Pass| G[Exact source passages and citation IDs]
    G --> H[Public evidence answer]
    G --> I[Optional local Claude candidate]
    I --> J[Check citation IDs and exact quotes]
    J -->|Invalid or unavailable| H
    J -->|Valid structure| K[Unverified candidate for human review]
```

The entire public dataset is fictional and visible. A source area filter is a retrieval filter, not an access-control boundary. The local model call is intentionally limited to the curated answerable sample questions, not free-form user queries or uploaded documents.

## Reproducible local demo

Open `index.html` directly. No external dependencies or API calls in the browser-hosted demo.

```sh
node build.js
node test.js
```

The deterministic engine and mocked provider success/fallback tests pass. Optional browser interaction suite requires Playwright and a separately installed Chromium:

```sh
npm install --no-save playwright
npx playwright install chromium
node test-browser.js
```

## Optional local Claude generation

Requires Node.js 20+ and a separately authorised Anthropic API account. Configure `ANTHROPIC_API_KEY` securely in the shell environment, and `ANTHROPIC_MODEL` to an approved model ID available to that account. Never commit secrets; do not paste them into the browser. The service uses the Claude Messages API and defaults to API version `2026-10-21`; set `ANTHROPIC_API_VERSION` or `ANTHROPIC_WORKSPACE_ID` if appropriate for the account. Usage may incur charges.

```sh
node build.js
# Set ANTHROPIC_API_KEY and ANTHROPIC_MODEL securely first.
ENABLE_CLAUDE=1 node server.js
# Open http://127.0.0.1:8787 in a browser.
```

Select a curated answerable sample (All areas, 4 candidates), then explicitly press **Generate with Claude**. The server independently reruns retrieval, sends the fixture question and approved passages to the fixed provider endpoint, and validates structured returned points. Each point must cite a selected passage and include a verbatim quotation from it. These checks do not prove the generated claim is true; specialist review is required. Invalid responses, errors and timeouts fall back to the evidence-only answer. With no enabled configuration, the server cannot send external requests.

Official integration references: [Claude Messages API](https://platform.claude.com/docs/en/api/messages/create), [API key guidance](https://platform.claude.com/docs/en/manage-claude/api-keys). Checked 26 December 2026.

## Evaluation at default K = 3

| Measure | Synthetic fixture result |
|---|---:|
| Answerable fixtures | 12 |
| Expected top-ranked passage / Hit@1 | 12/12 |
| Expected passage in top 3 / Hit@3 | 12/12 |
| Mean reciprocal rank | 1.00 |
| Expected passage used in evidence answer | 12/12 |
| Unsupported/scoped-out/instruction-override queries withheld | 4/4 |
| Total matched fixture outcomes | 16/16 |

These are intentionally small constructed questions written alongside the corpus, not independently held-out benchmarks, measured production accuracy, model factuality, or business savings.

## Retrieval method and limits

BM25 uses corpus IDF, repeated title/heading terms, k₁=1.2 and b=0.75. A small curated alias dictionary normalises variant terms; this is lexical retrieval, not a learned embedding index or vector database. The source index includes only the 10 approved fictional documents. The relevance gate requires at least two distinct matched query terms, at least 50% coverage and BM25 score ≥2.2; up to three supporting passages must also clear the relative score threshold. A simple input pattern guard blocks obvious instruction overrides/secret disclosure; it is not comprehensive injection prevention. Candidate scores and coverage are **not probabilities of correctness**. Source content is quoted exactly; semantic relevance and correctness require human review.

The optional service binds to loopback, enforces an exact host and origin, requests JSON, accepts only the 12 known answerable fictional sample IDs, restricts calls and uses a fixed endpoint with timeout. No arbitrary question, uploaded data, credentials or employer material are included in model context. It has no production authentication, durable logging or permission enforcement and must not be made publicly accessible. Real systems need authorised permission-aware source ingestion, access control, secure provider decisions, data minimisation and secret management, quality/latency/cost benchmarks, grounded-answer review and human escalation. Evaluate independently on unseen questions and compare validated semantic embeddings/hybrid reranking before scaling.

## Files

- `corpus.js`: original fictional documents and labelled fixture questions.
- `engine.js`: approved-only BM25 index, query aliases, relevance gates, retrieval evaluation, citation and quote validation.
- `template.html` / `app.js`: responsive search workspace, source library, evaluation and architecture interface.
- `build.js` / `index.html`: reproducible standalone demo.
- `server.js`: opt-in, loopback-only sample generation service.
- `test.js`: deterministic retrieval and mocked provider tests.
- `test-browser.js`: optional browser smoke tests.

## Visual assets

Project-specific vector artwork, SVG navigation icons, favicons and social preview graphics are maintained in the central [portfolio assets directory](https://github.com/liamwjeyre/liamwjeyre.github.io/tree/main/assets). The published project uses the sibling <code>../assets/</code> path on GitHub Pages; for a fully offline visual preview, place that directory alongside the cloned project folder (the application logic remains independent of the artwork).
