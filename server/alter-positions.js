import { pool } from './db.js';

async function alterPositions() {
  try {
    console.log("Altering positions table...");
    await pool.query(`
      ALTER TABLE positions 
      RENAME COLUMN hourly_rate TO rate_8hr;
    `);
    await pool.query(`
      ALTER TABLE positions 
      ADD COLUMN IF NOT EXISTS rate_4hr NUMERIC(10, 2) NOT NULL DEFAULT 0;
    `);
    console.log("Positions table altered successfully.");
  } catch (error) {
    console.error("Error altering positions:", error);
  } finally {
    pool.end();
  }
}

alterPositions();
