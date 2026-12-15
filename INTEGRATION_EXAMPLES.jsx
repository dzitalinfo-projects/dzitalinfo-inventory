// EXAMPLE: Complete Integration in App.jsx
// Copy these patterns to integrate Gemini features properly

import React, { useEffect } from 'react';
import { setGeminiApiKey, isGeminiConfigured } from './services/geminiService';
import Dashboard from './pages/Dashboard';
import Purchase from './pages/Purchase';
import ExpiryTracker from './components/ExpiryTracker';

export default function App() {
  // Initialize Gemini API key on app load
  useEffect(() => {
    const apiKey = process.env.REACT_APP_GEMINI_API_KEY;
    
    if (apiKey) {
      setGeminiApiKey(apiKey);
      console.log('✅ Gemini AI Initialized');
    } else {
      console.warn('⚠️ REACT_APP_GEMINI_API_KEY not configured - AI features disabled');
    }
  }, []);

  return (
    <div className="app">
      {/* All pages automatically get AI features if API key is configured */}
      
      {/* Dashboard - Shows AI expiry intelligence */}
      <Dashboard />
      
      {/* Purchase - Items get AI validation */}
      <Purchase />
      
      {/* Optional: New ExpiryTracker page */}
      <ExpiryTracker />
    </div>
  );
}

// ============================================
// EXAMPLE 1: Using in Your Purchase Component
// ============================================
// Already integrated in src/components/ItemModal.jsx
// Just add items and they'll validate automatically

import ItemModal from '../components/ItemModal';

function Purchase() {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <div>
      <button onClick={() => setModalOpen(true)}>Add Item</button>
      
      {/* ItemModal now has AI validation built-in */}
      <ItemModal 
        open={modalOpen} 
        onClose={() => setModalOpen(false)}
        onSave={(item) => {
          // Item has been AI-validated before this callback
          console.log('Item validated and saved:', item);
        }}
        products={products}
      />
    </div>
  );
}

// ============================================
// EXAMPLE 2: Manual Batch Analysis
// ============================================
import { analyzeExpiryRisk } from './services/geminiService';

async function analyzeBatches() {
  const batches = [
    {
      product_name: "Paracetamol 500mg",
      batch_no: "BAT001923",
      expiry_date: "2025-02-15",
      qty: 450,
      unit_price: 2.5
    },
    // ... more batches
  ];

  const analysis = await analyzeExpiryRisk(batches);
  
  // analysis contains:
  // {
  //   high_risk: [...],
  //   medium_risk: [...],
  //   estimated_waste: 1250,
  //   actions: [...recommendations...],
  //   storage_tips: [...]
  // }
  
  console.log('AI Analysis:', analysis);
}

// ============================================
// EXAMPLE 3: Custom Validation Logic
// ============================================
import { validateBatchEntry, calculateDaysTillExpiry } from './services/geminiService';

async function validateBatch(batchData) {
  // Get AI validation
  const validation = await validateBatchEntry(batchData);
  
  // validation.is_valid - Boolean
  // validation.warnings - String[]
  // validation.critical_issues - String[]
  // validation.recommendations - String[]
  
  if (validation.critical_issues.length > 0) {
    alert('Cannot save: ' + validation.critical_issues.join(', '));
    return false;
  }
  
  if (validation.warnings.length > 0) {
    console.warn('Warnings:', validation.warnings);
  }
  
  // Manual check: Calculate days
  const daysLeft = calculateDaysTillExpiry(batchData.expiry);
  if (daysLeft < 30) {
    console.warn(`⚠️ Batch expires in ${daysLeft} days`);
  }
  
  return true;
}

// ============================================
// EXAMPLE 4: Showing Expiry Status
// ============================================
import { getExpiryStatusLabel, getExpiryStatusColor, calculateDaysTillExpiry } from './services/geminiService';

function BatchItem({ batch }) {
  const daysToExpiry = calculateDaysTillExpiry(batch.expiry_date);
  const status = getExpiryStatusLabel(daysToExpiry);
  const color = getExpiryStatusColor(daysToExpiry);

  return (
    <div className={`p-4 rounded ${color}`}>
      <div>{batch.product_name}</div>
      <div className="text-sm">
        {status}: {daysToExpiry} days remaining
      </div>
    </div>
  );
}

// ============================================
// EXAMPLE 5: Reorder Recommendations
// ============================================
import { getReorderRecommendations } from './services/geminiService';

async function getSuggestions() {
  const purchaseHistory = [
    { date: '2024-12-01', product_name: 'Paracetamol 500mg', qty: 100, days_to_sale: 15 },
    // ... more historical data
  ];
  
  const currentStock = [
    { product_name: 'Paracetamol 500mg', batch_no: 'BAT001923', qty: 50, expiry_date: '2025-02-15' },
    // ... more inventory
  ];

  const recommendations = await getReorderRecommendations(purchaseHistory, currentStock);
  
  // Returns:
  // {
  //   slow_movers: [...],        // Products selling slowly
  //   fast_movers: [...],        // Products selling fast - need frequent reorder
  //   reorder_qty: {product: qty},  // Optimal quantities
  //   consolidation: [...],      // Batch consolidation opportunities
  //   seasonal_trends: [...]     // Seasonal patterns
  // }
  
  console.log('Smart Reorder Suggestions:', recommendations);
}

// ============================================
// EXAMPLE 6: Backend Integration (PHP)
// ============================================
/* 
// In your PHP backend (api/batch_analysis.php):

<?php
require_once 'vendor/autoload.php'; // Composer autoload
$genAI = new \Google\Client();
$genAI->setApiKey($_ENV['GEMINI_API_KEY']);

// Get batches from database
$batches = $db->query("SELECT * FROM purchase_items WHERE expiry_date < DATE_ADD(NOW(), INTERVAL 90 DAY)");

// Call Gemini API (if using backend)
$analysis = analyzeWithGemini($batches);

// Save results to cache/database
$db->saveAnalysis(['batches' => $batches, 'analysis' => $analysis, 'created_at' => date('Y-m-d H:i:s')]);

// Return to frontend
echo json_encode(['status' => 'success', 'analysis' => $analysis]);
?>
*/

// ============================================
// EXAMPLE 7: .env.local Configuration
// ============================================
/*
# Create .env.local in your project root:

REACT_APP_GEMINI_API_KEY=AIzaSyDxxxxxxxxxxxxxxxxxxxxxxxxxxx

# Note: Keys starting with REACT_APP_ are automatically available in React
*/

// ============================================
// EXAMPLE 8: Error Handling
// ============================================
import { isGeminiConfigured } from './services/geminiService';

function CheckGeminiStatus() {
  const configured = isGeminiConfigured();

  if (!configured) {
    return (
      <div className="alert alert-warning">
        ⚠️ Gemini AI not configured. AI features disabled.
        <br/>
        Add REACT_APP_GEMINI_API_KEY to .env.local
      </div>
    );
  }

  return <div className="alert alert-success">✅ Gemini AI Ready</div>;
}

// ============================================
// EXAMPLE 9: Performance Optimization
// ============================================
// For large batches, use caching:

import { useEffect, useState } from 'react';
import { analyzeExpiryRisk } from './services/geminiService';

function OptimizedBatchAnalysis() {
  const [analysis, setAnalysis] = useState(null);
  const [lastAnalyzed, setLastAnalyzed] = useState(null);

  const analyzeIfNeeded = async (batches) => {
    // Only re-analyze if more than 1 hour has passed
    const now = new Date();
    if (lastAnalyzed && (now - lastAnalyzed) < 3600000) {
      console.log('Using cached analysis');
      return analysis;
    }

    console.log('Running fresh analysis...');
    const result = await analyzeExpiryRisk(batches);
    setAnalysis(result);
    setLastAnalyzed(now);
    return result;
  };

  return <div>{/* Use analyzeIfNeeded() */}</div>;
}

// ============================================
// Summary: Files That Have AI Integrated
// ============================================
/*
1. ✅ src/services/geminiService.js - Core AI service
2. ✅ src/components/ItemModal.jsx - AI validation on batch entry
3. ✅ src/pages/Dashboard.jsx - AI expiry intelligence
4. ✅ src/components/ExpiryTracker.jsx - Dedicated batch management

Features available:
- Real-time batch validation
- Expiry risk analysis
- Reorder recommendations
- Color-coded status indicators
- AI-powered warnings
*/
