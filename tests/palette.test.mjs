import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/styles/index.css', import.meta.url), 'utf8');
function luminance(rgb) {
  const [r, g, b] = rgb.map(value => value / 255)
    .map(x => x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function readable(text, bg, pair) {
  const [light, dark] = [luminance(text), luminance(bg)].sort((a, b) => b - a);
  const ratio = (light + 0.05) / (dark + 0.05);
  assert.ok(ratio >= 4.5, pair + ' contrast ' + ratio.toFixed(2));
}
for (const theme of [':root', '.dark']) {
  test(theme + ' small text and actions remain readable', () => {
    const vars = Object.fromEntries([...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .filter(block => block[1].trim().endsWith(theme))
      .flatMap(block => [...block[2].matchAll(/--([\w-]+):\s*([\d ]+);/g)])
      .map(([, key, value]) => [key, value.split(' ').map(Number)]));
    for (const bg of ['bg', 'bg-input', 'bg-subtle', 'bg-elevated']) {
      for (const fg of ['fg-muted', 'fg-subtle']) readable(vars[fg], vars[bg], fg + '/' + bg);
    }
    for (const bg of ['accent', 'accent-hover']) readable(vars['accent-fg'], vars[bg], bg);
    for (const [fg, alpha] of [['success', 0.15], ['danger', 0.1], ['accent', 0.15]]) {
      const surface = vars['bg-subtle'].map((value, i) => value * (1 - alpha) + vars[fg][i] * alpha);
      readable(vars[fg], surface, fg + ' badge');
    }
  });
}
