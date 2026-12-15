# Quick Start: Expiry & Batch Tracking

## 🚀 5-Minute Setup

### 1. Get Gemini API Key
Visit: https://aistudio.google.com/app/apikey and copy your key

### 2. Add to Your Project
Create `.env.local` file in project root:
```
REACT_APP_GEMINI_API_KEY=your_key_here
```

### 3. Restart Dev Server
```bash
npm run dev
```

## ✨ What's Now Available

### In Purchase Page (Add Items)
- ✅ Real-time batch validation
- ✅ Expiry status indicator
- ✅ AI warnings for suspicious entries
- ✅ Days-to-expiry calculator

### In Dashboard
- ✅ Critical expiry alerts (<30 days)
- ✅ Warning alerts (30-60 days)  
- ✅ AI-powered recommendations
- ✅ Automatic analysis on load

### New ExpiryTracker Component
- ✅ Dedicated batch management
- ✅ Filter by expiry status
- ✅ Color-coded risk levels
- ✅ Run on-demand AI analysis

## 📊 Usage Examples

### Example 1: Add a Purchase Item
```javascript
// In Purchase page, click "+ Add Item"
// Enter batch data - Gemini will validate:

Batch: "BAT001923"
Expiry: "2025-02-15"  // <= 30 days
↓
Shows: "🔴 CRITICAL - This batch expires soon - prioritize sales"
Allows: Warnings but prevents save if critical issues
```

### Example 2: Dashboard Alerts
```javascript
// Dashboard auto-analyzes on load
// Shows:
- 🔴 Critical: 3 batches expiring <30 days (₹12,500 at risk)
- 🟡 Warning: 5 batches expiring in 30-60 days (₹25,000 at risk)
- 🤖 AI Recommendations: "Bundle expiring items", "Increase sales velocity"
```

### Example 3: Use ExpiryTracker (Optional)
```javascript
// Import and add to routes:
import ExpiryTracker from '../components/ExpiryTracker';

<Route path="/expiry-tracker" element={<ExpiryTracker />} />

// Then visit /expiry-tracker for detailed batch management
```

## 🔌 API Requirements

Your backend should provide:
```
GET /api/get_batches.php

Returns:
[
  {
    id: "1",
    product_name: "Paracetamol 500mg",
    batch_no: "BAT001923",
    expiry_date: "2025-02-15",
    qty: 450,
    unit_price: 2.5
  },
  ...
]
```

If endpoint doesn't exist, component uses mock data for testing.

## 💾 What Gemini Analyzes

For each batch entry, Gemini checks:
- ✅ Valid expiry date (future)
- ✅ Realistic batch number format
- ✅ Price anomalies
- ✅ Storage duration warnings
- ✅ Compliance flags

For batch collections:
- ✅ Expiry risks by timeframe
- ✅ Estimated waste/loss
- ✅ Sales velocity recommendations
- ✅ Storage & handling tips

## ⚙️ Configuration Options

### Option A: Real-Time (Default)
Analysis happens instantly as user enters data. Good for smaller datasets.

### Option B: On-Demand
```javascript
// In ExpiryTracker or Dashboard
const handleAnalyze = async () => {
  const result = await analyzeExpiryRisk(batches);
  // Process result...
};
```

### Option C: Scheduled (Backend)
For production, run analysis nightly:
```php
// PHP backend (cron job)
$batches = $db->getAllBatches();
$analysis = callGeminiAPI($batches); // Backend call
$db->saveAnalysis($analysis);
```

## 🎯 Priority Implementation Path

1. **First**: Get API key + add .env.local ✅
2. **Then**: Use ItemModal validation (automatic)
3. **Next**: Monitor Dashboard AI insights
4. **Later**: Add ExpiryTracker page
5. **Advanced**: Backend scheduling & caching

## 🐛 Quick Troubleshooting

| Issue | Solution |
|-------|----------|
| "API key not configured" | Add to .env.local, restart server |
| Validation not showing | Check console for JS errors |
| Slow responses | Gemini takes 2-5s, that's normal |
| Invalid API key error | Verify key in AI Studio |
| No mock data | Backend endpoint missing - component will use fallback |

## 📈 Next AI Features to Add

1. **Supplier Intelligence** - Best supplier recommendations
2. **Smart Reorder** - Automatic purchase order generation  
3. **Demand Forecasting** - Predict sales by product
4. **Invoice OCR** - Extract supplier bill data
5. **Margin Optimization** - AI-recommended pricing

## 🔐 Security Checklist

- [ ] API key in .env.local (not git)
- [ ] .gitignore includes .env.local
- [ ] Validate results on backend too
- [ ] Don't send customer PII to Gemini
- [ ] Use HTTPS only

---

**You're all set!** Start using the expiry tracking system:
1. Add items to purchase orders
2. Check Dashboard for AI insights
3. Use ExpiryTracker for batch management

Need help? Check `EXPIRY_TRACKING_SETUP.md` for detailed documentation.
