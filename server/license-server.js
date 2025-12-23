/**
 * License Server for AegisBlock
 * Simple JWT-based license verification server
 * Run with: node server/license-server.js
 */

const express = require('express');
const jwt = require('jsonwebtoken');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

app.use(cors());
app.use(express.json());

// In-memory license store (use database in production)
const licenses = new Map();

// Issue license token
app.post('/api/license/issue', (req, res) => {
  const { email, tier = 'pro' } = req.body;
  
  if (!email) {
    return res.status(400).json({ error: 'Email required' });
  }
  
  // Generate JWT token
  const token = jwt.sign(
    {
      email,
      tier,
      issuedAt: Date.now(),
      expiresAt: Date.now() + (365 * 24 * 60 * 60 * 1000) // 1 year
    },
    JWT_SECRET,
    { expiresIn: '365d' }
  );
  
  // Store license
  licenses.set(email, { token, tier, issuedAt: Date.now() });
  
  res.json({ token, tier, expiresAt: Date.now() + (365 * 24 * 60 * 60 * 1000) });
});

// Verify license token
app.post('/api/license/verify', (req, res) => {
  const { token } = req.body;
  
  if (!token) {
    return res.status(400).json({ error: 'Token required' });
  }
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Check if license exists
    const license = licenses.get(decoded.email);
    if (!license || license.token !== token) {
      return res.json({ valid: false, isPro: false });
    }
    
    res.json({
      valid: true,
      isPro: decoded.tier === 'pro',
      tier: decoded.tier,
      expiresAt: decoded.expiresAt
    });
  } catch (error) {
    res.json({ valid: false, isPro: false, error: error.message });
  }
});

// Revoke license
app.post('/api/license/revoke', (req, res) => {
  const { email } = req.body;
  
  if (licenses.has(email)) {
    licenses.delete(email);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'License not found' });
  }
});

app.listen(PORT, () => {
  console.log(`License server running on port ${PORT}`);
});

