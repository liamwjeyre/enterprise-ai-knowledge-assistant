# Run the knowledge assistant evidence pilot

Only the curated fictional test sample is sent on the optional live path. No employer data, actual customer tickets, confidential documents or personal information are needed.

## 1. Local, no API access required

Install a current supported Node.js LTS release from [nodejs.org](https://nodejs.org/), clone or download this repository, and open a terminal in its directory:

```sh
node build.js
node test.js
node pilot-test.js
node run-pilot.js
```

The last command prints a JSON receipt with the local retrieval evaluation and the evidence ID for one fictional query. It must say `offline-retrieval`, `provider.attempted: false`, and `customerDelivery: false`. There is no model request in this mode. The local evaluation should show 16/16 constructed fixture outcomes (12 answerable and 4 withheld). This is not a production benchmark.

## 2. Optional live request

Create a Developer API key in the [Claude Console](https://platform.claude.com/), use the [official key setup instructions](https://platform.claude.com/docs/en/get-api-key), select an active model available to your account, and review pricing and spending controls. The model access and any related charges are your decision.

For macOS/Linux (bash or zsh), use a hidden-input prompt instead of writing the key in shell history. In bash:

```bash
read -r -s -p "Claude Developer API key: " ANTHROPIC_API_KEY
printf '\n'
export ANTHROPIC_API_KEY
read -r -p "Approved model ID: " ANTHROPIC_MODEL
export ANTHROPIC_MODEL
export ENABLE_CLAUDE=1
node run-pilot.js --live
unset ANTHROPIC_API_KEY ANTHROPIC_MODEL ENABLE_CLAUDE
```

If using zsh, start `bash` first. On Windows or other shells, follow the provider's [environment-variable guidance](https://platform.claude.com/docs/en/manage-claude/api-keys). Use a workspace-scoped Developer key. If your key acts across workspaces, securely configure `ANTHROPIC_WORKSPACE_ID` in your environment as required. Never place secrets in repository files or a public screenshot.

The explicit `--live` flag allows one non-streaming request to the fixed Anthropic Messages API for the fictional sample T01. The max output cap is 600 tokens. No request occurs if the live configuration is missing.

## 3. Understand the receipt

- `mode`: offline retrieval, a real API attempt, or explicitly labelled mock test.
- `provider.attempted` / `responseReceived`: whether the request was attempted and a response obtained. A network failure is not a successful live run.
- `status`, `model`, token counts: returned metadata only; null when not present.
- `result`: candidate, fallback, disabled or not configured.
- `candidate`: when accepted by structural validation, each proposed point cites an approved passage with a verbatim quotation.
- `reviewRequired` and `customerDelivery`: must remain true and false respectively.

A model candidate is not a verified answer; review each point against the cited passage. Never publish raw provider logs, credentials or billing data. Capture the date, repository commit, actual response outcome and human review decision; only share the synthetic, scrubbed receipt if you have actually run it.

You can also use the existing optional local browser interface: securely set the same environment variables then run `node server.js` and open http://127.0.0.1:8787. Select the curated sample and deliberately press Generate with Claude. Stop the server and unset the key after use.

## 4. Tell the story

In an interview, explain the difference between lexical retrieval, a generated answer and an approved response. Show the withheld cases, not just the successful ones. Demonstrate how you would measure retrieval quality, specialist review and adoption before scaling.

The repository's tests cover offline retrieval and mocked provider success/fallback. **No live Claude API call has been performed here.** That evidence becomes available only after your own authorised run.

For a separate n8n pilot with no model credentials, use the [Support Automation Lab runbook](https://github.com/liamwjeyre/support-automation-lab/blob/main/LIVE_PILOT.md).
