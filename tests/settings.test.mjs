// Run with node --test tests/settings.test.mjs after npm ci.
// Exercise the same TypeScript as the extension, with in-memory browser APIs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

function load(file, imports, chrome) {
  const source = readFileSync(new URL('../' + file, import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const exports = {};
  runInNewContext(outputText, {
    exports, chrome, require(name) {
      assert.ok(name in imports, 'No fixture for ' + name);
      return imports[name];
    },
  });
  return exports;
}

function storage() {
  const state = {};
  let failed = false;
  const local = {
    async get() { return structuredClone(state); },
    async set(patch) {
      if (failed) {
        failed = false;
        throw new Error('Storage unavailable');
      }
      Object.assign(state, structuredClone(patch));
    },
  };
  return {
    worker: load('src/background/store.ts', { '../lib/id': {} }, { storage: { local } }),
    failNext() { failed = true; },
  };
}

test('overlapping prompt, provider and slider edits all survive reopening', async () => {
  const { worker } = storage();
  await Promise.all([
    worker.saveSettings({ systemPrompt: 'Use plain language.' }),
    worker.setProviderConfig('custom', { baseUrl: 'https://example.test/api' }),
    worker.saveSettings({ temperature: 0.4 }),
  ]);
  const saved = await worker.getSettings();
  assert.equal(saved.temperature, 0.4);
  assert.equal(saved.systemPrompt, 'Use plain language.');
  assert.equal(saved.providers.custom.baseUrl, 'https://example.test/api');
});

test('a read issued after an edit waits for persistence, even on immediate reopen', async () => {
  const { worker } = storage();
  const write = worker.saveSettings({ systemPrompt: 'Stay concise.' });
  const saved = await worker.getSettings();
  await write;
  assert.equal(saved.systemPrompt, 'Stay concise.');
});

test('a failed write does not block the next change', async () => {
  const { worker, failNext } = storage();
  failNext();
  await assert.rejects(worker.saveSettings({ temperature: 0.2 }), /unavailable/);
  await worker.saveSettings({ temperature: 0.5 });
  assert.equal((await worker.getSettings()).temperature, 0.5);
});

// Keep the initial hook state and explicitly control the order of worker replies.
function panel() {
  const state = [];
  const callbacks = [];
  const react = {
    useCallback: fn => fn,
    useEffect: fn => fn(),
    useRef: current => ({ current }),
    useState(initial) {
      const i = state.push(initial) - 1;
      return [initial, next => { state[i] = typeof next === 'function' ? next(state[i]) : next; }];
    },
  };
  const rpc = {
    sendSettingsRpc() {
      return new Promise((resolve, reject) => callbacks.push({ resolve, reject }));
    },
  };
  const { useSettings } = load('src/sidepanel/state/useSettings.ts', {
    react, '../../lib/messaging': rpc,
  });
  const hook = useSettings();
  return {
    hook,
    text: () => state[0]?.systemPrompt,
    reply(index, text) {
      callbacks[index].resolve({ ok: true, settings: { systemPrompt: text } });
    },
    fail(index) { callbacks[index].reject(new Error('Worker disconnected')); },
  };
}

test('typing is immediate and an older reply cannot overwrite newer text', async () => {
  const p = panel();
  p.reply(0, '');
  await new Promise(resolve => setImmediate(resolve));
  const first = p.hook.update({ systemPrompt: 'Read' });
  const second = p.hook.update({ systemPrompt: 'Read this.' });
  const whileWaiting = p.text();
  p.reply(2, 'Read this.');
  await second;
  p.reply(1, 'Read');
  await first;
  assert.equal(whileWaiting, 'Read this.');
  assert.equal(p.text(), 'Read this.');
});

test('a disconnected worker does not trap the UI in an unhandled rejection', async () => {
  const p = panel();
  p.reply(0, '');
  await new Promise(resolve => setImmediate(resolve));
  const change = p.hook.update({ systemPrompt: 'Example' });
  p.fail(1);
  await assert.doesNotReject(change);
});

test('settings replies preserve connection indicators without returning credentials', async () => {
  const { worker } = storage();
  const provider = {
    apiKey: 'fixture-only',
    oauth: { accessToken: 'example', refreshToken: 'example', accountLabel: 'Demo' },
    baseUrl: 'https://provider.invalid/v1',
    extraHeaders: { 'X-Example': 'credential' },
  };
  const saved = await worker.saveSettings({ providers: { custom: provider } });
  const reply = worker.panelSettings(saved);
  assert.equal(reply.ok, true);
  assert.deepEqual([...reply.keyedProviderIds], ['custom']);
  assert.deepEqual(structuredClone(reply.settings.providers.custom), {
    apiKey: '', oauth: { accessToken: '', accountLabel: 'Demo' }, baseUrl: provider.baseUrl,
  });
  assert.deepEqual(structuredClone((await worker.getSettings()).providers.custom), provider);
  const cleared = await worker.clearProviderKey('custom');
  assert.equal(worker.panelSettings(cleared).keyedProviderIds.length, 0);
});

test('the panel can distinguish a rejected save from an accepted retry', async () => {
  const p = panel();
  p.reply(0, '');
  const failed = p.hook.setKey('custom', 'fixture');
  p.fail(1);
  assert.equal(await failed, false);
  const retried = p.hook.setKey('custom', 'fixture');
  p.reply(2, '');
  assert.equal(await retried, true);
});
