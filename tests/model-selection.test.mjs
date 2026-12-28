import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import ts from 'typescript';

const { outputText } = ts.transpileModule(
  readFileSync(new URL('../src/sidepanel/App.tsx', import.meta.url), 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 } },
);

// Render just the props passed to ChatView. No browser, provider or content script runs.
function panel(sendSettingsRpc) {
  const values = [];
  let index = 0;
  let refreshes = 0;
  const state = { conversation: { id: 'one' }, conversations: [], settings: {}, error: null };
  const actions = { refresh() { refreshes++; }, dismissError() { state.error = null; } };
  const react = {
    useCallback: fn => fn,
    useEffect() {},
    useReducer: (_, initial) => [initial, () => {}],
    useRef(initial) { return values[index++] ??= { current: initial }; },
    useState(initial) {
      const i = index++;
      if (!(i in values)) values[i] = typeof initial === 'function' ? initial() : initial;
      return [values[i], next => { values[i] = typeof next === 'function' ? next(values[i]) : next; }];
    },
  };
  const modules = {
    react, 'react/jsx-runtime': { jsx: (_, props) => props },
    '../lib/messaging': { sendSettingsRpc },
    './state/usePanelPort': { usePanelPort: () => [state, actions] },
    './state/drafts': {}, './components/ChatView': {}, './components/SettingsPanel': {},
  };
  const exports = {};
  runInNewContext(outputText, { exports, require(name) { assert.ok(name in modules); return modules[name]; } });
  return { state, refreshes: () => refreshes, render() { index = 0; return exports.default(); } };
}

for (const failure of ['rejected', 'disconnected']) {
  test('model change reports ' + failure + ' writes and allows retry', async () => {
    let save = false;
    const p = panel(async () => {
      if (save) return { ok: true };
      if (failure === 'disconnected') throw new Error('fixture internals');
      return { ok: false, error: 'fixture internals' };
    });
    await p.render().onSelectModel('local', 'example');
    assert.match(p.render().error, /model/i);
    assert.doesNotMatch(p.render().error, /fixture/);
    assert.equal(p.refreshes(), 0);
    save = true;
    await p.render().onSelectModel('local', 'example');
    assert.equal(p.render().error, null);
    assert.equal(p.refreshes(), 1);
  });
}

test('dismissing a model problem preserves the earlier chat error', async () => {
  const p = panel(async () => ({ ok: false }));
  p.state.error = 'Chat error';
  await p.render().onSelectModel('local', 'example');
  assert.match(p.render().error, /model/i);
  p.render().onDismissError();
  assert.equal(p.render().error, 'Chat error');
});

test('outdated failure cannot hide a successful second choice', async () => {
  let finish;
  const p = panel(({ patch }) => patch.activeModelId === 'first'
    ? new Promise(resolve => { finish = resolve; })
    : { ok: true });
  const first = p.render().onSelectModel('local', 'first');
  await p.render().onSelectModel('local', 'second');
  finish({ ok: false });
  await first;
  assert.equal(p.render().error, null);
  assert.equal(p.refreshes(), 1);
});
