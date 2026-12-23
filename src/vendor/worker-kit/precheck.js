
export function gasWithHeadroom(gas, headroomX10 = 12n) {
  return (BigInt(gas) * BigInt(headroomX10)) / 10n;
}

export async function clampGasToBlock(rpcCall, gas) {
  const g = BigInt(gas);
  try {
    const blk = await rpcCall('eth_getBlockByNumber', ['latest', false]);
    const cap = BigInt(blk?.gasLimit ?? 0);
    if (cap > 0n && g > cap) return cap;
  } catch {  }
  return g;
}

export async function gasWithHeadroomClamped(rpcCall, gas, headroomX10 = 12n) {
  return clampGasToBlock(rpcCall, gasWithHeadroom(gas, headroomX10));
}

export function effectiveGasPrice(gasPriceWei, floor = 1n) {
  const p = BigInt(gasPriceWei);
  return p > 0n ? p : BigInt(floor);
}

export function receiptStatus(receipt) {
  const s = receipt?.status;
  if (s === '0x1' || s === '0x01') return 'confirmed';
  if (s === '0x0' || s === '0x00') return 'reverted';
  return 'pending';
}

export function gasReserveOk(walletBalanceWei, costWei, reserveX = 1n) {
  return BigInt(walletBalanceWei) >= BigInt(costWei) * BigInt(reserveX);
}

export async function simulateCall(rpcCall, tx, blockTag = 'latest') {
  const params = [{ ...tx, value: tx.value ?? '0x0' }, blockTag];
  try {
    return { ok: true, result: await rpcCall('eth_call', params) };
  } catch (error) {
    return { ok: false, error };
  }
}

export async function gasPrecheck({
  rpcCall,
  tx,
  defaultGas = 600000n,
  headroomX10 = null,
  skipEstimate = false,
  blockTag = 'latest',
}) {
  if (skipEstimate) {
    return { gas: BigInt(defaultGas), source: 'default', estimateError: null, simulate: null };
  }
  const txParams = { from: tx.from, to: tx.to, data: tx.data, value: tx.value ?? '0x0' };
  try {
    const estimated = BigInt(await rpcCall('eth_estimateGas', [txParams]));
    return {
      gas: headroomX10 == null ? estimated : gasWithHeadroom(estimated, headroomX10),
      source: 'estimated',
      estimateError: null,
      simulate: null,
    };
  } catch (estimateError) {
    const simulate = await simulateCall(rpcCall, txParams, blockTag);
    return { gas: BigInt(defaultGas), source: 'fallback', estimateError, simulate };
  }
}
