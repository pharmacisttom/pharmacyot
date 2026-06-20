import { pool } from './db.js';

async function alterDB() {
  try {
    console.log("Creating new tables...");
    
    // Roster Status table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS roster_status (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        month_year VARCHAR(7) UNIQUE NOT NULL, -- Format: YYYY-MM
        status VARCHAR(20) NOT NULL DEFAULT 'DRAFT', -- DRAFT, PUBLISHED
        published_at TIMESTAMP WITH TIME ZONE
      );
    `);

    // Shift Requests (Marketplace)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS shift_requests (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        type VARCHAR(20) NOT NULL, -- SWAP, SELL
        roster_id UUID REFERENCES rosters(id) ON DELETE CASCADE,
        target_roster_id UUID REFERENCES rosters(id) ON DELETE CASCADE, -- For SWAP
        from_staff_id UUID REFERENCES staff(id) ON DELETE CASCADE,
        to_staff_id UUID REFERENCES staff(id) ON DELETE SET NULL, -- Null if open to anyone
        status VARCHAR(20) NOT NULL DEFAULT 'PENDING', -- PENDING, APPROVED, REJECTED, COMPLETED
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Public Holidays
    await pool.query(`
      CREATE TABLE IF NOT EXISTS holidays (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        holiday_date DATE UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    console.log("Tables created successfully.");
  } catch (error) {
    console.error("Error creating tables:", error);
  } finally {
    pool.end();
  }
}

alterDB();
