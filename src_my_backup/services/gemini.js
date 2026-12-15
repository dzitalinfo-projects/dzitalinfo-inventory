import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.REACT_APP_GEMINI_API_KEY);

export async function analyzeExpiryRisk(batches) {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-pro" });

    const prompt = `
      Analyze medicine batch expiry risk.
      Return JSON only.

      Batches: ${JSON.stringify(batches)}
    `;

    const result = await model.generateContent(prompt);
    const raw = result.response.text();

    return JSON.parse(raw);
  } catch (error) {
    console.error("AI Analysis Error:", error);
    return null;
  }
}
