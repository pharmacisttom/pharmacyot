import { pool } from './db.js';

function isWeekend(date) {
  const d = date.getDay();
  return d === 0 || d === 6;
}

export async function generateAutoRoster(monthYear) {
  // monthYear format: YYYY-MM
  const year = parseInt(monthYear.split('-')[0]);
  const month = parseInt(monthYear.split('-')[1]) - 1; // 0-indexed

  const startDate = new Date(year, month, 1);
  const endDate = new Date(year, month + 1, 0);
  const daysInMonth = endDate.getDate();

  // 1. Fetch data
  const staffRes = await pool.query('SELECT s.*, p.title as position_title FROM staff s LEFT JOIN positions p ON s.position_id = p.id WHERE s.is_active = true ORDER BY s.seniority_order ASC');
  let staffList = staffRes.rows;
  
  const holidaysRes = await pool.query('SELECT holiday_date FROM holidays');
  const holidayDates = new Set(holidaysRes.rows.map(h => h.holiday_date.toISOString().split('T')[0]));

  const shiftTypesRes = await pool.query('SELECT * FROM shift_types');
  const shiftTypes = shiftTypesRes.rows;

  // Helper to find shift ID
  const getShiftId = (codeKeywords) => {
    for (let k of codeKeywords) {
      const s = shiftTypes.find(x => x.code === k || x.name.includes(k));
      if (s) return s.id;
    }
    return null;
  };

  const SHIFT_M_OPD = getShiftId(['ชO', 'ช1']);
  const SHIFT_M_IPD = getShiftId(['ช', 'ช2']);
  const SHIFT_E_8 = getShiftId(['บ', 'E', 'เวรบ่าย 16.00-24.00']);
  const SHIFT_E_4 = getShiftId(['ส', 'เวรบ่าย 16.00-20.00']);
  const SHIFT_N = getShiftId(['ด', 'N', 'เวรดึก']);

  if (!SHIFT_E_8 || !SHIFT_N) throw new Error("Missing required shift types (E_8, N)");

  // Separate staff by role
  // According to rules:
  // Pharmacist: title contains 'เภสัชกร'
  // Technician: title contains 'จพง' or 'เจ้าพนักงาน'
  const pharmacists = staffList.filter(s => s.position_title && s.position_title.includes('เภสัชกร'));
  const techs = staffList.filter(s => s.position_title && (s.position_title.includes('จพง') || s.position_title.includes('เจ้าพนักงาน')));
  const allAvailable = staffList.filter(s => s.seniority_order !== 1); // Rule: exclude seniority 1

  // Get pre-existing off requests and manual rosters for this month
  const existingRes = await pool.query("SELECT * FROM rosters WHERE shift_date LIKE $1", [`${monthYear}%`]);
  const existingRosters = existingRes.rows;

  const getExistingShifts = (staffId, dateStr) => existingRosters.filter(r => r.staff_id === staffId && r.shift_date.startsWith(dateStr));
  
  let newAssignments = [];
  
  // Track assigned shifts for fairness and constraints
  const shiftCount = {};
  allAvailable.forEach(s => {
    shiftCount[s.id] = { night: 0, weekend: 0, lastNightDate: null };
  });

  const isHolidayOrWeekend = (date) => isWeekend(date) || holidayDates.has(date.toISOString().split('T')[0]);

  // Generate day by day
  for (let d = 1; d <= daysInMonth; d++) {
    const current = new Date(year, month, d);
    const currentStr = current.toISOString().split('T')[0];
    const isWkdHol = isHolidayOrWeekend(current);

    const assignStaff = (poolList, shiftId) => {
      // Find a staff from poolList who is eligible
      // Shuffle pool to distribute randomly but fairly
      let eligible = poolList.filter(s => s.seniority_order !== 1);
      
      // Sort by night shifts (if assigning night) or randomly
      if (shiftId === SHIFT_N) {
        eligible.sort((a, b) => shiftCount[a.id].night - shiftCount[b.id].night);
      } else if (isWkdHol) {
        eligible.sort((a, b) => shiftCount[a.id].weekend - shiftCount[b.id].weekend);
      } else {
        eligible.sort(() => Math.random() - 0.5);
      }

      for (let s of eligible) {
        // Check constraints
        const existingToday = getExistingShifts(s.id, currentStr);
        const assignedToday = newAssignments.filter(a => a.staff_id === s.id && a.shift_date === currentStr);
        if (existingToday.length > 0 || assignedToday.length > 0) continue; // Already has shift or OFF

        // Night shift constraints
        if (shiftId === SHIFT_N) {
          // Rule: No consecutive night
          if (shiftCount[s.id].lastNightDate === current.getTime() - 86400000) continue; // Yesterday was night
        } else if (shiftId === SHIFT_E_8 || shiftId === SHIFT_E_4) {
          // Rule: No afternoon shift if they did night shift today or yesterday?
          // The rule says "ลงเวรดึกห้ามจัดบ่าย"
          if (shiftCount[s.id].lastNightDate === current.getTime() || shiftCount[s.id].lastNightDate === current.getTime() - 86400000) continue;
        } else if (shiftId === SHIFT_M_OPD || shiftId === SHIFT_M_IPD) {
          if (shiftCount[s.id].lastNightDate === current.getTime() - 86400000) continue; // Yesterday night, today morning -> forbidden
        }

        // Assign
        newAssignments.push({
          staff_id: s.id,
          shift_date: currentStr,
          shift_id: shiftId
        });

        // Update stats
        if (shiftId === SHIFT_N) {
          shiftCount[s.id].night++;
          shiftCount[s.id].lastNightDate = current.getTime();
        }
        if (isWkdHol) {
          shiftCount[s.id].weekend++;
        }
        return true;
      }
      return false; // Could not assign
    };

    // 1. Assign Night Shift (every day, 1 person, anyone except sen=1)
    assignStaff(allAvailable, SHIFT_N);

    if (isWkdHol) {
      // WEEKEND / HOLIDAY RULES
      // - Morning: 2 Pharm (1 OPD, 1 IPD)
      assignStaff(pharmacists, SHIFT_M_OPD);
      assignStaff(pharmacists, SHIFT_M_IPD);
      // - Afternoon: 1 Pharm
      assignStaff(pharmacists, SHIFT_E_8);
    } else {
      // WEEKDAY RULES
      // - Afternoon: 1 Pharm, 1 Tech 8hr, 1 Tech 4hr
      assignStaff(pharmacists, SHIFT_E_8);
      assignStaff(techs, SHIFT_E_8);
      assignStaff(techs, SHIFT_E_4);
    }
  }

  // Insert into DB
  try {
    await pool.query('BEGIN');
    // We do NOT delete existing (they might be OFF requests or manual lock)
    // Only insert new
    for (let a of newAssignments) {
      await pool.query(
        'INSERT INTO rosters (staff_id, shift_date, shift_id) VALUES ($1, $2, $3)',
        [a.staff_id, a.shift_date, a.shift_id]
      );
    }
    await pool.query('COMMIT');
    return newAssignments.length;
  } catch (e) {
    await pool.query('ROLLBACK');
    throw e;
  }
}
