const { Pool } = require("pg");

let pool = null;

function createPool() {
  if (!process.env.DATABASE_URL) return null;
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      connectionTimeoutMillis: 2500,
    });
  }
  return pool;
}

async function checkPostgresConnection() {
  const pgPool = createPool();
  if (!pgPool) return false;
  try {
    await pgPool.query("SELECT 1");
    return true;
  } catch {
    return false;
  }
}

module.exports = {
  createPool,
  checkPostgresConnection,
};
