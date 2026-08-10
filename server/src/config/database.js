const { Pool } = require('pg');
const dotenv = require('dotenv');

dotenv.config();

const connectionString = process.env.DATABASE_URL;

const pool = new Pool({
  connectionString: connectionString,
  ssl: process.env.NODE_ENV === 'production' || (connectionString && connectionString.includes('supabase'))
    ? { rejectUnauthorized: false }
    : false,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  console.error('Unexpected database pool error:', err.message);
});

/**
 * Execute parameterized query with automatic error logging
 */
const query = async (text, params) => {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    if (process.env.NODE_ENV === 'development') {
      console.log(`[DB Query] executed in ${duration}ms, rows: ${res.rowCount}`);
    }
    return res;
  } catch (err) {
    console.error(`[DB Error] query failed: "${text.substring(0, 100)}..."`, err.message);
    throw err;
  }
};

/**
 * Health check test database connection
 */
const testConnection = async () => {
  if (!connectionString) {
    return { connected: false, message: 'DATABASE_URL is not set in environment variables' };
  }
  try {
    const res = await pool.query('SELECT current_database(), version()');
    return {
      connected: true,
      database: res.rows[0].current_database,
      version: res.rows[0].version
    };
  } catch (err) {
    return {
      connected: false,
      message: err.message
    };
  }
};

module.exports = {
  pool,
  query,
  testConnection
};
