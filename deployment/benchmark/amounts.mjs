// Read the exact Spanish presentation emitted by Money.format, never floats.
export function amountMatches(source, id, expected) {
  if (typeof source !== 'string' || !/^[a-z][a-z0-9-]*$/i.test(id) ||
      !(typeof expected === 'bigint' || Number.isSafeInteger(expected))) return false;
  const element = source.match(new RegExp(`<([a-z][a-z0-9]*)\\b[^>]*\\sid="${id}"[^>]*>([\\s\\S]*?)</\\1>`, 'i'));
  const text = element?.[2].replace(/<[^>]*>/g, ' ').trim();
  const amount = text?.match(/^(-?)(0|[1-9][0-9]*|[1-9][0-9]{0,2}(?:\.[0-9]{3})+)(?:,([0-9]{2}))?\s+chapitas?$/);
  if (!amount) return false;
  const minor = (BigInt(amount[2].replaceAll('.', '')) * 100n + BigInt(amount[3] || '0')) *
    (amount[1] === '-' ? -1n : 1n);
  return minor === BigInt(expected);
}
