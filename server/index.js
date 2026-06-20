import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from './db.js';
import { generateAutoRoster } from './autoRoster.js';

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-jwt-key-change-me-in-production';

// Middleware
// Set up CORS to allow requests from any origin (or specify your Vercel URL later)
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// --- Authentication Middleware ---
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ error: 'No token provided' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid token' });
    req.user = user;
    next();
  });
};

// --- Auth Routes ---
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    const user = rows[0];

    if (!user) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    // Generate JWT
    const token = jwt.sign({ id: user.id, email: user.email, staff_id: user.staff_id, is_admin: user.is_admin }, JWT_SECRET, { expiresIn: '1d' });
    
    res.json({
      session: {
        access_token: token,
        user: { id: user.id, email: user.email, staff_id: user.staff_id, is_admin: user.is_admin }
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/auth/register', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    // Check if user exists
    const check = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (check.rows.length > 0) {
      return res.status(400).json({ error: 'Email is already registered' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(password, salt);

    // Insert user
    const { rows } = await pool.query(
      'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email, created_at',
      [email, hash]
    );

    res.json({ success: true, user: rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/auth/session', authenticateToken, (req, res) => {
  res.json({ session: { user: req.user } });
});

// Since we use JWT on client side, logout is just deleting the token on the client
app.post('/api/auth/logout', (req, res) => {
  res.json({ success: true });
});

// --- API Routes ---

// Get all shift types
app.get('/api/shifts', authenticateToken, async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM shift_types ORDER BY created_at');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/shifts', authenticateToken, async (req, res) => {
  const { code, name, start_time, end_time, duration_hours, color_bg, color_text } = req.body;
  try {
    const { rows } = await pool.query(
      'INSERT INTO shift_types (code, name, start_time, end_time, duration_hours, color_bg, color_text) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
      [code, name, start_time, end_time, duration_hours, color_bg, color_text]
    );
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/api/shifts/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { code, name, start_time, end_time, duration_hours, color_bg, color_text } = req.body;
  try {
    const { rows } = await pool.query(
      'UPDATE shift_types SET code = $1, name = $2, start_time = $3, end_time = $4, duration_hours = $5, color_bg = $6, color_text = $7 WHERE id = $8 RETURNING *',
      [code, name, start_time, end_time, duration_hours, color_bg, color_text, id]
    );
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.delete('/api/shifts/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM shift_types WHERE id = $1', [id]);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==========================================
// HOLIDAYS
// ==========================================
app.get('/api/holidays', authenticateToken, async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM holidays ORDER BY holiday_date ASC');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/holidays', authenticateToken, async (req, res) => {
  const { date, name } = req.body;
  if (!date || !name) return res.status(400).json({ error: 'Date and name are required' });
  try {
    const { rows } = await pool.query('INSERT INTO holidays (holiday_date, name) VALUES ($1, $2) RETURNING *', [date, name]);
    res.json(rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(400).json({ error: 'วันนี้ถูกเพิ่มเป็นวันหยุดแล้ว' });
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.delete('/api/holidays/:id', authenticateToken, async (req, res) => {
  try {
    await pool.query('DELETE FROM holidays WHERE id = $1', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all staff with their position details
app.get('/api/staff', authenticateToken, async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT s.*, p.title as position_title, p.rate_8hr, p.rate_4hr 
      FROM staff s
      LEFT JOIN positions p ON s.position_id = p.id
      ORDER BY s.seniority_order ASC, s.first_name ASC
    `);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/staff', authenticateToken, async (req, res) => {
  const { employee_code, first_name, last_name, nickname, role, position_id, is_active, seniority_order, is_roster_planner } = req.body;
  const order = seniority_order !== undefined && seniority_order !== '' ? parseInt(seniority_order) : 999;
  const planner = is_roster_planner === true;
  try {
    const { rows } = await pool.query(
      'INSERT INTO staff (employee_code, first_name, last_name, nickname, role, position_id, is_active, seniority_order, is_roster_planner) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *',
      [employee_code, first_name, last_name, nickname, role, position_id || null, is_active, order, planner]
    );
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    if (err.code === '23505') {
      return res.status(400).json({ error: 'รหัสพนักงานหรือข้อมูลนี้ซ้ำในระบบ' });
    }
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/api/staff/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { employee_code, first_name, last_name, nickname, role, position_id, is_active, seniority_order, is_roster_planner } = req.body;
  const order = seniority_order !== undefined && seniority_order !== '' ? parseInt(seniority_order) : 999;
  const planner = is_roster_planner === true;
  try {
    const { rows } = await pool.query(
      'UPDATE staff SET employee_code = $1, first_name = $2, last_name = $3, nickname = $4, role = $5, position_id = $6, is_active = $7, seniority_order = $8, is_roster_planner = $9 WHERE id = $10 RETURNING *',
      [employee_code, first_name, last_name, nickname, role, position_id || null, is_active, order, planner, id]
    );
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    if (err.code === '23505') {
      return res.status(400).json({ error: 'รหัสพนักงานหรือข้อมูลนี้ซ้ำในระบบ' });
    }
    res.status(500).json({ error: 'Server error' });
  }
});

// ==========================================
// HOLIDAYS
// ==========================================
app.get('/api/holidays', authenticateToken, async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM holidays ORDER BY holiday_date ASC');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/holidays', authenticateToken, async (req, res) => {
  const { holiday_date, name } = req.body;
  try {
    const { rows } = await pool.query(
      'INSERT INTO holidays (holiday_date, name) VALUES ($1, $2) RETURNING *',
      [holiday_date, name]
    );
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    if (err.code === '23505') {
      return res.status(400).json({ error: 'วันที่นี้ถูกตั้งเป็นวันหยุดแล้ว' });
    }
    res.status(500).json({ error: 'Server error' });
  }
});

app.delete('/api/holidays/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM holidays WHERE id = $1', [id]);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==========================================
// POSITIONS
// ==========================================
app.get('/api/positions', authenticateToken, async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM positions ORDER BY title ASC');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/positions', authenticateToken, async (req, res) => {
  const { title, rate_8hr, rate_4hr } = req.body;
  try {
    const { rows } = await pool.query(
      'INSERT INTO positions (title, rate_8hr, rate_4hr) VALUES ($1, $2, $3) RETURNING *',
      [title, rate_8hr, rate_4hr]
    );
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/api/positions/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { title, rate_8hr, rate_4hr } = req.body;
  try {
    const { rows } = await pool.query(
      'UPDATE positions SET title = $1, rate_8hr = $2, rate_4hr = $3 WHERE id = $4 RETURNING *',
      [title, rate_8hr, rate_4hr, id]
    );
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.delete('/api/positions/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM positions WHERE id = $1', [id]);
    res.json({ message: 'Position deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.delete('/api/staff/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM staff WHERE id = $1', [id]);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all rosters
app.get('/api/rosters', authenticateToken, async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM rosters');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Replace shifts for a specific cell (multiple shifts)
app.post('/api/rosters', authenticateToken, async (req, res) => {
  const { staff_id, shift_date, shift_ids } = req.body;
  try {
    // Start transaction
    await pool.query('BEGIN');
    
    // 1. Clear existing shifts for this staff and date
    await pool.query('DELETE FROM rosters WHERE staff_id = $1 AND shift_date = $2', [staff_id, shift_date]);
    
    // 2. Insert new shifts
    if (shift_ids && shift_ids.length > 0) {
      for (const shift_id of shift_ids) {
        await pool.query(
          `INSERT INTO rosters (staff_id, shift_id, shift_date, created_by)
           VALUES ($1, $2, $3, $4)`,
          [staff_id, shift_id, shift_date, req.user.id]
        );
      }
    }
    
    await pool.query('COMMIT');
    res.json({ success: true });
  } catch (err) {
    await pool.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete all roster shifts for a staff on a date
app.delete('/api/rosters', authenticateToken, async (req, res) => {
  const { staff_id, shift_date } = req.body;
  try {
    await pool.query(
      'DELETE FROM rosters WHERE staff_id = $1 AND shift_date = $2',
      [staff_id, shift_date]
    );
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Log activity
app.post('/api/logs', authenticateToken, async (req, res) => {
  const { action, details } = req.body;
  try {
    await pool.query(
      'INSERT INTO activity_logs (user_id, action, details) VALUES ($1, $2, $3)',
      [req.user.id, action, JSON.stringify(details)]
    );
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==========================================
// SHIFT MARKETPLACE
// ==========================================

// Get all market requests
app.get('/api/market', authenticateToken, async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT sr.*, 
             s1.first_name as from_first_name, s1.last_name as from_last_name,
             s2.first_name as to_first_name, s2.last_name as to_last_name,
             r1.shift_date as offer_date, st1.name as offer_shift_name, st1.color_bg as offer_color,
             r2.shift_date as target_date, st2.name as target_shift_name, st2.color_bg as target_color
      FROM shift_requests sr
      JOIN rosters r1 ON sr.roster_id = r1.id
      JOIN shift_types st1 ON r1.shift_id = st1.id
      JOIN staff s1 ON sr.from_staff_id = s1.id
      LEFT JOIN rosters r2 ON sr.target_roster_id = r2.id
      LEFT JOIN shift_types st2 ON r2.shift_id = st2.id
      LEFT JOIN staff s2 ON sr.to_staff_id = s2.id
      WHERE sr.status = 'PENDING'
      ORDER BY sr.created_at DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Offer a shift for sale
app.post('/api/market/offer', authenticateToken, async (req, res) => {
  const { roster_id } = req.body;
  const staffId = req.user.staff_id;
  try {
    const check = await pool.query('SELECT * FROM rosters WHERE id = $1 AND staff_id = $2', [roster_id, staffId]);
    if (check.rows.length === 0) return res.status(403).json({ error: 'Not your shift' });

    const checkOffer = await pool.query("SELECT * FROM shift_requests WHERE roster_id = $1 AND status = 'PENDING'", [roster_id]);
    if (checkOffer.rows.length > 0) return res.status(400).json({ error: 'เวรนี้ถูกประกาศขายไปแล้ว' });

    const { rows } = await pool.query(
      "INSERT INTO shift_requests (type, roster_id, from_staff_id, status) VALUES ('SELL', $1, $2, 'PENDING') RETURNING *",
      [roster_id, staffId]
    );
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Claim a shift (Buy)
app.post('/api/market/claim', authenticateToken, async (req, res) => {
  const { request_id } = req.body;
  const staffId = req.user.staff_id;
  try {
    const reqRes = await pool.query("SELECT * FROM shift_requests WHERE id = $1 AND type = 'SELL' AND status = 'PENDING'", [request_id]);
    if (reqRes.rows.length === 0) return res.status(404).json({ error: 'ไม่พบประกาศ หรือมีคนรับไปแล้ว' });
    
    const request = reqRes.rows[0];
    if (request.from_staff_id === staffId) return res.status(400).json({ error: 'ไม่สามารถรับเวรของตัวเองได้' });

    await pool.query('BEGIN');
    await pool.query('UPDATE rosters SET staff_id = $1 WHERE id = $2', [staffId, request.roster_id]);
    await pool.query("UPDATE shift_requests SET to_staff_id = $1, status = 'COMPLETED' WHERE id = $2", [staffId, request_id]);
    await pool.query('COMMIT');

    res.json({ success: true });
  } catch (err) {
    await pool.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Swap a shift
app.post('/api/market/swap', authenticateToken, async (req, res) => {
  const { my_roster_id, target_roster_id } = req.body;
  const staffId = req.user.staff_id;
  try {
    const check1 = await pool.query('SELECT * FROM rosters WHERE id = $1 AND staff_id = $2', [my_roster_id, staffId]);
    if (check1.rows.length === 0) return res.status(403).json({ error: 'เวรของคุณไม่ถูกต้อง' });

    const check2 = await pool.query('SELECT * FROM rosters WHERE id = $1', [target_roster_id]);
    if (check2.rows.length === 0) return res.status(404).json({ error: 'ไม่พบเวรที่ต้องการแลก' });
    const targetStaffId = check2.rows[0].staff_id;

    if (targetStaffId === staffId) return res.status(400).json({ error: 'ไม่สามารถแลกเวรกับตัวเองได้' });

    const { rows } = await pool.query(
      "INSERT INTO shift_requests (type, roster_id, target_roster_id, from_staff_id, to_staff_id, status) VALUES ('SWAP', $1, $2, $3, $4, 'PENDING') RETURNING *",
      [my_roster_id, target_roster_id, staffId, targetStaffId]
    );
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Approve Swap
app.post('/api/market/approve-swap', authenticateToken, async (req, res) => {
  const { request_id, action } = req.body; // action = 'APPROVED' or 'REJECTED'
  const staffId = req.user.staff_id;
  try {
    const reqRes = await pool.query("SELECT * FROM shift_requests WHERE id = $1 AND type = 'SWAP' AND status = 'PENDING'", [request_id]);
    if (reqRes.rows.length === 0) return res.status(404).json({ error: 'ไม่พบคำขอ' });
    
    const request = reqRes.rows[0];
    if (request.to_staff_id !== staffId) return res.status(403).json({ error: 'คุณไม่ใช่ผู้ถูกขอแลกเวร' });

    if (action === 'REJECTED') {
      await pool.query("UPDATE shift_requests SET status = 'REJECTED' WHERE id = $1", [request_id]);
      return res.json({ success: true, status: 'REJECTED' });
    }

    await pool.query('BEGIN');
    // Swap ownership
    await pool.query('UPDATE rosters SET staff_id = $1 WHERE id = $2', [staffId, request.roster_id]);
    await pool.query('UPDATE rosters SET staff_id = $1 WHERE id = $2', [request.from_staff_id, request.target_roster_id]);
    // Mark completed
    await pool.query("UPDATE shift_requests SET status = 'COMPLETED' WHERE id = $1", [request_id]);
    await pool.query('COMMIT');

    res.json({ success: true, status: 'COMPLETED' });
  } catch (err) {
    await pool.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// History Report for Summary
app.get('/api/market/history/:month', authenticateToken, async (req, res) => {
  const { month } = req.params; // YYYY-MM
  try {
    const { rows } = await pool.query(`
      SELECT sr.*, 
             s1.first_name as from_first_name, s1.last_name as from_last_name,
             s2.first_name as to_first_name, s2.last_name as to_last_name,
             r1.shift_date as offer_date, st1.name as offer_shift_name,
             r2.shift_date as target_date, st2.name as target_shift_name
      FROM shift_requests sr
      LEFT JOIN rosters r1 ON sr.roster_id = r1.id
      LEFT JOIN shift_types st1 ON r1.shift_id = st1.id
      LEFT JOIN staff s1 ON sr.from_staff_id = s1.id
      LEFT JOIN rosters r2 ON sr.target_roster_id = r2.id
      LEFT JOIN shift_types st2 ON r2.shift_id = st2.id
      LEFT JOIN staff s2 ON sr.to_staff_id = s2.id
      WHERE sr.status = 'COMPLETED' AND (r1.shift_date LIKE $1 OR r2.shift_date LIKE $1)
      ORDER BY sr.created_at DESC
    `, [`${month}%`]);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Start the server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
