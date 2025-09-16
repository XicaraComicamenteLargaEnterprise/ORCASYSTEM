const { GoogleGenAI } = require('@google/genai');
const dotenv = require('dotenv');
const { buildGetCompleteAnalysisExplanation } = require('../utils/promptAux');
const { getCompleteAnalysis, TransactionMetrics } = require('../utils/transactionsMetrics');
dotenv.config();

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
if (!GEMINI_API_KEY) {
  console.warn('[geminiService] GEMINI_API_KEY is not set');
}
const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

async function getCreditFromGemini({ accountId, transactions, metrics, blend }) {
  const analysis =
    metrics && metrics.byMonth && metrics.overall
      ? { ...metrics, ...new TransactionMetrics(transactions || []).getCompleteAnalysis() }
      : getCompleteAnalysis(transactions || []);

  const prompt = buildGetCompleteAnalysisExplanation({
    accountId,
    analysis,
    blend,
    options: { maxMonths: 6 },
  });

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-pro',
    contents: [{ role: 'user', parts: [{ text: prompt }]}],
  });

  const text =
    response?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') ||
    response?.text ||
    null;

  return text;
}

module.exports = { getCreditFromGemini };
