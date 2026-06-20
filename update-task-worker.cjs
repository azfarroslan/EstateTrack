const mysql = require('mysql2/promise');

async function run() {
  try {
    const db = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'estatetrack'
    });

    console.log("Updating task_worker table schema...");
    try {
      await db.query("ALTER TABLE task_worker ADD COLUMN status ENUM('Assigned', 'Submitted') DEFAULT 'Assigned'");
      console.log("Column added successfully.");
    } catch (e) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log("Column 'status' already exists in task_worker.");
      } else {
        throw e;
      }
    }
    
    await db.end();
  } catch (err) {
    console.error(err);
  }
}

run();
