'use strict';

const assert = require('node:assert/strict');
const { runPilot } = require('./run-pilot.js');

(async () => {
  let calls = 0;
  const mock = async (url, options) => {
    calls++;
    assert.equal(url, 'https://api.anthropic.com/v1/messages');
    const req = JSON.parse(options.body);
    assert.equal(req.model, 'fixture-model');
    return {
      ok: true,
      status: 200,
      json: async () => ({
        model: 'fixture-model',
        usage: { input_tokens: 123, output_tokens: 45 },
        content: [{
          type: 'text',
          text: JSON.stringify({
            points: [{
              claim: 'Check whether the token is expired.',
              citation: 'KB-101:401-token',
              quote: 'verify that the API token has not expired'
            }]
          })
        }]
      })
    };
  };
  const env = {
    ENABLE_CLAUDE: '1',
    ANTHROPIC_API_KEY: 'test-secret-placeholder',
    ANTHROPIC_MODEL: 'fixture-model'
  };

  const offline = await runPilot({ env, fetchImpl: mock });
  assert.equal(offline.mode, 'offline-retrieval');
  assert.equal(offline.provider.attempted, false);
  assert.equal(offline.evaluation.passed, 16);
  assert.equal(calls, 0);

  const missing = await runPilot({ live: true, env: {}, fetchImpl: mock });
  assert.equal(missing.result, 'not-configured');
  assert.equal(calls, 0);

  const model = await runPilot({ live: true, env, fetchImpl: mock });
  assert.equal(model.mode, 'mock-provider-test');
  assert.equal(model.result, 'candidate');
  assert.equal(model.provider.inputTokens, 123);
  assert.equal(model.provider.outputTokens, 45);
  assert.equal(model.provider.model, 'fixture-model');
  assert.equal(model.reviewRequired, true);
  assert.equal(model.customerDelivery, false);
  assert.equal(calls, 1);
  assert(!JSON.stringify(model).includes(env.ANTHROPIC_API_KEY));

  const failed = await runPilot({
    live: true, env, fetchImpl: async () => ({ ok: false, status: 429 })
  });
  assert.equal(failed.result, 'fallback');
  assert.equal(failed.provider.status, 429);
  assert.equal(failed.provider.attempted, true);
  assert.equal(failed.customerDelivery, false);

  console.log('PASS: offline no-network mode, missing credentials, mock-labelled receipt, usage counts, fallback and no secrets.');
})().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
