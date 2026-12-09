import type { Company } from "./types.ts";

export const SESSIONS = 252;
export const LOOKBACK = 20;
export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
export const mean = (values: number[]) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;

export function deviation(values: number[]) {
  if (values.length < 2) return 0;
  const average = mean(values);
  return Math.sqrt(values.reduce((sum, value) => sum + (value - average) ** 2, 0) / (values.length - 1));
}

export function dailyReturns(closes: number[], end = closes.length - 1, window = LOOKBACK) {
  const returns: number[] = [];
  for (let day = Math.max(1, end - window + 1); day <= end; day++) {
    returns.push(closes[day] / closes[day - 1] - 1);
  }
  return returns;
}

export function priceSignals(closes: number[], benchmark: number[], end = closes.length - 1) {
  const start = end - LOOKBACK;
  const return20d = closes[end] / closes[start] - 1;
  const momentum = return20d - (benchmark[end] / benchmark[start] - 1);
  const volatility = deviation(dailyReturns(closes, end)) * Math.sqrt(SESSIONS);
  return { return20d, momentum, volatility };
}

export function quantSignals(company: Company, benchmark: number[]) {
  const prices = priceSignals(company.closes, benchmark);
  const last = company.results.at(-1);
  const surprise = last && last.expected !== 0 ? last.actual / Math.abs(last.expected) - Math.sign(last.expected) : null;
  const momentumScore = Math.tanh(prices.momentum / 0.075);
  const surpriseScore = Math.tanh((surprise ?? 0) / 0.25);
  const reliability = 1 / (1 + prices.volatility);
  return { ...prices, surprise, score: (0.65 * momentumScore + 0.35 * surpriseScore) * reliability };
}
