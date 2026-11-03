import test from 'node:test';
import assert from 'node:assert/strict';
import {amountMatches} from '../../deployment/benchmark/amounts.mjs';

test('benchmark readback accepts exact compact, fractional, grouped and signed chapitas', () => {
  for (const [display, minor] of [
    ['0 chapitas', 0], ['10 chapitas', 1000], ['1 chapita', 100],
    ['0,01 chapitas', 1], ['12,34 chapitas', 1234], ['1.250 chapitas', 125000],
    ['1.250,55 chapitas', 125055], ['-10 chapitas', -1000], ['-1 chapita', -100],
    ['-0,01 chapitas', -1], ['-1.250,55 chapitas', -125055],
    ['90.000.000.000 chapitas', 9000000000000],
    ['90.071.992.547.409,93 chapitas', 9007199254740993n],
  ]) {
    const html = `<dd id="other">999 chapitas</dd><dd class="value" id="amount">\n${display}\n</dd>`;
    assert.equal(amountMatches(html, 'amount', minor), true, display);
    assert.equal(amountMatches(html, 'amount', BigInt(minor) + 1n), false, display);
  }
});

test('benchmark readback rejects malformed, ambiguous, missing and imprecise amounts', () => {
  for (const display of ['10,001 chapitas', '1.25,00 chapitas', '1..000 chapitas', '1e3 chapitas',
    '10 chapitas 20 chapitas', 'ten chapitas', '1,1 chapitas', 'Bs 10,00', '10 chapitas extra']) {
    assert.equal(amountMatches(`<dd id="amount">${display}</dd>`, 'amount', 1000), false, display);
  }
  assert.equal(amountMatches('<dd id="other">10 chapitas</dd>', 'amount', 1000), false);
  assert.equal(amountMatches('<dd id="amount">1 chapita</dd>', 'amount', NaN), false);
  assert.equal(amountMatches('<dd id="amount">1 chapita</dd>', 'amount', 9007199254740993), false);
});
