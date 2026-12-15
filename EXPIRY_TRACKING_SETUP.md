# Expiry & Batch Tracking with Gemini AI - Setup Guide

## Overview
This implementation adds AI-powered expiry and batch tracking to your AKSHARA pharmaceutical inventory system using Google's Gemini API.

## Features Added

### 1. **Gemini AI Service** (`src/services/geminiService.js`)
- `analyzeExpiryRisk()` - Analyzes batches expiring soon and provides recommendations
- `validateBatchEntry()` - Validates batch entries for compliance and quality issues
- `getReorderRecommendations()` - Suggests reorder quantities based on turnover
- Helper functions for expiry status color coding and labeling

### 2. **Enhanced ItemModal** (`src/components/ItemModal.jsx`)
- Real-time batch validation as you enter data
- Expiry status badge with days remaining
- AI-powered warnings and recommendations
- Prevents saving batches with critical issues

### 3. **ExpiryTracker Component** (`src/components/ExpiryTracker.jsx`)
- Comprehensive batch management dashboard
- Categorizes batches by expiry status (Critical/Warning/Caution/Safe)
- Run AI analysis on batches
- Filter batches by status
- Shows total inventory value at risk

### 4. **Enhanced Dashboard** (`src/pages/Dashboard.jsx`)
- AI Expiry Intelligence panel
- Critical expiry alerts (<30 days)
- Warning alerts (30-60 days)
- Automatic analysis on page load
- Color-coded low stock items based on expiry

## Setup Instructions

### Step 1: Get Your Gemini API Key
1. Go to [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Sign in with your Google account
3. Create a new API key
4. Copy the API key

### Step 2: Configure API Key in Frontend
Add to your `.env.local` file in the project root:
```
REACT_APP_GEMINI_API_KEY=your_api_key_here
```

Or pass it programmatically in your main app initialization:
```javascript
import { setGeminiApiKey } from './services/geminiService';

// In your App component or initialization code
setGeminiApiKey(process.env.REACT_APP_GEMINI_API_KEY);
```

### Step 3: Add ExpiryTracker to Your Routes (Optional)
If you want a dedicated Expiry Tracking page, add to your routing:
```javascript
import ExpiryTracker from '../components/ExpiryTracker';

// In your App.jsx routes
<Route path="/expiry-tracker" element={<ExpiryTracker />} />
```

### Step 4: Update Your API Endpoints
Ensure your backend provides batch data with these fields:
```javascript
{
  id: string,
  product_name: string,
  batch_no: string,
  expiry_date: "YYYY-MM-DD",
  qty: number,
  unit_price: number
}
```

Create an endpoint: `GET /api/get_batches.php` that returns array of batches with above structure.

## How It Works

### Real-Time Batch Validation (ItemModal)
1. User enters batch number and expiry date
2. Gemini AI validates in real-time:
   - Checks if expiry date is valid (future date)
   - Validates batch number format
   - Checks for unusual pricing
   - Warns if batch expires soon
3. Shows warnings/critical issues
4. Prevents saving if critical issues exist

### Expiry Analysis (Dashboard & ExpiryTracker)
1. System fetches all batches from API
2. Sends to Gemini for analysis
3. Gemini returns:
   - High-risk batches (expiring <30 days)
   - Medium-risk batches (30-60 days)
   - Estimated waste/loss
   - Actionable recommendations (discounts, bundling, etc.)
4. Results displayed in color-coded cards

### Reorder Recommendations (Future Enhancement)
Analyze purchase history + current stock to recommend:
- Which products to reorder
- Optimal quantities
- Batch consolidation opportunities
- Seasonal trends

## Cost Optimization Tips

### Option 1: Real-Time Only (Recommended for Low Volume)
```javascript
// Use Gemini only when explicitly needed
await analyzeExpiryRisk(batches);  // On demand
```

### Option 2: Batch Processing (Recommended for Production)
- Run AI analysis nightly (off-peak hours)
- Cache results in database
- Update UI from cache

```javascript
// Backend cron job example (Node.js/PHP)
schedule.scheduleJob('0 2 * * *', async () => {
  const batches = await db.getAllBatches();
  const analysis = await geminiService.analyzeExpiryRisk(batches);
  await db.saveBatchAnalysis(analysis);
});
```

### Option 3: Hybrid (Best Balance)
- Real-time validation for new entries (fast)
- Nightly comprehensive analysis for insights
- On-demand analysis for critical decisions

## API Limits & Quotas
- **Free Tier**: 60 requests/minute
- **Rate Limiting**: Built-in with exponential backoff
- **Cost**: $0.075 per million input tokens, $0.3 per million output tokens

## Troubleshooting

### "Gemini API key not configured"
- Check `.env.local` has `REACT_APP_GEMINI_API_KEY`
- Restart dev server after changing env vars
- Verify API key is valid in Google AI Studio

### Validation not showing
- Check browser console for errors
- Ensure batch and expiry fields have values
- API key must be configured

### Slow responses
- Gemini typically responds in 2-5 seconds
- Large batch lists may take longer
- Use batch processing for bulk analysis

## Next Steps

### Enhance with Additional AI Features:

1. **Supplier Intelligence** - Recommend best suppliers by price/quality
2. **Sales Forecasting** - Predict demand to optimize stock levels
3. **Margin Analysis** - AI-powered profit optimization
4. **Smart Reordering** - Automatic PO generation
5. **Bill OCR** - Extract data from supplier invoices

## Files Modified/Created

- ✅ `src/services/geminiService.js` - New Gemini AI service
- ✅ `src/components/ExpiryTracker.jsx` - New expiry dashboard
- ✅ `src/components/ItemModal.jsx` - Enhanced with AI validation
- ✅ `src/pages/Dashboard.jsx` - Enhanced with expiry alerts

## Testing

### Test Batch Validation:
1. Go to Purchase page
2. Add a new item
3. Enter batch number: "BAT001923"
4. Enter expiry date: 2025-02-15
5. See AI validation warnings

### Test Expiry Analysis:
1. Go to Dashboard
2. See "🤖 AI Expiry Intelligence" panel
3. Click "Run AI Analysis" button
4. See recommendations

## Security Notes

- **Do NOT commit API key** - Use environment variables
- **Validate on backend** - Frontend AI is for UX only
- **Anonymize data** - Remove PII before sending to Gemini
- **Use HTTPS** - All API calls should be encrypted

---

**Questions?** Check the Gemini API documentation: https://ai.google.dev/docs
