const mysql = require('mysql2/promise');

async function run() {
  try {
    const db = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'estatetrack'
    });

    console.log("Updating inventory_requests table for returns...");
    
    // 1. Add return_comment column
    try {
      await db.query("ALTER TABLE inventory_requests ADD COLUMN return_comment TEXT NULL");
      console.log("Column 'return_comment' added successfully.");
    } catch (e) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log("Column 'return_comment' already exists.");
      } else {
        throw e;
      }
    }

    // 2. Update status enum to include Returning and Returned
    // MySQL requires re-defining the whole enum
    await db.query("ALTER TABLE inventory_requests MODIFY COLUMN status ENUM('Pending', 'Approved', 'Denied', 'Returning', 'Returned') DEFAULT 'Pending'");
    console.log("Status enum updated successfully.");
    
    console.log("Database updated successfully!");
    await db.end();
  } catch (err) {
    console.error(err);
  }
}

run();
