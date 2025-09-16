// Build a human-readable prompt explaining all fields from getCompleteAnalysis()
// analysis: result of getCompleteAnalysis(transactions)
// blend: optional user positions from Blend (getUserBlendPositions)
// options: { maxMonths?: number } to cap monthly lines in the summary

function buildGetCompleteAnalysisExplanation({ accountId, analysis, blend, options = {} }) {
  const maxMonths = Number(options.maxMonths ?? 6);

  const byMonth = analysis?.byMonth || {};
  const overall = analysis?.overall || {};
  const monthlyMetrics = analysis?.monthlyMetrics || {};
  const std = analysis?.standardDeviations || {};
  const creditScore = analysis?.creditScore;
  const suggestedCreditLimit = analysis?.suggestedCreditLimit;

  const monthKeys = Object.keys(byMonth).filter(Boolean).sort();
  const lastMonths = monthKeys.slice(-maxMonths);

  const monthLines = lastMonths.map((k) => {
    const m = byMonth[k] || {};
    return `- ${k}: ingestion=${fmt(m.total_ingestion)} | output=${fmt(m.total_output)} | net=${fmt(m.net)} | txs(in/out)=${(m.counts?.ingestion ?? 0)}/${(m.counts?.output ?? 0)}`;
  });

  const mmKeys = Object.keys(monthlyMetrics).filter(Boolean).sort();
  const mmLast = mmKeys.slice(-maxMonths);
  const mmLines = mmLast.map((k) => {
    const m = monthlyMetrics[k] || {};
    return `- ${k}: input=${fmt(m.input)} | output=${fmt(m.output)}`;
  });

  const blendSection = buildBlendSection(blend);

  return [
    `Task: Determine a reasonable credit availability for the Stellar account below.`,
    ``,
    `Account: ${accountId || 'unknown'}`,
    ``,
    `What the analysis fields mean (from getCompleteAnalysis):`,
    `- byMonth: Map YYYY-MM -> {`,
    `    total_ingestion: total incoming amounts for the month (sum of positive amounts),`,
    `    total_output: total outgoing amounts for the month (sum of absolute values of negative amounts),`,
    `    net: total_ingestion - total_output,`,
    `    counts: { ingestion, output } number of incoming vs outgoing transactions,`,
    `    byAsset: { [asset_code]: { ingestion, output, net } } per-asset breakdown`,
    `  }`,
    `- overall: {`,
    `    total_ingestion, total_output, net,`,
    `    first_tx: ISO timestamp of first tx,`,
    `    last_tx: ISO timestamp of last tx,`,
    `    months_active: number of distinct months with transactions`,
    `  }`,
    `- monthlyMetrics: Simple monthly rollup { YYYY-MM: { input, output } } used by advanced analytics`,
    `- standardDeviations: {`,
    `    inputStdDev: standard deviation of monthly inputs,`,
    `    outputStdDev: standard deviation of monthly outputs`,
    `  }`,
    `- creditScore: heuristic score based on income level, stability, expense ratio and tx frequency`,
    `- suggestedCreditLimit: a heuristic suggestion derived from average income, risk and score`,
    ``,
    `Summary (recent months):`,
    ...(monthLines.length ? monthLines : ['- (no monthly data)']),
    ``,
    `Simple monthlyMetrics (recent months):`,
    ...(mmLines.length ? mmLines : ['- (no monthlyMetrics data)']),
    ``,
    `Overall totals:`,
    `- total_ingestion=${fmt(overall.total_ingestion)} | total_output=${fmt(overall.total_output)} | net=${fmt(overall.net)}`,
    `- first_tx=${overall.first_tx || 'n/a'} | last_tx=${overall.last_tx || 'n/a'} | months_active=${overall.months_active ?? 'n/a'}`,
    ``,
    `Variability (standard deviations):`,
    `- inputStdDev=${fmt(std.inputStdDev)} | outputStdDev=${fmt(std.outputStdDev)}`,
    ``,
    `Advanced heuristics:`,
    `- creditScore=${fmt(creditScore)} | suggestedCreditLimit=${fmt(suggestedCreditLimit)}`,
    ``,
    blendSection ? blendSection : '',
    `Instructions:`,
    `- Consider both magnitude and stability of income vs expenses.`,
    `- Weigh higher stable net-positive flows more favorably.`,
    `- Use Blend positions as collateral/health signal (if present).`,
    `- Return a single JSON object with fields:`,
    `  { "credit_limit": number, "confidence": number, "rationale": string }`,
  ].filter(Boolean).join('\n');
}

function buildBlendSection(blend) {
  if (!blend) return '';
  const t = blend.totals || {};
  const reserves = Array.isArray(blend.byReserve) ? blend.byReserve : [];
  const lines = [
    `Blend positions (if available):`,
    `- supply=${fmt(t.supply)} | borrow=${fmt(t.borrow)} | collateral=${fmt(t.collateral)} | effLiabilities=${fmt(t.effectiveLiabilities)}`,
    `- borrowLimit=${fmt(t.borrowLimit)} | borrowCap=${fmt(t.borrowCap)} | APY(net/supply/borrow)=${fmt(t.netApy)}/${fmt(t.supplyApy)}/${fmt(t.borrowApy)}`,
  ];
  if (reserves.length) {
    lines.push(`- per-reserve (assetId -> supply/collateral/borrow):`);
    for (const r of reserves.slice(0, 6)) {
      lines.push(`  • ${r.assetId}: s=${fmt(r.supply)} c=${fmt(r.collateral)} b=${fmt(r.borrow)}`);
    }
    if (reserves.length > 6) lines.push(`  • ...and ${reserves.length - 6} more`);
  }
  if (blend.backstop) {
    const b = blend.backstop;
    lines.push(`- backstop: tokens=${fmt(b.tokens)} blnd=${fmt(b.blnd)} usdc=${fmt(b.usdc)} spot=${fmt(b.totalSpotValue)} q4w=${fmt(b.totalQ4W)}`);
  }
  return lines.join('\n');
}

function fmt(n) {
  if (n == null || Number.isNaN(Number(n))) return '0';
  const num = Number(n);
  if (!isFinite(num)) return '0';
  if (Math.abs(num) >= 1) return num.toFixed(2);
  return num.toFixed(6);
}

module.exports = {
  buildGetCompleteAnalysisExplanation,
};