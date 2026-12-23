import { keccak256, toHex, encodeAbiParameters, isAddress } from 'viem';
import { INTENT_TYPEHASH_STRING } from './schema.js';



export function randomNonce() {
  const u32 = new Uint32Array(1);
  globalThis.crypto.getRandomValues(u32);
  return BigInt(u32[0]);
}

export function buildIntent(input, cfg, { now = Date.now(), ttlSeconds = 3600 } = {}) {
  return {
    payee: input.payee,
    payeeAmount: input.payeeAmount,
    token: input.token,
    maxHelperReward: input.maxHelperReward,
    chainId: cfg.chainId,
    nonce: input.nonce ?? randomNonce(),
    deadline: input.deadline ?? BigInt(Math.floor(now / 1000) + ttlSeconds),
  };
}

export async function resolveNonce({ nonce, isNonceUsed, maxAttempts = 3, random = randomNonce } = {}) {
  if (nonce != null) return nonce;
  if (typeof isNonceUsed !== 'function') return random();
  for (let i = 0; i < maxAttempts; i++) {
    const candidate = random();
    if (!(await isNonceUsed(candidate))) return candidate;
  }
  throw new Error(`nonce 预检 ${maxAttempts} 次均命中已用位；请重试或显式传入 nonce`);
}

export const intentMessage = (intent) => ({
  payee: intent.payee,
  payeeAmount: intent.payeeAmount,
  token: intent.token,
  maxHelperReward: intent.maxHelperReward,
  chainId: intent.chainId,
  nonce: intent.nonce,
  deadline: intent.deadline,
});

export const intentToArgs = (intent) => [
  intent.payee,
  intent.payeeAmount,
  intent.token,
  intent.maxHelperReward,
  intent.chainId,
  intent.nonce,
  intent.deadline,
];

export function intentHash(intent) {
  return keccak256(
    encodeAbiParameters(
      [
        { type: 'bytes32' }, { type: 'address' }, { type: 'uint256' }, { type: 'address' },
        { type: 'uint256' }, { type: 'uint256' }, { type: 'uint256' }, { type: 'uint256' },
      ],
      [keccak256(toHex(INTENT_TYPEHASH_STRING)), ...intentToArgs(intent)],
    ),
  );
}

export function serializeIntent(intent) {
  return {
    payee: intent.payee,
    payeeAmount: String(intent.payeeAmount),
    token: intent.token,
    maxHelperReward: String(intent.maxHelperReward),
    chainId: String(intent.chainId),
    nonce: String(intent.nonce),
    deadline: String(intent.deadline),
  };
}

export function normalizeIntent(raw, { chainId } = {}) {
  if (!raw || typeof raw !== 'object') return { error: 'intent 必须是对象' };
  const uint = (k) => {
    try {
      const v = BigInt(raw[k]);
      return v >= 0n ? v : null;
    } catch {
      return null;
    }
  };
  const fields = {
    payeeAmount: uint('payeeAmount'),
    maxHelperReward: uint('maxHelperReward'),
    chainId: uint('chainId'),
    nonce: uint('nonce'),
    deadline: uint('deadline'),
  };
  for (const [k, v] of Object.entries(fields)) {
    if (v === null) return { error: `intent.${k} 不是非负整数` };
  }
  if (!isAddress(raw.payee) || !isAddress(raw.token)) {
    return { error: 'intent.payee / intent.token 地址非法' };
  }
  if (fields.payeeAmount === 0n) return { error: 'payeeAmount 必须大于 0' };
  if (fields.maxHelperReward === 0n) return { error: 'maxHelperReward 禁止 0' };
  const intent = {
    payee: raw.payee,
    payeeAmount: fields.payeeAmount,
    token: raw.token,
    maxHelperReward: fields.maxHelperReward,
    chainId: fields.chainId,
    nonce: fields.nonce,
    deadline: fields.deadline,
  };
  if (chainId != null && intent.chainId !== BigInt(chainId)) {
    return { error: `chainId 错配：意图签的是 ${intent.chainId}，请求目标是 ${chainId}` };
  }
  return { intent };
}
