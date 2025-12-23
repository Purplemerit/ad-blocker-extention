const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// Database file location
const dbPath = process.env.DATABASE_PATH || path.join(__dirname, 'aegisblock.db');
const schemaPath = path.join(__dirname, 'schema.sql');

// Initialize database
let db;

function initializeDatabase() {
  try {
    // Create database connection
    db = new Database(dbPath, {
      verbose: process.env.NODE_ENV === 'development' ? console.log : null
    });

    // Enable foreign keys
    db.pragma('foreign_keys = ON');

    // Read and execute schema
    const schema = fs.readFileSync(schemaPath, 'utf-8');

    // Split by semicolon and execute each statement
    const statements = schema
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--'));

    statements.forEach(statement => {
      try {
        db.exec(statement);
      } catch (error) {
        // Ignore table already exists errors
        if (!error.message.includes('already exists')) {
          console.error('Schema execution error:', error.message);
        }
      }
    });

    console.log('Database initialized successfully at:', dbPath);

    return db;
  } catch (error) {
    console.error('Database initialization error:', error);
    throw error;
  }
}

// Get database instance
function getDb() {
  if (!db) {
    db = initializeDatabase();
  }
  return db;
}

// Close database connection
function closeDb() {
  if (db) {
    db.close();
    db = null;
    console.log('Database connection closed');
  }
}

// Graceful shutdown
process.on('SIGINT', () => {
  closeDb();
  process.exit(0);
});

process.on('SIGTERM', () => {
  closeDb();
  process.exit(0);
});

module.exports = {
  initializeDatabase,
  getDb,
  closeDb
};
