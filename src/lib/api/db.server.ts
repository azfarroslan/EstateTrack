import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

// Database connection configuration
// On local XAMPP, defaults are:
// host: localhost, user: root, password: '', database: estatetrack
export const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USERNAME || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_DATABASE || 'estatetrack',
};

// Singleton pattern for the database pool
// Using globalThis to persist the pool across HMR reloads in dev
const globalPool = globalThis as unknown as { pool: mysql.Pool | undefined };

export async function getDb() {
  if (!globalPool.pool) {
    console.log("Initializing database connection pool singleton...");
    globalPool.pool = mysql.createPool({
      ...dbConfig,
      waitForConnections: true,
      connectionLimit: 10, // Reverting to safe default, HMR fix is the key
      queueLimit: 0,
      enableKeepAlive: true,
      keepAliveInitialDelay: 10000
    });
  }
  return globalPool.pool;
}
