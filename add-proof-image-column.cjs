const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

async function run() {
  try {
    const db = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT) || 3306,
      user: process.env.DB_USERNAME || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_DATABASE || 'estatetrack'
    });

    console.log("Connected to database:", process.env.DB_DATABASE);

    // 1. Add proof_image to task_worker
    console.log("Altering task_worker table...");
    try {
      await db.query("ALTER TABLE task_worker ADD COLUMN proof_image LONGTEXT NULL");
      console.log("Column 'proof_image' added to task_worker.");
    } catch (e) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log("Column 'proof_image' already exists in task_worker.");
      } else {
        throw e;
      }
    }

    // 2. Add proof_image to tasks
    console.log("Altering tasks table...");
    try {
      await db.query("ALTER TABLE tasks ADD COLUMN proof_image LONGTEXT NULL");
      console.log("Column 'proof_image' added to tasks.");
    } catch (e) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log("Column 'proof_image' already exists in tasks.");
      } else {
        throw e;
      }
    }

    await db.end();
    console.log("Migration completed successfully.");
  } catch (err) {
    console.error("Migration failed:", err);
  }
}

run();
