'use strict';

const { performance } = require('node:perf_hooks');
const E = require('./engine.js');
const S = require('./server.js');

/**
 * A deliberately small evidence receipt. Default is local retrieval only.
 * A live request is made only when --live and the configured credentials exist.
 * Tests can inject a provider; those reports are explicitly marked as mocked.
 */
async function runPilot({
  live = false,
  env = process.env,
  fetchImpl = globalThis.fetch
} = {}) {
  const evaluation = E.evaluate('All areas', 3);
  const fixture = E.fixtures.find(item => item.id === 'T01');
  const retrieval = E.search(fixture.q, fixture.area, 4);
  const report = {
    capturedAt: new Date().toISOString(),
    mode: live
      ? (fetchImpl === globalThis.fetch ? 'live-api-attempt' : 'mock-provider-test')
      : 'offline-retrieval',
    data: 'fictional fixtures only',
    evaluation: {
      passed: evaluation.passed,
      total: evaluation.total,
      hit1: evaluation.hit1,
      answerable: evaluation.known,
      withheld: evaluation.abstained,
      unsupported: evaluation.unknown
    },
    sample: {
      id: fixture.id,
      question: fixture.q,
      retrieval: retrieval.state,
      evidenceIds: retrieval.evidence.map(item => item.id)
    },
    provider: {
      attempted: false,
      responseReceived: false,
      model: null,
      status: null,
      inputTokens: null,
      outputTokens: null,
      elapsedMs: null
    },
    result: live ? 'not-configured' : 'retrieval-only',
    reviewRequired: true,
    customerDelivery: false
  };

  if (!live) return report;
  const cfg = S.config(env);
  if (!cfg.enabled) {
    report.note = 'Set ENABLE_CLAUDE=1, ANTHROPIC_API_KEY and ANTHROPIC_MODEL securely first.';
    return report;
  }

  const recordFetch = async (url, options) => {
    report.provider.attempted = true;
    const start = performance.now();
    try {
      const response = await fetchImpl(url, options);
      report.provider.responseReceived = true;
      report.provider.status = Number.isInteger(response.status)
        ? response.status : null;
      return {
        ok: response.ok,
        json: async () => {
          const body = await response.json();
          report.provider.model = typeof body.model === 'string' ? body.model : null;
          report.provider.inputTokens = Number.isInteger(body.usage?.input_tokens)
            ? body.usage.input_tokens : null;
          report.provider.outputTokens = Number.isInteger(body.usage?.output_tokens)
            ? body.usage.output_tokens : null;
          return body;
        }
      };
    } finally {
      report.provider.elapsedMs = Math.round(performance.now() - start);
    }
  };

  const result = await S.generate(fixture.id, { cfg, fetchImpl: recordFetch });
  report.result = result.kind;
  report.note = result.message;
  if (result.kind === 'candidate') report.candidate = result.points;
  return report;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.some(arg => arg !== '--live') || args.length > 1) {
    console.error('Usage: node run-pilot.js [--live]');
    process.exitCode = 2;
  } else {
    runPilot({ live: args.includes('--live') })
      .then(report => {
        console.log(JSON.stringify(report, null, 2));
        if (args.includes('--live') && report.result !== 'candidate') {
          process.exitCode = 1;
        }
      })
      .catch(() => {
        // Never dump provider responses, authorization headers or credentials.
        console.error('Pilot failed before a report was available.');
        process.exitCode = 1;
      });
  }
}

module.exports = { runPilot };
