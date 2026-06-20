import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function initDB() {
  try {
    const schemaPath = path.join(__dirname, '..', 'neon-schema.sql');
    const sql = fs.readFileSync(schemaPath, 'utf8');

    console.log("Executing schema...");
    await pool.query(sql);
    console.log("Schema executed successfully.");

  } catch (error) {
    console.error("Error executing schema:", error);
  } finally {
    pool.end();
  }
}

initDB();
