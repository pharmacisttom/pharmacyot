import { pool } from './db.js';

async function alterDB() {
  try {
    console.log("Altering rosters constraint...");
    // Drop the old unique constraint
    await pool.query('ALTER TABLE public.rosters DROP CONSTRAINT IF EXISTS rosters_staff_id_shift_date_key;');
    
    // Add new unique constraint allowing multiple different shifts per day
    await pool.query('ALTER TABLE public.rosters ADD CONSTRAINT rosters_staff_id_shift_date_shift_id_key UNIQUE (staff_id, shift_date, shift_id);');

    console.log("Seeding complex shift types...");
    const shifts = [
      { code: 'ชO', name: 'เวรเช้า OPD+Admit', start_time: '08:00:00', end_time: '16:00:00', duration: 8, bg: 'bg-teal-100', text: 'text-teal-800' },
      { code: 'ช', name: 'เวรเช้า IPD', start_time: '08:00:00', end_time: '16:00:00', duration: 8, bg: 'bg-emerald-100', text: 'text-emerald-800' },
      { code: 'ช1', name: 'เวรเช้า OPD สกรีน', start_time: '08:00:00', end_time: '16:00:00', duration: 8, bg: 'bg-teal-50', text: 'text-teal-900' },
      { code: 'ช2', name: 'เวรเช้า IPD 1', start_time: '08:00:00', end_time: '16:00:00', duration: 8, bg: 'bg-emerald-50', text: 'text-emerald-900' },
      { code: 'ช3', name: 'เวรเช้า IPD 2', start_time: '08:00:00', end_time: '16:00:00', duration: 8, bg: 'bg-green-100', text: 'text-green-800' },
      { code: 'บ', name: 'เวรบ่าย 16.00-24.00', start_time: '16:00:00', end_time: '00:00:00', duration: 8, bg: 'bg-blue-100', text: 'text-blue-800' },
      { code: 'ส', name: 'เวรบ่าย 16.00-20.00', start_time: '16:00:00', end_time: '20:00:00', duration: 4, bg: 'bg-indigo-100', text: 'text-indigo-800' },
      { code: 'ด', name: 'เวรดึก', start_time: '00:00:00', end_time: '08:00:00', duration: 8, bg: 'bg-purple-100', text: 'text-purple-800' },
      { code: 'x', name: 'วันหยุด', start_time: null, end_time: null, duration: 0, bg: 'bg-gray-100', text: 'text-gray-800' }
    ];

    for (const shift of shifts) {
      await pool.query(
        `INSERT INTO shift_types (code, name, start_time, end_time, duration_hours, color_bg, color_text)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (code) DO UPDATE SET 
            name = EXCLUDED.name,
            start_time = EXCLUDED.start_time,
            end_time = EXCLUDED.end_time,
            duration_hours = EXCLUDED.duration_hours,
            color_bg = EXCLUDED.color_bg,
            color_text = EXCLUDED.color_text
        `,
        [shift.code, shift.name, shift.start_time, shift.end_time, shift.duration, shift.bg, shift.text]
      );
    }
    
    console.log("Database altered and seeded successfully.");

  } catch (error) {
    console.error("Error altering db:", error);
  } finally {
    pool.end();
  }
}

alterDB();
