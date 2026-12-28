// Run with node --test tests/drafts.test.mjs after npm ci. No extension APIs needed.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const source = readFileSync(new URL('../src/sidepanel/state/drafts.ts', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});
const api = {};
runInNewContext(outputText, { exports: api, Map, Set });
const { reduceDrafts } = api;
const edit = (text) => ({ type: 'edit', text });
const attach = (request) => ({ type: 'attach', request });
const attached = (request, context) => ({ type: 'attached', request, context });
const example = { title: 'Notebook', url: 'https://example.invalid/', text: 'Example' };
const apply = (state, id, event) => reduceDrafts(state, { id, event });

test('typing keeps each unsent draft separate', () => {
  const first = apply(new Map(), 'a', edit('First'));
  const both = apply(first, 'b', edit('Second'));
  assert.equal(first.has('b'), false);
  assert.equal(both.get('a').text, 'First');
  assert.equal(both.get('b').text, 'Second');
  assert.equal(both.has('new'), false);
  const sent = apply(both, 'a', { type: 'clear' });
  assert.equal(sent.has('a'), false);
  assert.equal(sent.get('b').text, 'Second');
});

test('a late attachment belongs only to its requesting conversation', () => {
  const request = Symbol();
  let state = apply(new Map(), 'a', attach(request));
  state = apply(state, 'b', edit('Second'));
  state = apply(state, 'a', attached(request, example));
  assert.equal(state.get('a').attachment, example);
  assert.equal(state.get('b').attachment, null);
  assert.equal(apply(state, 'a', { type: 'remove' }).has('a'), false);
});

test('a deleted draft stays deleted if a pending capture resolves', () => {
  const request = Symbol();
  let state = apply(new Map(), 'a', attach(request));
  state = apply(state, 'b', edit('Keep'));
  const kept = reduceDrafts(state, { retain: ['b'] });
  assert.equal(kept.size, 1);
  assert.equal(kept.has('a'), false);
  assert.equal(apply(kept, 'a', attached(request, example)), kept);
});

test('an earlier request cannot replace a newer capture in the same thread', () => {
  const old = Symbol();
  const current = Symbol();
  let state = apply(new Map(), 'a', attach(old));
  state = apply(state, 'a', { type: 'remove' });
  state = apply(state, 'a', attach(current));
  assert.equal(apply(state, 'a', attached(old, example)), state);
  assert.equal(apply(state, 'a', attached(current, null)).size, 0);
});

test('a failed replacement keeps the previous attachment and newer edits', () => {
  const first = Symbol();
  const retry = Symbol();
  let state = apply(new Map(), 'a', attach(first));
  state = apply(state, 'a', attached(first, example));
  state = apply(state, 'a', attach(retry));
  state = apply(state, 'a', edit('Latest'));
  state = apply(state, 'a', attached(retry, null));
  assert.equal(state.get('a').text, 'Latest');
  assert.equal(state.get('a').attachment, example);
  assert.equal(state.get('a').attaching, null);
});
