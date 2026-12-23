import { createPublicClient, http } from 'viem';
import { INTENT_TYPES, imputePayDomain, permitTypes, buildPermitDomain } from './schema.js';
import { intentMessage } from './intent.js';


export async function signIntent(account, cfg, intent) {
  return account.signTypedData({
    domain: imputePayDomain(cfg.chainId, cfg.imputepay),
    types: INTENT_TYPES,
    primaryType: 'Intent',
    message: intentMessage(intent),
  });
}


export async function signPermit(account, cfg) {
  const client = createPublicClient({ transport: http(cfg.rpcUrl) });
  const permitNonce = await client.readContract({
    address: cfg.token,
    abi: [{ name: 'nonces', type: 'function', stateMutability: 'view', inputs: [{ name: '', type: 'address' }], outputs: [{ type: 'uint256' }] }],
    functionName: 'nonces',
    args: [account.address],
  });
  const deadline = cfg.deadline;
  const permitSig = await account.signTypedData({
    domain: buildPermitDomain(cfg.tokenName, cfg.chainId, cfg.token),
    types: permitTypes,
    primaryType: 'Permit',
    message: { owner: account.address, spender: cfg.imputepay, value: cfg.value, nonce: permitNonce, deadline },
  });
  return { permitSig, deadline, nonce: permitNonce };
}
