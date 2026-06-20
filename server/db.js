import pkg from 'pg';
const { Pool } = pkg;
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load the root .env file
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const connectionString = process.env.VITE_NEON_DATABASE_URL;

if (!connectionString) {
  console.error("VITE_NEON_DATABASE_URL is missing in .env file.");
  process.exit(1);
}

export const pool = new Pool({
  connectionString,
  ssl: {
    rejectUnauthorized: true,
  }
});
