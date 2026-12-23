import {
  normalizeIntent,
  recoverPayer,
  intentHash,
  serializeIntent,
  imputePayDomain,
  INTENT_TYPES,
} from '../vendor/pay-kit/index.js';

export { normalizeIntent, recoverPayer, imputePayDomain, INTENT_TYPES };
export const intentHashOf = (_cfg, intent) => intentHash(intent);
export const stringifyIntent = serializeIntent;
