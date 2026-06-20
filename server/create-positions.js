import { pool } from './db.js';

async function createPositionsTable() {
  try {
    console.log("Creating positions table...");
    await pool.query(`
      CREATE TABLE IF NOT EXISTS positions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        title VARCHAR(100) NOT NULL UNIQUE,
        hourly_rate NUMERIC(10, 2) NOT NULL DEFAULT 0,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);
    
    console.log("Adding position_id to staff...");
    await pool.query(`
      ALTER TABLE staff 
      ADD COLUMN IF NOT EXISTS position_id UUID REFERENCES positions(id) ON DELETE SET NULL;
    `);

    // Optionally seed some data
    await pool.query(`
      INSERT INTO positions (title, hourly_rate)
      VALUES 
        ('เภสัชกร (Pharmacist)', 90),
        ('เจ้าพนักงานเภสัชกรรม', 50),
        ('ผู้ช่วยเภสัชกร', 40)
      ON CONFLICT (title) DO NOTHING;
    `);

    console.log("Positions table created and staff updated successfully.");
  } catch (error) {
    console.error("Error creating positions:", error);
  } finally {
    pool.end();
  }
}

createPositionsTable();
