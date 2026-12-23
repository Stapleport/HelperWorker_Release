

export const INTENT_TYPES = {
  Intent: [
    { name: 'payee', type: 'address' },
    { name: 'payeeAmount', type: 'uint256' },
    { name: 'token', type: 'address' },
    { name: 'maxHelperReward', type: 'uint256' },
    { name: 'chainId', type: 'uint256' },
    { name: 'nonce', type: 'uint256' },
    { name: 'deadline', type: 'uint256' },
  ],
};

export const INTENT_TYPEHASH_STRING =
  'Intent(address payee,uint256 payeeAmount,address token,uint256 maxHelperReward,uint256 chainId,uint256 nonce,uint256 deadline)';

export const imputePayDomain = (chainId, verifyingContract) => ({
  name: 'ImputePay',
  version: '1',
  chainId,
  verifyingContract,
});

export const permitTypes = {
  Permit: [
    { name: 'owner', type: 'address' },
    { name: 'spender', type: 'address' },
    { name: 'value', type: 'uint256' },
    { name: 'nonce', type: 'uint256' },
    { name: 'deadline', type: 'uint256' },
  ],
};

export const buildPermitDomain = (tokenName, chainId, token) => ({
  name: tokenName,
  version: '1',
  chainId,
  verifyingContract: token,
});
