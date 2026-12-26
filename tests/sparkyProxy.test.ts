import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@/parts';
import {
  analyzeMentorContext,
  createMentorProvider,
  DEFAULT_MENTOR_SETTINGS,
  loadMentorSettings,
} from '@/mentor/aiProvider';
import { isSparkyProxyConfigured } from '@/config/sparky';
import { useCircuitStore } from '@/state/useCircuitStore';
import { useSimulationStore } from '@/state/useSimulationStore';
import { getPartDefinition } from '@/parts/registry';
import { PartInstance, WireInstance } from '@/parts/types';
import {
  DEFAULT_GEMINI_FALLBACK_MODELS,
  DEFAULT_GEMINI_MODEL,
  handleSparkyProxyRequest,
  resetWorkerRateLimitMemoryForTests,
  SparkyWorkerEnv,
} from '../sparky-proxy/src/index';

function makePart(
  instanceId: string,
  partId: string,
  props: Record<string, unknown> = {}
): PartInstance {
  const def = getPartDefinition(partId)!;
  return {
    instanceId,
    partId,
    x: 0,
    y: 0,
    rotation: 0,
    props: { ...def.defaultProps, ...props },
  };
}

function wire(id: string, p1: string, pin1: string, p2: string, pin2: string): WireInstance {
  return {
    id,
    from: { partInstanceId: p1, pinId: pin1 },
    to: { partInstanceId: p2, pinId: pin2 },
    color: '#ff6b3d',
  };
}

function setupSampleLedCircuit() {
  useCircuitStore.getState().loadProject(
    {
      version: 1,
      projectName: 'Sparky Proxy LED Test',
      backdrop: 'sunset-clouds',
      savedAt: '2026-01-01T00:00:00.000Z',
      arduinoCode: '',
      parts: [
        makePart('bat1', 'battery', { voltage: 9, internalResistance: 1.5 }),
        makePart('r1', 'resistor', { resistance: 330, powerRating: 0.25 }),
        makePart('led1', 'led', { color: 'red' }),
      ],
      wires: [
        wire('w1', 'bat1', 'pos', 'r1', 'a'),
        wire('w2', 'r1', 'b', 'led1', 'anode'),
        wire('w3', 'led1', 'cathode', 'bat1', 'neg'),
      ],
    },
    true
  );
  useCircuitStore.getState().toggleRunning(true);
  useSimulationStore.getState().recompute();
}

const TEST_PROXY_URL = 'https://circuitforge-sparky-proxy.example-student.workers.dev';

describe('Sparky Hosted Proxy & Fallback', () => {
  const prevFetch = globalThis.fetch;

  beforeEach(() => {
    resetWorkerRateLimitMemoryForTests();
    setupSampleLedCircuit();
  });

  afterEach(() => {
    globalThis.fetch = prevFetch;
    vi.restoreAllMocks();
  });

  it('defaults new users to instant hosted Sparky without requiring any key', () => {
    expect(DEFAULT_MENTOR_SETTINGS.provider).toBe('hosted');
    expect(DEFAULT_MENTOR_SETTINGS.apiKey).toBe('');
    expect(loadMentorSettings().provider).toBe('hosted');
    expect(isSparkyProxyConfigured(TEST_PROXY_URL)).toBe(true);
    expect(isSparkyProxyConfigured('https://circuitforge-sparky-proxy.YOUR-SUBDOMAIN.workers.dev')).toBe(false);
  });

  it('streams a normal reply through the mocked Cloudflare Worker with circuit awareness & no personal logs', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const upstreamGeminiSse =
      'data: {"candidates":[{"content":{"parts":[{"text":"With 9V and a 330Ω resistor, "}]}}]}\n\n' +
      'data: {"candidates":[{"content":{"parts":[{"text":"your red LED runs safely around 21 mA."}]}}]}\n\n' +
      'data: [DONE]\n\n';

    let geminiRequestBody = '';
    let geminiKeyHeader = '';

    const workerEnv: SparkyWorkerEnv = {
      GEMINI_API_KEY: 'secret-test-key-never-exposed',
      GEMINI_MODEL: 'gemini-flash-latest',
      ALLOWED_ORIGINS: 'https://tejaskillerop.github.io,http://localhost:5173',
      RATE_LIMIT_PER_MINUTE: '10',
      RATE_LIMIT_PER_DAY: '60',
    };

    // Mock global fetch so client calls go to our Worker and Worker calls go to mock Gemini
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url === TEST_PROXY_URL) {
        const headers = new Headers(init?.headers);
        headers.set('Origin', 'http://localhost:5173');
        headers.set('CF-Connecting-IP', '203.0.113.10');
        return handleSparkyProxyRequest(
          new Request(url, {
            method: init?.method ?? 'POST',
            headers,
            body: init?.body,
          }),
          workerEnv
        );
      }

      if (url.startsWith('https://generativelanguage.googleapis.com/')) {
        geminiKeyHeader = new Headers(init?.headers).get('x-goog-api-key') ?? '';
        geminiRequestBody = String(init?.body ?? '');
        return new Response(
          new ReadableStream<Uint8Array>({
            start(controller) {
              controller.enqueue(new TextEncoder().encode(upstreamGeminiSse));
              controller.close();
            },
          }),
          { status: 200, headers: { 'Content-Type': 'text/event-stream' } }
        );
      }

      throw new Error(`Unexpected URL ${url}`);
    }) as typeof fetch;

    const analysis = analyzeMentorContext();
    const provider = createMentorProvider({
      ...DEFAULT_MENTOR_SETTINGS,
      provider: 'hosted',
      proxyUrl: TEST_PROXY_URL,
    });

    const streamedChunks: string[] = [];
    const reply = await provider.generateReply({
      userMessage: 'Is my LED current safe?',
      history: [
        { role: 'user', text: 'I built an LED circuit.' },
        { role: 'assistant', text: 'Great! Press RUN so I can check it.' },
      ],
      analysis,
      onChunk: (partial) => streamedChunks.push(partial),
    });

    expect(reply.source).toBe('hosted');
    expect(reply.errorCode).toBeUndefined();
    expect(reply.text).toBe('With 9V and a 330Ω resistor, your red LED runs safely around 21 mA.');
    expect(streamedChunks).toEqual([
      'With 9V and a 330Ω resistor, ',
      'With 9V and a 330Ω resistor, your red LED runs safely around 21 mA.',
    ]);
    expect(geminiKeyHeader).toBe('secret-test-key-never-exposed');
    expect(geminiRequestBody).toContain('330');
    expect(geminiRequestBody).toContain('Sparky Proxy LED Test');
    expect(geminiRequestBody).toContain('I built an LED circuit.');
    expect(logSpy).not.toHaveBeenCalled();
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it('enforces per-minute and daily rate limits in the Worker and falls back kindly without raw errors', async () => {
    const workerEnv: SparkyWorkerEnv = {
      GEMINI_API_KEY: 'secret-test-key',
      ALLOWED_ORIGINS: 'https://tejaskillerop.github.io,http://localhost:5173',
      RATE_LIMIT_PER_MINUTE: '1',
      RATE_LIMIT_PER_DAY: '5',
    };

    const routeThroughWorker = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url === TEST_PROXY_URL) {
        const headers = new Headers(init?.headers);
        headers.set('Origin', 'https://tejaskillerop.github.io');
        headers.set('CF-Connecting-IP', '198.51.100.42');
        return handleSparkyProxyRequest(
          new Request(url, { method: init?.method ?? 'POST', headers, body: init?.body }),
          workerEnv
        );
      }
      return new Response(
        'data: {"candidates":[{"content":{"parts":[{"text":"First answer."}]}}]}\n\ndata: [DONE]\n\n',
        { status: 200 }
      );
    });
    globalThis.fetch = routeThroughWorker as typeof fetch;

    const provider = createMentorProvider({
      ...DEFAULT_MENTOR_SETTINGS,
      provider: 'hosted',
      proxyUrl: TEST_PROXY_URL,
    });
    const analysis = analyzeMentorContext();

    // First message succeeds
    const first = await provider.generateReply({ userMessage: 'Check my circuit', analysis });
    expect(first.source).toBe('hosted');
    expect(first.text).toBe('First answer.');

    // Second message within the same minute hits minute limit -> graceful offline fallback
    const minuteLimited = await provider.generateReply({
      userMessage: 'At what point will my LED burn out?',
      analysis,
    });
    expect(minuteLimited.errorCode).toBe('RATE_LIMITED');
    expect(minuteLimited.source).toBe('basic-checks');
    expect(minuteLimited.fallbackNotice).toContain('Offline Basic Checks');
    expect(minuteLimited.text).toContain('11.95V'); // Offline burnout calculator still works!
    expect(minuteLimited.text).not.toContain('429');

    // Daily quota exhausted -> friendly daily quota notice + offline fallback
    resetWorkerRateLimitMemoryForTests();
    const dailyEnv: SparkyWorkerEnv = {
      GEMINI_API_KEY: 'secret-test-key',
      ALLOWED_ORIGINS: 'https://tejaskillerop.github.io',
      RATE_LIMIT_PER_MINUTE: '10',
      RATE_LIMIT_PER_DAY: '1',
    };
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url === TEST_PROXY_URL) {
        const headers = new Headers(init?.headers);
        headers.set('Origin', 'https://tejaskillerop.github.io');
        headers.set('CF-Connecting-IP', '198.51.100.43');
        return handleSparkyProxyRequest(
          new Request(url, { method: init?.method ?? 'POST', headers, body: init?.body }),
          dailyEnv
        );
      }
      return new Response('data: {"candidates":[{"content":{"parts":[{"text":"OK"}]}}]}\n\n', {
        status: 200,
      });
    }) as typeof fetch;

    await provider.generateReply({ userMessage: 'First today', analysis });
    const dailyLimited = await provider.generateReply({
      userMessage: 'Explain live voltages & currents',
      analysis,
    });
    expect(dailyLimited.errorCode).toBe('RATE_LIMITED');
    expect(dailyLimited.fallbackNotice).toContain('free daily cloud quota');
    expect(dailyLimited.text).toContain('21.08');
  });

  it('blocks disallowed origins at the Worker and validates empty or oversized messages', async () => {
    const workerEnv: SparkyWorkerEnv = {
      GEMINI_API_KEY: 'secret-test-key',
      ALLOWED_ORIGINS: 'https://tejaskillerop.github.io,http://localhost:5173',
      MAX_MESSAGE_CHARS: '200',
    };

    // Blocked origin gets HTTP 403 and no Access-Control-Allow-Origin header
    const blockedRes = await handleSparkyProxyRequest(
      new Request(TEST_PROXY_URL, {
        method: 'POST',
        headers: {
          Origin: 'https://unauthorized-clone.example',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userMessage: 'Hi', circuitState: {} }),
      }),
      workerEnv
    );
    expect(blockedRes.status).toBe(403);
    expect(blockedRes.headers.get('Access-Control-Allow-Origin')).toBeNull();

    // Missing Origin header is also rejected
    const noOriginRes = await handleSparkyProxyRequest(
      new Request(TEST_PROXY_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userMessage: 'Hi', circuitState: {} }),
      }),
      workerEnv
    );
    expect(noOriginRes.status).toBe(403);

    // Empty message is rejected with 400
    const emptyRes = await handleSparkyProxyRequest(
      new Request(TEST_PROXY_URL, {
        method: 'POST',
        headers: { Origin: 'http://localhost:5173', 'Content-Type': 'application/json' },
        body: JSON.stringify({ userMessage: '   ', circuitState: {} }),
      }),
      workerEnv
    );
    expect(emptyRes.status).toBe(400);

    // Very long message is rejected cleanly with 400
    const longRes = await handleSparkyProxyRequest(
      new Request(TEST_PROXY_URL, {
        method: 'POST',
        headers: { Origin: 'http://localhost:5173', 'Content-Type': 'application/json' },
        body: JSON.stringify({ userMessage: 'x'.repeat(201), circuitState: {} }),
      }),
      workerEnv
    );
    expect(longRes.status).toBe(400);

    // Client handles a blocked origin cleanly by falling back without raw errors
    globalThis.fetch = vi.fn().mockResolvedValueOnce(blockedRes) as typeof fetch;
    const analysis = analyzeMentorContext();
    const provider = createMentorProvider({
      ...DEFAULT_MENTOR_SETTINGS,
      provider: 'hosted',
      proxyUrl: TEST_PROXY_URL,
    });
    const clientFallback = await provider.generateReply({
      userMessage: 'Check my circuit',
      analysis,
    });
    expect(clientFallback.errorCode).toBe('ORIGIN_BLOCKED');
    expect(clientFallback.source).toBe('basic-checks');
    expect(clientFallback.text).not.toContain('403');

    // Request payload byte cap returns 413 cleanly
    const oversizedReq = await handleSparkyProxyRequest(
      new Request(TEST_PROXY_URL, {
        method: 'POST',
        headers: { Origin: 'http://localhost:5173', 'Content-Type': 'application/json' },
        body: JSON.stringify({ userMessage: 'Hi', circuitState: { blob: 'z'.repeat(60000) } }),
      }),
      { ...workerEnv, MAX_REQUEST_BYTES: '1024' }
    );
    expect(oversizedReq.status).toBe(413);
  });

  it('caps streamed reply length cleanly at MAX_REPLY_CHARS', async () => {
    const workerEnv: SparkyWorkerEnv = {
      GEMINI_API_KEY: 'secret-test-key',
      ALLOWED_ORIGINS: 'http://localhost:5173',
      MAX_REPLY_CHARS: '25',
    };
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url === TEST_PROXY_URL) {
        return handleSparkyProxyRequest(
          new Request(url, {
            method: 'POST',
            headers: { Origin: 'http://localhost:5173', 'Content-Type': 'application/json' },
            body: init?.body,
          }),
          workerEnv
        );
      }
      return new Response(
        'data: {"candidates":[{"content":{"parts":[{"text":"1234567890123456789012345678901234567890"}]}}]}\n\ndata: [DONE]\n\n',
        { status: 200 }
      );
    }) as typeof fetch;

    const analysis = analyzeMentorContext();
    const provider = createMentorProvider({
      ...DEFAULT_MENTOR_SETTINGS,
      provider: 'hosted',
      proxyUrl: TEST_PROXY_URL,
    });
    const res = await provider.generateReply({ userMessage: 'Short check', analysis });
    expect(res.source).toBe('hosted');
    expect(res.text.length).toBe(25);
  });

  it('falls back kindly to Offline Basic Checks when the proxy is down or unreachable', async () => {
    globalThis.fetch = vi.fn().mockRejectedValueOnce(new Error('ECONNREFUSED')) as typeof fetch;

    const analysis = analyzeMentorContext();
    const provider = createMentorProvider({
      ...DEFAULT_MENTOR_SETTINGS,
      provider: 'hosted',
      proxyUrl: TEST_PROXY_URL,
    });

    const downReply = await provider.generateReply({
      userMessage: 'Explain live voltages & currents',
      analysis,
    });

    expect(downReply.errorCode).toBe('PROXY_DOWN');
    expect(downReply.source).toBe('basic-checks');
    expect(downReply.fallbackNotice).toContain('temporarily unreachable');
    expect(downReply.text).toContain('21.08');
    expect(downReply.text).not.toContain('ECONNREFUSED');
    expect(downReply.text).not.toContain('Error:');
  });

  it('uses gemini-3.8-flash by default, filters thought parts, and returns numeric upstreamStatus on upstream failure', async () => {
    expect(DEFAULT_GEMINI_MODEL).toBe('gemini-3.8-flash');

    const workerEnv: SparkyWorkerEnv = {
      GEMINI_API_KEY: 'secret-test-key-never-leak',
      ALLOWED_ORIGINS: 'http://localhost:5173',
    };

    let requestedUrl = '';
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      requestedUrl = typeof input === 'string' ? input : input.toString();
      return new Response(
        'data: {"candidates":[{"content":{"parts":[{"text":"Internal reasoning","thought":true},{"text":"Visible answer."}]}}]}\n\ndata: [DONE]\n\n',
        { status: 200 }
      );
    }) as typeof fetch;

    const okRes = await handleSparkyProxyRequest(
      new Request(TEST_PROXY_URL, {
        method: 'POST',
        headers: { Origin: 'http://localhost:5173', 'Content-Type': 'application/json' },
        body: JSON.stringify({ userMessage: 'Check my LED', circuitState: {} }),
      }),
      workerEnv
    );
    expect(okRes.status).toBe(200);
    expect(requestedUrl).toContain('models/gemini-3.8-flash:streamGenerateContent?alt=sse');
    const sseText = await okRes.text();
    expect(sseText).toContain('Visible answer.');
    expect(sseText).not.toContain('Internal reasoning');

    globalThis.fetch = vi.fn(async () => {
      return new Response('{"error":{"code":404,"message":"Model not found"}}', { status: 404 });
    }) as typeof fetch;

    const errRes = await handleSparkyProxyRequest(
      new Request(TEST_PROXY_URL, {
        method: 'POST',
        headers: { Origin: 'http://localhost:5173', 'Content-Type': 'application/json' },
        body: JSON.stringify({ userMessage: 'Check my LED', circuitState: {} }),
      }),
      workerEnv
    );
    expect(errRes.status).toBe(502);
    const errJson = (await errRes.json()) as { error: string; upstreamStatus?: number; message: string };
    expect(errJson.error).toBe('UPSTREAM_ERROR');
    expect(errJson.upstreamStatus).toBe(404);
    expect(JSON.stringify(errJson)).not.toContain('secret-test-key');
  });

  it('falls back to the next free-tier Gemini model on 503 and excludes discontinued models', async () => {
    expect(DEFAULT_GEMINI_FALLBACK_MODELS).not.toContain('gemini-2.5-flash');
    expect(DEFAULT_GEMINI_FALLBACK_MODELS.length).toBeGreaterThan(0);

    const calledUrls: string[] = [];
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      calledUrls.push(url);
      if (url.includes('models/gemini-3.8-flash')) {
        return new Response('{"error":{"code":503,"message":"High demand"}}', { status: 503 });
      }
      return new Response(
        'data: {"candidates":[{"content":{"parts":[{"text":"Fallback model succeeded!"}]}}]}\n\ndata: [DONE]\n\n',
        { status: 200 }
      );
    }) as typeof fetch;

    const res = await handleSparkyProxyRequest(
      new Request(TEST_PROXY_URL, {
        method: 'POST',
        headers: { Origin: 'http://localhost:5173', 'Content-Type': 'application/json' },
        body: JSON.stringify({ userMessage: 'Check my LED', circuitState: {} }),
      }),
      {
        GEMINI_API_KEY: 'secret-test-key',
        ALLOWED_ORIGINS: 'http://localhost:5173',
      }
    );

    expect(res.status).toBe(200);
    expect(calledUrls).toHaveLength(2);
    expect(calledUrls[0]).toContain('models/gemini-3.8-flash');
    expect(calledUrls[1]).toContain(`models/${DEFAULT_GEMINI_FALLBACK_MODELS[0]}`);
    const sse = await res.text();
    expect(sse).toContain('Fallback model succeeded!');
  });
});
