const mysql = require('mysql2/promise');

async function run() {
  try {
    const db = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'estatetrack'
    });

    console.log("Updating inventory_requests table for partial returns...");
    
    // Add return_quantity column
    try {
      await db.query("ALTER TABLE inventory_requests ADD COLUMN return_quantity INT DEFAULT 0");
      console.log("Column 'return_quantity' added successfully.");
    } catch (e) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log("Column 'return_quantity' already exists.");
      } else {
        throw e;
      }
    }
    
    console.log("Database updated successfully!");
    await db.end();
  } catch (err) {
    console.error(err);
  }
}

run();
