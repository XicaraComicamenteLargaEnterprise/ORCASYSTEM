// Compute monthly and overall ingestion/output/net metrics from processed transactions
// Input: Array of { timestamp: ISO string, amount: number (positive=in, negative=out), asset_code?: string, type?: string }
// Output: { byMonth: { [YYYY-MM]: { total_ingestion, total_output, net, counts, byAsset } }, overall: { total_ingestion, total_output, net, first_tx, last_tx, months_active } }

/**
 * Build a YYYY-MM key in UTC from an ISO timestamp.
 * @param {string} isoTs
 * @returns {string}
 */
function monthKey(isoTs) {
  if (!isoTs) return 'unknown';
  const d = new Date(isoTs);
  if (isNaN(d.getTime())) return 'unknown';
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

/**
 * Ensures the month bucket has initialized fields and a per-asset bucket.
 * @param {object} bucket
 * @param {string} assetCode
 */
function ensureMonth(bucket, assetCode) {
  if (bucket.total_ingestion == null) bucket.total_ingestion = 0;
  if (bucket.total_output == null) bucket.total_output = 0;
  if (bucket.net == null) bucket.net = 0;
  if (!bucket.counts) bucket.counts = { ingestion: 0, output: 0 };
  if (!bucket.byAsset) bucket.byAsset = {};
  if (assetCode && !bucket.byAsset[assetCode]) {
    bucket.byAsset[assetCode] = { ingestion: 0, output: 0, net: 0 };
  }
}

/**
 * Aggregate metrics from processed transactions.
 * @param {Array<{timestamp:string, amount:number, asset_code?:string}>} transactions
 */
function computeMetrics(transactions = []) {
  const byMonth = {};
  const overall = {
    total_ingestion: 0,
    total_output: 0,
    net: 0,
    first_tx: null,
    last_tx: null,
    months_active: 0,
  };

  const sorted = [...transactions].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );
  if (sorted.length) {
    overall.first_tx = sorted[0].timestamp;
    overall.last_tx = sorted[sorted.length - 1].timestamp;
  }

  for (const tx of sorted) {
    const amt = Number(tx.amount);
    if (!isFinite(amt) || amt === 0) continue;

    const asset = tx.asset_code || 'XLM';
    const key = monthKey(tx.timestamp);
    if (!byMonth[key]) byMonth[key] = {};
    const bucket = byMonth[key];
    ensureMonth(bucket, asset);

    if (amt > 0) {
      bucket.total_ingestion += amt;
      bucket.counts.ingestion += 1;
      bucket.byAsset[asset].ingestion += amt;
    } else {
      const out = Math.abs(amt);
      bucket.total_output += out;
      bucket.counts.output += 1;
      bucket.byAsset[asset].output += out;
    }
    bucket.byAsset[asset].net =
      bucket.byAsset[asset].ingestion - bucket.byAsset[asset].output;
    bucket.net = bucket.total_ingestion - bucket.total_output;

    if (amt > 0) overall.total_ingestion += amt;
    else overall.total_output += Math.abs(amt);
  }

  overall.net = overall.total_ingestion - overall.total_output;
  overall.months_active = Object.keys(byMonth).filter((k) => k !== 'unknown').length;

  return { byMonth, overall };
}

// Optional advanced analytics class
class TransactionMetrics {
  constructor(transactions) {
    this.transactions = Array.isArray(transactions) ? transactions : [];
  }

  getMonthlyMetrics() {
    const monthlyData = {};
    this.transactions.forEach((tx) => {
      const d = new Date(tx.timestamp);
      if (isNaN(d.getTime())) return;
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      if (!monthlyData[key]) monthlyData[key] = { input: 0, output: 0 };
      const amt = Number(tx.amount) || 0;
      if (amt > 0) monthlyData[key].input += amt;
      else monthlyData[key].output += Math.abs(amt);
    });
    return monthlyData;
  }

  calculateStandardDeviation(values) {
    const arr = (values || []).map(Number).filter((v) => isFinite(v));
    if (!arr.length) return 0;
    const mean = arr.reduce((s, v) => s + v, 0) / arr.length;
    const variance = arr.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / arr.length;
    return Math.sqrt(variance);
  }

  getStandardDeviations() {
    const mm = this.getMonthlyMetrics();
    const inputs = Object.values(mm).map((m) => m.input);
    const outputs = Object.values(mm).map((m) => m.output);
    return {
      inputStdDev: this.calculateStandardDeviation(inputs),
      outputStdDev: this.calculateStandardDeviation(outputs),
    };
  }

  calculateCreditScore() {
    const mm = this.getMonthlyMetrics();
    const months = Object.values(mm);
    if (!months.length) return 0;
    const avgIncome = months.reduce((s, m) => s + m.input, 0) / months.length;
    const avgExpenses = months.reduce((s, m) => s + m.output, 0) / months.length;
    const { inputStdDev } = this.getStandardDeviations();
    const incomeStability = 1 / (inputStdDev + 1);
    const expenseRatio = avgIncome > 0 ? avgExpenses / avgIncome : 1;
    const txFrequency = this.transactions.length / months.length;
    const baseScore = Math.min(avgIncome * 0.3, 10000);
    const stabilityBonus = incomeStability * 2000;
    const expensePenalty = expenseRatio * 3000;
    const frequencyBonus = Math.min(txFrequency * 100, 1000);
    return Math.max(0, baseScore + stabilityBonus - expensePenalty + frequencyBonus);
  }

  suggestCreditLimit() {
    const mm = this.getMonthlyMetrics();
    const months = Object.values(mm);
    if (!months.length) return 0;
    const avgIncome = months.reduce((s, m) => s + m.input, 0) / months.length;
    const creditScore = this.calculateCreditScore();
    const avgExpenses = months.reduce((s, m) => s + m.output, 0) / months.length;
    const riskFactor = avgIncome > 0 ? Math.max(0.5, 1 - avgExpenses / avgIncome) : 0.5;
    const multiplier = Math.min(4, Math.max(1, creditScore / 5000));
    return avgIncome * multiplier * riskFactor;
  }

  getCompleteAnalysis() {
    return {
      monthlyMetrics: this.getMonthlyMetrics(),
      standardDeviations: this.getStandardDeviations(),
      creditScore: this.calculateCreditScore(),
      suggestedCreditLimit: this.suggestCreditLimit(),
    };
  }
}

/**
 * Convenience: compute monthly metrics only.
 * @param {Array} transactions
 */
function getMonthlyMetrics(transactions = []) {
  return new TransactionMetrics(transactions).getMonthlyMetrics();
}

/**
 * Convenience: advanced complete analysis + base metrics.
 * @param {Array} transactions
 */
function getCompleteAnalysis(transactions = []) {
  const base = computeMetrics(transactions);
  const adv = new TransactionMetrics(transactions).getCompleteAnalysis();
  return {
    ...base,
    ...adv,
  };
}

// Remove the prompt builder and helpers from this file

// Keep only metrics logic and exports
module.exports = {
  // Core
  computeMetrics,
  monthKey,
  // Class
  TransactionMetrics,
  // Helpers
  getMonthlyMetrics,
  getCompleteAnalysis,
};