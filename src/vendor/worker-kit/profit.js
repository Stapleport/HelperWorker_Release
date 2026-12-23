
export function evaluateProfit({ expectedNative, gasUnits, gasPriceWei, bufferX10 = 12n }) {
  const expected = BigInt(expectedNative);
  const costNative = BigInt(gasUnits) * BigInt(gasPriceWei);
  const requiredNative = (costNative * BigInt(bufferX10) + 9n) / 10n;
  return {
    ok: expected > 0n && expected >= requiredNative,
    expected,
    costNative,
    gasCost: costNative,
    requiredNative,
    threshold: requiredNative,
    margin: expected - costNative,
  };
}

export function minOutFromQuote(quote, minOutBps = 9500n) {
  return (BigInt(quote) * BigInt(minOutBps)) / 10000n;
}
