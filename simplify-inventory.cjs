const mysql = require('mysql2/promise');

async function run() {
  try {
    const db = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'estatetrack'
    });

    console.log("Simplifying inventory table...");
    
    // 1. Change columns to INT
    await db.query("ALTER TABLE inventory MODIFY COLUMN quantity INT NOT NULL");
    await db.query("ALTER TABLE inventory MODIFY COLUMN min_threshold INT NOT NULL");
    
    // 2. Remove the unit column
    await db.query("ALTER TABLE inventory DROP COLUMN unit");
    
    console.log("Database updated successfully!");
    await db.end();
  } catch (err) {
    console.error(err);
  }
}

run();
