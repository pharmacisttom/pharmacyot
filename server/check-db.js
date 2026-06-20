import { pool } from './db.js';

async function check() {
  try {
    const res = await pool.query('SELECT * FROM shift_types');
    console.log("Shift types:", res.rows);
  } catch (err) {
    console.error(err);
  } finally {
    pool.end();
  }
}
check();
