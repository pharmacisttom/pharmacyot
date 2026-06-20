import { pool } from './db.js';

async function alterUsers() {
  try {
    console.log("Altering users table...");
    await pool.query(`
      ALTER TABLE users 
      ADD COLUMN IF NOT EXISTS staff_id UUID REFERENCES staff(id) ON DELETE SET NULL,
      ADD COLUMN IF NOT EXISTS is_admin BOOLEAN DEFAULT false;
    `);

    // Give existing admin user the is_admin flag if exists
    await pool.query(`
      UPDATE users SET is_admin = true WHERE email = 'admin@example.com';
    `);

    console.log("Users table altered successfully.");
  } catch (error) {
    console.error("Error altering users:", error);
  } finally {
    pool.end();
  }
}

alterUsers();
