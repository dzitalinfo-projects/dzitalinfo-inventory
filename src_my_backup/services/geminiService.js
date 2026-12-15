/**
 * Gemini AI Service for Expiry & Batch Tracking
 * Provides AI-powered analysis for pharmaceutical inventory management
 */

const GEMINI_API_KEY = process.env.REACT_APP_GEMINI_API_KEY || "";
const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent";

/**
 * Analyze batch data for expiry risks and waste prediction
 * @param {Array} batches - Array of batch items with expiry dates
 * @returns {Promise} AI analysis with recommendations
 */
export const analyzeExpiryRisk = async (batches) => {
  if (!GEMINI_API_KEY) {
    console.warn("Gemini API key not configured");
    return null;
  }

  try {
    const batchData = batches
      .map(
        (b) =>
          `Product: ${b.product_name}, Batch: ${b.batch_no}, Expiry: ${b.expiry_date}, Quantity: ${b.qty}, Days Till Expiry: ${calculateDaysTillExpiry(b.expiry_date)}`
      )
      .join("\n");

    const prompt = `Analyze the following pharmaceutical batches for expiry risks and provide recommendations:

${batchData}

Today's date: ${new Date().toISOString().split("T")[0]}

Please provide:
1. List of batches expiring within 30 days (HIGH RISK)
2. Batches expiring within 60 days (MEDIUM RISK)
3. Estimated waste/loss if not sold before expiry
4. Recommended actions to prevent loss (e.g., increase sales velocity, bundling, discount strategies)
5. Storage/handling recommendations for near-expiry items

Format response as JSON with keys: high_risk, medium_risk, estimated_waste, actions, storage_tips`;

    const response = await fetch(GEMINI_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: prompt,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 1024,
        },
      }),
      params: {
        key: GEMINI_API_KEY,
      },
    });

    if (!response.ok) {
      throw new Error(`Gemini API Error: ${response.statusText}`);
    }

    const data = await response.json();
    const content = data.contents[0]?.parts[0]?.text || "";

    // Parse JSON from response
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }

    return {
      raw_analysis: content,
      high_risk: [],
      medium_risk: [],
      actions: [],
    };
  } catch (error) {
    console.error("Gemini Expiry Analysis Error:", error);
    return null;
  }
};

/**
 * Validate batch entry for quality and compliance issues
 * @param {Object} batch - Batch object to validate
 * @returns {Promise} Validation results and warnings
 */
export const validateBatchEntry = async (batch) => {
  if (!GEMINI_API_KEY) {
    return getDefaultValidation(batch);
  }

  try {
    const today = new Date();
    const expiryDate = new Date(batch.expiry);
    const daysToExpiry = Math.floor((expiryDate - today) / (1000 * 60 * 60 * 24));

    const prompt = `As a pharmaceutical supply chain expert, validate this batch entry for compliance and quality:

Product: ${batch.product_id}
Batch Number: ${batch.batch}
Expiry Date: ${batch.expiry}
Days to Expiry: ${daysToExpiry}
Quantity Ordered: ${batch.qty}
Unit Price: ${batch.unit_price}
Tax Rate: ${batch.tax}%

Check for:
1. Expiry date validity (should be future date, reasonable shelf life)
2. Batch number format (typical pharmaceutical format: XXXX0000)
3. Price anomalies (unusually high/low compared to typical pharma pricing)
4. Storage duration warning (if expiring too soon after purchase)
5. Compliance warnings for near-expiry quantities

Respond with JSON: { is_valid: boolean, warnings: [], critical_issues: [], recommendations: [] }`;

    const response = await fetch(GEMINI_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: prompt,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.5,
          maxOutputTokens: 500,
        },
      }),
      params: {
        key: GEMINI_API_KEY,
      },
    });

    if (!response.ok) {
      return getDefaultValidation(batch);
    }

    const data = await response.json();
    const content = data.contents[0]?.parts[0]?.text || "";

    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }

    return getDefaultValidation(batch);
  } catch (error) {
    console.error("Batch Validation Error:", error);
    return getDefaultValidation(batch);
  }
};

/**
 * Get reorder recommendations based on batch turnover analysis
 * @param {Array} purchaseHistory - Historical purchase data
 * @param {Array} currentStock - Current inventory by batch
 * @returns {Promise} Reorder recommendations
 */
export const getReorderRecommendations = async (purchaseHistory, currentStock) => {
  if (!GEMINI_API_KEY) {
    return null;
  }

  try {
    const stockSummary = currentStock
      .map(
        (item) =>
          `Product: ${item.product_name}, Batch: ${item.batch_no}, Qty: ${item.qty}, Expiry: ${item.expiry_date}, Days Left: ${calculateDaysTillExpiry(item.expiry_date)}`
      )
      .join("\n");

    const purchaseSummary = purchaseHistory
      .slice(0, 20)
      .map((p) => `Date: ${p.date}, Product: ${p.product_name}, Qty: ${p.qty}, Days to Expiry: ${p.days_to_sale}`)
      .join("\n");

    const prompt = `As a pharmaceutical inventory manager, analyze stock and purchase velocity to provide reorder recommendations:

CURRENT STOCK:
${stockSummary}

RECENT PURCHASE HISTORY (last 20 transactions):
${purchaseSummary}

Provide:
1. Products with slow-moving inventory (high expiry risk)
2. Products with fast turnover (need frequent reordering)
3. Optimal reorder quantities to minimize waste
4. Batch consolidation recommendations
5. Seasonal trend analysis

Response format JSON: { slow_movers: [], fast_movers: [], reorder_qty: {}, consolidation: [], seasonal_trends: [] }`;

    const response = await fetch(GEMINI_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: prompt,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 1024,
        },
      }),
      params: {
        key: GEMINI_API_KEY,
      },
    });

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    const content = data.contents[0]?.parts[0]?.text || "";

    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }

    return null;
  } catch (error) {
    console.error("Reorder Recommendation Error:", error);
    return null;
  }
};

/**
 * Helper: Calculate days until expiry
 */
export const calculateDaysTillExpiry = (expiryDate) => {
  const today = new Date();
  const expiry = new Date(expiryDate);
  const diffTime = expiry - today;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
};

/**
 * Helper: Get expiry status color coding
 */
export const getExpiryStatusColor = (daysToExpiry) => {
  if (daysToExpiry <= 30) return "bg-red-900 text-red-100"; // Critical
  if (daysToExpiry <= 60) return "bg-yellow-900 text-yellow-100"; // Warning
  if (daysToExpiry <= 90) return "bg-orange-900 text-orange-100"; // Caution
  return "bg-green-900 text-green-100"; // Safe
};

/**
 * Helper: Get expiry status label
 */
export const getExpiryStatusLabel = (daysToExpiry) => {
  if (daysToExpiry <= 0) return "EXPIRED";
  if (daysToExpiry <= 30) return "CRITICAL";
  if (daysToExpiry <= 60) return "WARNING";
  if (daysToExpiry <= 90) return "CAUTION";
  return "SAFE";
};

/**
 * Default validation response (when API key not configured)
 */
const getDefaultValidation = (batch) => {
  const today = new Date();
  const expiryDate = new Date(batch.expiry);
  const daysToExpiry = Math.floor((expiryDate - today) / (1000 * 60 * 60 * 24));

  const warnings = [];
  const criticalIssues = [];

  if (daysToExpiry < 0) {
    criticalIssues.push("Batch is already expired");
  } else if (daysToExpiry < 30) {
    warnings.push("Batch expires within 30 days - monitor closely");
  }

  if (!batch.batch || batch.batch.length < 3) {
    warnings.push("Batch number may be incomplete");
  }

  return {
    is_valid: criticalIssues.length === 0,
    warnings,
    critical_issues: criticalIssues,
    recommendations: [
      daysToExpiry > 90 ? "Standard storage" : "Move to priority sales queue",
    ],
  };
};

/**
 * Initialize Gemini API key from environment
 */
export const setGeminiApiKey = (apiKey) => {
  process.env.REACT_APP_GEMINI_API_KEY = apiKey;
};

/**
 * Check if Gemini is configured
 */
export const isGeminiConfigured = () => {
  return !!GEMINI_API_KEY;
};
