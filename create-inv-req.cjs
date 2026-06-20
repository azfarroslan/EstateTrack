const mysql = require('mysql2/promise');

async function run() {
  try {
    const db = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'estatetrack'
    });

    console.log("Creating inventory_requests table...");
    await db.query(`
      CREATE TABLE IF NOT EXISTS inventory_requests (
          id INT AUTO_INCREMENT PRIMARY KEY,
          inventory_id INT,
          task_id INT,
          requested_by_id INT,
          quantity DECIMAL(10, 2) NOT NULL,
          status ENUM('Pending', 'Approved', 'Denied') DEFAULT 'Pending',
          requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          responded_at TIMESTAMP NULL,
          FOREIGN KEY (inventory_id) REFERENCES inventory(id) ON DELETE CASCADE,
          FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE SET NULL,
          FOREIGN KEY (requested_by_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);
    
    console.log("Database updated successfully!");
    await db.end();
  } catch (err) {
    console.error(err);
  }
}

run();
