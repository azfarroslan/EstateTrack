const mysql = require('mysql2/promise');

async function run() {
  try {
    const db = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'estatetrack'
    });

    console.log("Linking harvest logs to tasks for automated payroll...");
    
    // 1. Add task_id column to harvest_logs
    try {
      await db.query("ALTER TABLE harvest_logs ADD COLUMN task_id INT NULL");
      await db.query("ALTER TABLE harvest_logs ADD FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE SET NULL");
      console.log("Column 'task_id' added to harvest_logs.");
    } catch (e) {
      console.log("Column 'task_id' likely already exists.");
    }
    
    console.log("Database updated successfully!");
    await db.end();
  } catch (err) {
    console.error(err);
  }
}

run();
