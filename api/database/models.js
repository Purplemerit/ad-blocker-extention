const { getDb } = require('./db');

// ============================================
// USER OPERATIONS
// ============================================

/**
 * Create or get user by email
 * @param {string} email - User email
 * @returns {object} User object with id and email
 */
function createOrGetUser(email) {
  const db = getDb();

  // Try to get existing user
  let user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);

  if (!user) {
    // Create new user
    const result = db.prepare('INSERT INTO users (email) VALUES (?)').run(email);
    user = {
      id: result.lastInsertRowid,
      email: email,
      created_at: new Date().toISOString()
    };
  }

  return user;
}

/**
 * Get user by email
 * @param {string} email - User email
 * @returns {object|null} User object or null
 */
function getUserByEmail(email) {
  const db = getDb();
  return db.prepare('SELECT * FROM users WHERE email = ?').get(email);
}

/**
 * Get user by ID
 * @param {number} userId - User ID
 * @returns {object|null} User object or null
 */
function getUserById(userId) {
  const db = getDb();
  return db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
}

// ============================================
// LICENSE OPERATIONS
// ============================================

/**
 * Create a new license
 * @param {object} licenseData - License data
 * @returns {object} Created license
 */
function createLicense(licenseData) {
  const db = getDb();
  const { userId, token, tier, issuedAt, expiresAt, paymentId, transactionId } = licenseData;

  // Revoke any existing active licenses for this user
  db.prepare('UPDATE licenses SET active = 0, revoked = 1, revoked_at = CURRENT_TIMESTAMP WHERE user_id = ? AND active = 1')
    .run(userId);

  // Create new license
  const result = db.prepare(`
    INSERT INTO licenses (user_id, token, tier, issued_at, expires_at, payment_id, transaction_id, active, revoked)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0)
  `).run(userId, token, tier, new Date(issuedAt).toISOString(), new Date(expiresAt).toISOString(), paymentId, transactionId);

  return getLicenseById(result.lastInsertRowid);
}

/**
 * Get license by ID
 * @param {number} licenseId - License ID
 * @returns {object|null} License object or null
 */
function getLicenseById(licenseId) {
  const db = getDb();
  return db.prepare('SELECT * FROM licenses WHERE id = ?').get(licenseId);
}

/**
 * Get active license by user email
 * @param {string} email - User email
 * @returns {object|null} License object or null
 */
function getActiveLicenseByEmail(email) {
  const db = getDb();
  return db.prepare(`
    SELECT l.* FROM licenses l
    JOIN users u ON l.user_id = u.id
    WHERE u.email = ? AND l.active = 1 AND l.revoked = 0
    ORDER BY l.created_at DESC
    LIMIT 1
  `).get(email);
}

/**
 * Get active license by user ID
 * @param {number} userId - User ID
 * @returns {object|null} License object or null
 */
function getActiveLicenseByUserId(userId) {
  const db = getDb();
  return db.prepare(`
    SELECT * FROM licenses
    WHERE user_id = ? AND active = 1 AND revoked = 0
    ORDER BY created_at DESC
    LIMIT 1
  `).get(userId);
}

/**
 * Revoke license by email
 * @param {string} email - User email
 * @returns {boolean} Success status
 */
function revokeLicenseByEmail(email) {
  const db = getDb();
  const result = db.prepare(`
    UPDATE licenses
    SET active = 0, revoked = 1, revoked_at = CURRENT_TIMESTAMP
    WHERE user_id = (SELECT id FROM users WHERE email = ?)
    AND active = 1
  `).run(email);

  return result.changes > 0;
}

/**
 * Get all licenses for a user
 * @param {string} email - User email
 * @returns {array} Array of licenses
 */
function getLicensesByEmail(email) {
  const db = getDb();
  return db.prepare(`
    SELECT l.* FROM licenses l
    JOIN users u ON l.user_id = u.id
    WHERE u.email = ?
    ORDER BY l.created_at DESC
  `).all(email);
}

// ============================================
// TRANSACTION OPERATIONS
// ============================================

/**
 * Create a new transaction
 * @param {object} transactionData - Transaction data
 * @returns {object} Created transaction
 */
function createTransaction(transactionData) {
  const db = getDb();
  const {
    merchantTransactionId,
    email,
    tier,
    amount,
    currency = 'INR',
    provider,
    phone = null,
    metadata = null
  } = transactionData;

  // Get or create user
  const user = createOrGetUser(email);

  const result = db.prepare(`
    INSERT INTO transactions (
      merchant_transaction_id, user_id, email, tier, amount, currency, provider, phone, metadata, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
  `).run(merchantTransactionId, user.id, email, tier, amount, currency, provider, phone, metadata);

  return getTransactionById(result.lastInsertRowid);
}

/**
 * Get transaction by ID
 * @param {number} transactionId - Transaction ID
 * @returns {object|null} Transaction object or null
 */
function getTransactionById(transactionId) {
  const db = getDb();
  return db.prepare('SELECT * FROM transactions WHERE id = ?').get(transactionId);
}

/**
 * Get transaction by merchant transaction ID
 * @param {string} merchantTransactionId - Merchant transaction ID
 * @returns {object|null} Transaction object or null
 */
function getTransactionByMerchantId(merchantTransactionId) {
  const db = getDb();
  return db.prepare('SELECT * FROM transactions WHERE merchant_transaction_id = ?').get(merchantTransactionId);
}

/**
 * Update transaction status
 * @param {string} merchantTransactionId - Merchant transaction ID
 * @param {object} updateData - Update data
 * @returns {object|null} Updated transaction or null
 */
function updateTransaction(merchantTransactionId, updateData) {
  const db = getDb();
  const { status, providerTransactionId, paymentMethod, metadata } = updateData;

  const updates = [];
  const params = [];

  if (status) {
    updates.push('status = ?');
    params.push(status);
  }
  if (providerTransactionId) {
    updates.push('provider_transaction_id = ?');
    params.push(providerTransactionId);
  }
  if (paymentMethod) {
    updates.push('payment_method = ?');
    params.push(paymentMethod);
  }
  if (metadata) {
    updates.push('metadata = ?');
    params.push(typeof metadata === 'string' ? metadata : JSON.stringify(metadata));
  }

  updates.push('updated_at = CURRENT_TIMESTAMP');

  if (status === 'completed' || status === 'success') {
    updates.push('completed_at = CURRENT_TIMESTAMP');
  }

  params.push(merchantTransactionId);

  const sql = `UPDATE transactions SET ${updates.join(', ')} WHERE merchant_transaction_id = ?`;
  db.prepare(sql).run(...params);

  return getTransactionByMerchantId(merchantTransactionId);
}

/**
 * Get transactions by email
 * @param {string} email - User email
 * @returns {array} Array of transactions
 */
function getTransactionsByEmail(email) {
  const db = getDb();
  return db.prepare(`
    SELECT * FROM transactions
    WHERE email = ?
    ORDER BY created_at DESC
  `).all(email);
}

// ============================================
// PAYMENT EVENT OPERATIONS
// ============================================

/**
 * Log payment event
 * @param {object} eventData - Event data
 * @returns {object} Created event
 */
function logPaymentEvent(eventData) {
  const db = getDb();
  const { merchantTransactionId, eventType, eventData: data } = eventData;

  // Get transaction ID if exists
  const transaction = getTransactionByMerchantId(merchantTransactionId);
  const transactionId = transaction ? transaction.id : null;

  const result = db.prepare(`
    INSERT INTO payment_events (transaction_id, merchant_transaction_id, event_type, event_data)
    VALUES (?, ?, ?, ?)
  `).run(transactionId, merchantTransactionId, eventType, typeof data === 'string' ? data : JSON.stringify(data));

  return {
    id: result.lastInsertRowid,
    transaction_id: transactionId,
    merchant_transaction_id: merchantTransactionId,
    event_type: eventType,
    event_data: data
  };
}

/**
 * Get payment events by merchant transaction ID
 * @param {string} merchantTransactionId - Merchant transaction ID
 * @returns {array} Array of events
 */
function getPaymentEventsByMerchantId(merchantTransactionId) {
  const db = getDb();
  return db.prepare(`
    SELECT * FROM payment_events
    WHERE merchant_transaction_id = ?
    ORDER BY created_at ASC
  `).all(merchantTransactionId);
}

// ============================================
// STATISTICS & REPORTING
// ============================================

/**
 * Get total revenue
 * @returns {number} Total revenue in paise
 */
function getTotalRevenue() {
  const db = getDb();
  const result = db.prepare(`
    SELECT SUM(amount) as total
    FROM transactions
    WHERE status IN ('completed', 'success')
  `).get();

  return result.total || 0;
}

/**
 * Get transaction statistics
 * @returns {object} Statistics object
 */
function getTransactionStats() {
  const db = getDb();

  const stats = db.prepare(`
    SELECT
      COUNT(*) as total_count,
      COUNT(CASE WHEN status IN ('completed', 'success') THEN 1 END) as successful_count,
      COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_count,
      COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed_count,
      SUM(CASE WHEN status IN ('completed', 'success') THEN amount ELSE 0 END) as total_revenue
    FROM transactions
  `).get();

  return stats;
}

module.exports = {
  // User operations
  createOrGetUser,
  getUserByEmail,
  getUserById,

  // License operations
  createLicense,
  getLicenseById,
  getActiveLicenseByEmail,
  getActiveLicenseByUserId,
  revokeLicenseByEmail,
  getLicensesByEmail,

  // Transaction operations
  createTransaction,
  getTransactionById,
  getTransactionByMerchantId,
  updateTransaction,
  getTransactionsByEmail,

  // Payment event operations
  logPaymentEvent,
  getPaymentEventsByMerchantId,

  // Statistics
  getTotalRevenue,
  getTransactionStats
};
