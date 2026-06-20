import { pool } from './db.js';

async function alterStaff() {
  try {
    console.log("Adding seniority_order column to staff table...");
    await pool.query('ALTER TABLE staff ADD COLUMN IF NOT EXISTS seniority_order INT DEFAULT 999;');
    console.log("Column added successfully.");
  } catch (error) {
    console.error("Error altering db:", error);
  } finally {
    pool.end();
  }
}

alterStaff();
