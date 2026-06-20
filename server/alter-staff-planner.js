import { pool } from './db.js';

async function alterStaffPlanner() {
  try {
    console.log("Adding is_roster_planner column to staff table...");
    await pool.query('ALTER TABLE staff ADD COLUMN IF NOT EXISTS is_roster_planner BOOLEAN DEFAULT false;');
    console.log("Column added successfully.");
  } catch (error) {
    console.error("Error altering db:", error);
  } finally {
    pool.end();
  }
}

alterStaffPlanner();
