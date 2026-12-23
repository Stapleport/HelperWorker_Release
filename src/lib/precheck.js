import { evaluateProfit as kitEvaluateProfit } from '../vendor/worker-kit/index.js';

export function evaluateProfit({ expectedNative, gasUnits, gasPrice, bufferX10 = 12n }) {
  return kitEvaluateProfit({ expectedNative, gasUnits, gasPriceWei: gasPrice, bufferX10 });
}

export { minOutFromQuote } from '../vendor/worker-kit/index.js';

export { gasWithHeadroom } from '../vendor/worker-kit/index.js';
