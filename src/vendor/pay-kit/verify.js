import { recoverTypedDataAddress } from 'viem';
import { INTENT_TYPES, imputePayDomain } from './schema.js';
import { intentMessage } from './intent.js';


export function recoverPayer(cfg, intent, intentSig) {
  return recoverTypedDataAddress({
    domain: imputePayDomain(cfg.chainId, cfg.imputepay),
    types: INTENT_TYPES,
    primaryType: 'Intent',
    message: intentMessage(intent),
    signature: intentSig,
  });
}
