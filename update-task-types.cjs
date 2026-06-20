const mysql = require('mysql2/promise');

async function run() {
  try {
    const db = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'estatetrack'
    });

    console.log("Adding 'Harvesting' to task types...");
    await db.query("ALTER TABLE tasks MODIFY COLUMN type ENUM('Weeding', 'Fertilizing', 'Pruning', 'Spraying', 'Harvesting') NOT NULL");
    
    console.log("Database updated successfully!");
    await db.end();
  } catch (err) {
    console.error(err);
  }
}

run();
