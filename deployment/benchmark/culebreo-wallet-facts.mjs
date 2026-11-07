// Private observer projection for the exact four-operation terminal cohort.
// Original incoming capacity is independently checked by the persisted reader.
export function walletFinancialFacts(value, {legacy = false, operationIds} = {}) {
  const text = s => typeof s === 'string' && s.trim().length > 0 && s.length <= 8192;
  const rows = value?.rows;
  if (!value || !Array.isArray(operationIds) || operationIds.length !== 4 || new Set(operationIds).size !== 4 ||
      !text(value.available) || !text(value.reserved) ||
      (!legacy && (!text(value.incoming) || value.complete !== 'true' || value.total !== '4')) ||
      !Array.isArray(rows) || rows.length !== 4 || new Set(rows.map(row => row?.id)).size !== 4 ||
      rows.some(row => !operationIds.includes(row?.id)) ||
      !rows.every(row => /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(row?.id || '') && text(row.text)))
    throw new Error('confirmed_complete_owned_wallet_required');
  return {available: value.available.trim(), reserved: value.reserved.trim(), incoming: legacy ? null : value.incoming.trim(),
    total: 4, operations: rows.map(row => ({id: row.id, text: row.text.trim()}))};
}
