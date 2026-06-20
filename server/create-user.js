import bcrypt from 'bcryptjs';
import { pool } from './db.js';

async function createUser() {
  const email = 'admin@pharmacyot.com';
  const password = 'password123';
  const hashedPassword = await bcrypt.hash(password, 10);

  try {
    await pool.query(
      'INSERT INTO users (email, password_hash) VALUES ($1, $2)',
      [email, hashedPassword]
    );
    console.log(`User ${email} created successfully.`);
  } catch (error) {
    if (error.code === '23505') {
      console.log(`User ${email} already exists.`);
    } else {
      console.error('Error creating user:', error);
    }
  } finally {
    pool.end();
  }
}

createUser();
