import { createPublicClient, http, parseAbiItem } from 'viem';


export const PAYMENT_EXECUTED = parseAbiItem(
  'event PaymentExecuted(bytes32 indexed intentHash, address indexed payer, address indexed payee, address token, uint256 payeeAmount, address helper, uint256 helperNativeOut, uint256 gasUsed)',
);


export async function submitToHelper(
  baseUrl,
  payload,
  { token, batch = false, fetchImpl = fetch } = {},
) {
  const res = await fetchImpl(`${baseUrl.replace(/\/$/, '')}/intents${batch ? '/batch' : ''}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
  });
  const body = await res.json();
  if (!res.ok && !body.status) throw new Error(`helper ${res.status}: ${JSON.stringify(body)}`);
  return body;
}


export async function waitForExecution(
  cfg,
  intentHashValue,
  { timeoutMs = 120_000, pollMs = 4_000, fromBlock = 0n } = {},
) {
  const client = createPublicClient({ transport: http(cfg.rpcUrl) });
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const logs = await client.getLogs({
      address: cfg.imputepay,
      event: PAYMENT_EXECUTED,
      args: { intentHash: intentHashValue },
      fromBlock,
    });
    if (logs.length) {
      const l = logs[logs.length - 1];
      const a = l.args;
      return {
        intentHash: a.intentHash,
        payer: a.payer,
        payee: a.payee,
        token: a.token,
        payeeAmount: a.payeeAmount,
        helper: a.helper,
        helperNativeOut: a.helperNativeOut,
        gasUsed: a.gasUsed,
        txHash: l.transactionHash,
        blockNumber: l.blockNumber,
      };
    }
    await new Promise((r) => setTimeout(r, pollMs));
  }
  return null;
}
