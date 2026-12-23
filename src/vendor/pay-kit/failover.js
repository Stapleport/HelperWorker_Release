import { parseAbi, encodeFunctionData } from 'viem';
import { submitToHelper } from './helper.js';

const EXECUTE_ABI = parseAbi([
  'struct Intent { address payee; uint256 payeeAmount; address token; uint256 maxHelperReward; uint256 chainId; uint256 nonce; uint256 deadline; }',
  'struct ExecuteParams { Intent intent; bytes intentSig; bytes permitSig; uint256 minNativeOut; }',
  'function execute(ExecuteParams p) payable',
]);

export function encodeExecuteData(intent, { intentSig, permitSig, minNativeOut = 0n }) {
  return encodeFunctionData({
    abi: EXECUTE_ABI,
    functionName: 'execute',
    args: [{ intent, intentSig, permitSig, minNativeOut }],
  });
}

export async function submitWithFailover(baseUrls, payload, { token, batch = false, fetchImpl = fetch, self = null } = {}) {
  const attempts = [];
  for (const base of baseUrls) {
    try {
      const ack = await submitToHelper(base, payload, { token, batch, fetchImpl });
      if (ack.status === 'rejected') {
        attempts.push({ helper: base, ok: false, error: ack.reason ?? 'rejected' });
        continue;
      }
      return { ok: true, via: base, ack, attempts, self: null };
    } catch (e) {
      attempts.push({ helper: base, ok: false, error: String(e?.message ?? e).slice(0, 200) });
    }
  }
  return {
    ok: false,
    attempts,
    self: self
      ? { executeData: encodeExecuteData(self.intent, { intentSig: self.intentSig, permitSig: self.permitSig, minNativeOut: self.minNativeOut }) }
      : null,
  };
}
