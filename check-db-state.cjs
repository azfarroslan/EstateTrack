const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

async function checkDb() {
  try {
    const db = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT) || 3306,
      user: process.env.DB_USERNAME || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_DATABASE || 'estatetrack'
    });

    console.log("Connected to database:", process.env.DB_DATABASE);
    
    const [tables] = await db.execute('SHOW TABLES');
    console.log("Tables found:", tables.map(t => Object.values(t)[0]));
    
    if (tables.length > 0) {
      for (const t of tables) {
        const tableName = Object.values(t)[0];
        const [rows] = await db.execute(`SELECT COUNT(*) as count FROM ${tableName}`);
        console.log(`Table ${tableName}: ${rows[0].count} rows`);
      }
    }

    await db.end();
  } catch (err) {
    console.error("Error checking database:", err.message);
  }
}

checkDb();
