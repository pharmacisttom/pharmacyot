import { db, auth as firebaseAuth } from './firebase';
import { signInWithEmailAndPassword, signOut, createUserWithEmailAndPassword } from 'firebase/auth';
import { collection, doc, getDocs, getDoc, setDoc, addDoc, updateDoc, deleteDoc, query, where, writeBatch, orderBy } from 'firebase/firestore';

export const auth = {
  async login(email, password) {
    try {
      const userCredential = await signInWithEmailAndPassword(firebaseAuth, email, password);
      const user = userCredential.user;
      
      let userData = { id: user.uid, email: user.email, is_admin: true, staff_id: '1' }; // Default mock fallback
      try {
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (userDoc.exists()) {
          userData = { ...userData, ...userDoc.data() };
        }
      } catch (e) {
        console.error('Error fetching user roles:', e);
      }

      const session = {
        access_token: await user.getIdToken(),
        user: userData
      };
      localStorage.setItem('session', JSON.stringify(session));
      return { session };
    } catch (error) {
      throw new Error(error.message || 'Login failed');
    }
  },

  async logout() {
    await signOut(firebaseAuth);
    localStorage.removeItem('session');
  },

  getSession() {
    const session = localStorage.getItem('session');
    return session ? JSON.parse(session) : null;
  }
};

export const api = {
  async get(endpoint) {
    if (endpoint.startsWith('/api/roster-status')) {
      return { status: 'DRAFT' }; // Mock roster status for now
    }
    if (endpoint.startsWith('/api/shifts')) {
      const q = query(collection(db, 'shift_types'));
      const snap = await getDocs(q);
      return snap.docs.map(d => ({ ...d.data(), id: d.id }));
    }
    if (endpoint.startsWith('/api/holidays')) {
      const q = query(collection(db, 'holidays'));
      const snap = await getDocs(q);
      return snap.docs.map(d => ({ ...d.data(), id: d.id }));
    }
    if (endpoint.startsWith('/api/positions')) {
      const snap = await getDocs(collection(db, 'positions'));
      return snap.docs.map(d => ({ ...d.data(), id: d.id }));
    }
    if (endpoint.startsWith('/api/staff')) {
      const snap = await getDocs(collection(db, 'staff'));
      return snap.docs.map(d => ({ ...d.data(), id: d.id }));
    }
    if (endpoint.startsWith('/api/rosters')) {
      const snap = await getDocs(collection(db, 'rosters'));
      return snap.docs.map(d => ({ ...d.data(), id: d.id }));
    }
    if (endpoint.startsWith('/api/market/history')) {
      return []; // Implement if needed
    }
    if (endpoint.startsWith('/api/market')) {
      const q = query(collection(db, 'shift_requests'), where('status', '==', 'PENDING'));
      const snap = await getDocs(q);
      return snap.docs.map(d => ({ ...d.data(), id: d.id }));
    }
    if (endpoint.startsWith('/api/logs')) {
      const q = query(collection(db, 'activity_logs'), orderBy('created_at', 'desc'));
      const snap = await getDocs(q);
      return snap.docs.map(d => ({ ...d.data(), id: d.id }));
    }
    return [];
  },

  async post(endpoint, data) {
    if (endpoint === '/api/auth/register') {
      try {
        const userCredential = await createUserWithEmailAndPassword(firebaseAuth, data.email, data.password);
        await setDoc(doc(db, 'users', userCredential.user.uid), {
          email: data.email,
          is_admin: false, // Default to false for regular registrations
          staff_id: data.staff_id || null
        });
        return { success: true };
      } catch (error) {
        throw new Error(error.message || 'Registration failed');
      }
    }
    if (endpoint === '/api/shifts') {
      const dataClone = { ...data }
      delete dataClone.id
      const docRef = await addDoc(collection(db, 'shift_types'), { ...dataClone, created_at: new Date().toISOString() });
      return { ...dataClone, id: docRef.id };
    }
    if (endpoint === '/api/holidays') {
      const dataClone = { ...data }
      delete dataClone.id
      const docRef = await addDoc(collection(db, 'holidays'), dataClone);
      return { ...dataClone, id: docRef.id };
    }
    if (endpoint === '/api/positions') {
      const dataClone = { ...data }
      delete dataClone.id
      const docRef = await addDoc(collection(db, 'positions'), dataClone);
      return { ...dataClone, id: docRef.id };
    }
    if (endpoint === '/api/staff') {
      const dataClone = { ...data }
      delete dataClone.id
      const docRef = await addDoc(collection(db, 'staff'), dataClone);
      return { ...dataClone, id: docRef.id };
    }
    if (endpoint === '/api/rosters/clear') {
      const { month } = data; // e.g. '2026-06'
      const rosterSnap = await getDocs(collection(db, 'rosters'));
      const existingRosters = rosterSnap.docs.filter(d => d.data().shift_date.startsWith(month));
      const batch = writeBatch(db);
      existingRosters.forEach(d => batch.delete(d.ref));
      await batch.commit();
      return { success: true, message: 'Cleared successfully' };
    }
    if (endpoint === '/api/rosters/auto-generate') {
      const { month } = data; // e.g. '2026-06'
      
      // 1. Fetch data
      const staffSnap = await getDocs(collection(db, 'staff'));
      const activeStaff = staffSnap.docs
        .map(d => ({ ...d.data(), id: d.id }))
        .filter(s => {
          if (!s.is_active) return false;
          // Filter out staff if the target month is in their do_not_schedule_months array
          if (s.do_not_schedule_months && Array.isArray(s.do_not_schedule_months)) {
            if (s.do_not_schedule_months.includes(month)) return false;
          }
          // Filter out staff if they have skip_auto_roster flag
          if (s.skip_auto_roster) return false;
          return true;
        })
        .sort((a, b) => (a.seniority_order || 999) - (b.seniority_order || 999));
        
      const shiftSnap = await getDocs(collection(db, 'shift_types'));
      const activeShifts = shiftSnap.docs
        .map(d => ({ ...d.data(), id: d.id }))
        .filter(s => s.is_active);
        
      const holidaySnap = await getDocs(collection(db, 'holidays'));
      const activeHolidays = holidaySnap.docs.map(d => d.data().date);
        
      // 2. Delete existing AI-generated rosters for this month, keep manual ones
      const rosterSnap = await getDocs(collection(db, 'rosters'));
      const existingRosters = rosterSnap.docs.filter(d => d.data().shift_date.startsWith(month));
      
      const batch = writeBatch(db);
      
      const aiRosters = existingRosters.filter(d => d.data().created_by === 'ai-auto');
      const manualRosters = existingRosters.filter(d => d.data().created_by !== 'ai-auto');
      
      aiRosters.forEach(d => batch.delete(d.ref));
      
      // 3. Generate new rosters
      const [y, m] = month.split('-');
      const daysInMonth = new Date(parseInt(y), parseInt(m), 0).getDate();
      
      const assignments = {};
      activeStaff.forEach(s => assignments[s.id] = []);
      
      // Pre-fill with manual rosters so AI respects them
      manualRosters.forEach(d => {
        const r = { ...d.data(), id: d.id };
        if (assignments[r.staff_id]) {
            assignments[r.staff_id].push(r);
        }
      });
      
      const getCategory = (staff) => {
        const title = staff.position_title || '';
        const role = staff.role || '';
        if (title.includes('จพง') || role === 'Assistant') return 'Assistant';
        if (title.includes('เภสัช') || role === 'Pharmacist') return 'Pharmacist';
        if (title.includes('พนักงานบริการ')) return 'Service';
        return 'Other';
      };

      const getStaffHours = (staffId) => {
        return assignments[staffId].reduce((sum, r) => {
          const s = activeShifts.find(x => x.id === r.shift_id);
          return sum + (s ? s.duration_hours || 0 : 0);
        }, 0);
      };

      const getEligible = (shiftCode, category, dateStr, isWeekend, yesterdaysNStaff) => {
        const shiftObj = activeShifts.find(s => s.code === shiftCode);
        if (!shiftObj) return [];
        return activeStaff.filter(staff => {
           // Category match
           if (category) {
             if (category === 'AssistantOrOther') {
               const cat = getCategory(staff);
               if (cat !== 'Assistant' && cat !== 'Other') return false;
             } else {
               if (getCategory(staff) !== category) return false;
             }
           }
           
           // Allowed shifts constraint
           if (staff.allowed_shifts && Array.isArray(staff.allowed_shifts) && staff.allowed_shifts.length > 0) {
             const allowedIds = [...staff.allowed_shifts];
             // Auto-inherit mo and MI permissions if M is allowed (for newly created shifts)
             const mShift = activeShifts.find(s => s.code === 'M');
             if (mShift && allowedIds.includes(mShift.id)) {
                const moShift = activeShifts.find(s => s.code === 'mo');
                const MIShift = activeShifts.find(s => s.code === 'MI');
                if (moShift && !allowedIds.includes(moShift.id)) allowedIds.push(moShift.id);
                if (MIShift && !allowedIds.includes(MIShift.id)) allowedIds.push(MIShift.id);
             }
             if (!allowedIds.includes(shiftObj.id)) return false;
           }
           
           // Max 1 shift per day constraint (or 2 if Morning + Evening)
           const shiftsToday = assignments[staff.id].filter(r => r.shift_date === dateStr);
           if (shiftsToday.length >= 2) return false;
           
           const morningCodes = ['M', 'mo', 'MI'];
           const eveningCodes = ['E'];
           
           if (shiftsToday.length === 1) {
              const existingShiftCode = activeShifts.find(s => s.id === shiftsToday[0].shift_id)?.code;
              
              if (existingShiftCode === 'OFF' || existingShiftCode === 'L') return false;
              
              const isMorning = morningCodes.includes(shiftCode);
              const isEvening = eveningCodes.includes(shiftCode);
              const hasMorning = morningCodes.includes(existingShiftCode);
              const hasEvening = eveningCodes.includes(existingShiftCode);
              
              // Only allow double shift if one is Morning and the other is Evening
              if (!((isMorning && hasEvening) || (isEvening && hasMorning))) {
                  return false;
              }
           }
           
           // N -> M violation constraint
           if (morningCodes.includes(shiftCode) && yesterdaysNStaff.includes(staff.id)) return false;
           
           // Weekend Only constraint
           if (staff.weekend_only && !isWeekend) return false;
           
           return true;
        }).sort((a, b) => {
           const hoursA = getStaffHours(a.id);
           const hoursB = getStaffHours(b.id);
           const hoursDiff = hoursA - hoursB;
           
           // If total hours are close (within 1 shift difference), prioritize balancing the SPECIFIC shift type
           if (Math.abs(hoursDiff) <= 8) {
              const countA = assignments[a.id].filter(r => r.shift_id === shiftObj.id).length;
              const countB = assignments[b.id].filter(r => r.shift_id === shiftObj.id).length;
              if (countA !== countB) {
                 return countA - countB;
              }
           }

           if (hoursDiff !== 0) return hoursDiff;
           return Math.random() - 0.5; // Random tie-breaker
        });
      };

      const assignStaff = (eligibleList, shiftCode, dateStr) => {
        if (eligibleList.length > 0) {
          const picked = eligibleList[0];
          const shiftObj = activeShifts.find(s => s.code === shiftCode);
          assignments[picked.id].push({
            shift_date: dateStr,
            shift_id: shiftObj.id
          });
          batch.set(doc(collection(db, 'rosters')), {
            staff_id: picked.id,
            shift_date: dateStr,
            shift_id: shiftObj.id,
            created_by: 'ai-auto'
          });
        }
      };

      for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${month}-${String(day).padStart(2, '0')}`;
        const prevDateStr = day > 1 ? `${month}-${String(day - 1).padStart(2, '0')}` : null;
        
        const dateObj = new Date(parseInt(y), parseInt(m) - 1, day);
        const dayOfWeek = dateObj.getDay(); // 0 = Sun, 6 = Sat
        const isWeekend = dayOfWeek === 0 || dayOfWeek === 6 || activeHolidays.includes(dateStr);
        
        // Find N shift from yesterday to prevent N -> M
        let yesterdaysNStaff = [];
        if (prevDateStr) {
          const nShift = activeShifts.find(s => s.code === 'N');
          if (nShift) {
             Object.keys(assignments).forEach(staffId => {
                if (assignments[staffId].some(r => r.shift_date === prevDateStr && r.shift_id === nShift.id)) {
                  yesterdaysNStaff.push(staffId);
                }
             });
          }
        }
        
        if (isWeekend) {
           // --- Weekend Rules ---
           const moCode = activeShifts.some(s => s.code === 'mo') ? 'mo' : 'M';
           const MICode = activeShifts.some(s => s.code === 'MI') ? 'MI' : 'M';
           
           // M shift: 2 Pharmacists (OPD/IPD), 2 Assistants/Others (OPD/IPD), 1 Service
           assignStaff(getEligible(moCode, 'Pharmacist', dateStr, isWeekend, yesterdaysNStaff), moCode, dateStr);
           assignStaff(getEligible(MICode, 'Pharmacist', dateStr, isWeekend, yesterdaysNStaff), MICode, dateStr);
           
           assignStaff(getEligible(moCode, 'AssistantOrOther', dateStr, isWeekend, yesterdaysNStaff), moCode, dateStr);
           assignStaff(getEligible(MICode, 'AssistantOrOther', dateStr, isWeekend, yesterdaysNStaff), MICode, dateStr);
           
           assignStaff(getEligible('M', 'Service', dateStr, isWeekend, yesterdaysNStaff), 'M', dateStr);
           
           // E shift: 1 Pharmacist, 1 Assistant/Other
           assignStaff(getEligible('E', 'Pharmacist', dateStr, isWeekend, yesterdaysNStaff), 'E', dateStr);
           assignStaff(getEligible('E', 'AssistantOrOther', dateStr, isWeekend, yesterdaysNStaff), 'E', dateStr);
           
           // N shift: 1 Person
           assignStaff(getEligible('N', null, dateStr, isWeekend, yesterdaysNStaff), 'N', dateStr);
           
        } else {
           // --- Weekday Rules ---
           // No M shift
           
           // E shift: 1 Pharmacist, 1 Assistant/Other
           assignStaff(getEligible('E', 'Pharmacist', dateStr, isWeekend, yesterdaysNStaff), 'E', dateStr);
           assignStaff(getEligible('E', 'AssistantOrOther', dateStr, isWeekend, yesterdaysNStaff), 'E', dateStr);
           
           // x shift (Extra 4 hrs): 1 Person
           assignStaff(getEligible('x', null, dateStr, isWeekend, yesterdaysNStaff), 'x', dateStr);
           
           // N shift: 1 Person
           assignStaff(getEligible('N', null, dateStr, isWeekend, yesterdaysNStaff), 'N', dateStr);
        }
      }
      
      await batch.commit();
      return { success: true, message: 'Auto-generated successfully' };
    }

    if (endpoint === '/api/rosters') {
      const { staff_id, shift_date, shift_ids } = data;
      const batch = writeBatch(db);
      
      const q = query(collection(db, 'rosters'), where('staff_id', '==', staff_id), where('shift_date', '==', shift_date));
      const snap = await getDocs(q);
      snap.forEach(d => batch.delete(d.ref));
      
      if (shift_ids && shift_ids.length > 0) {
        shift_ids.forEach(shift_id => {
          const newRef = doc(collection(db, 'rosters'));
          batch.set(newRef, { staff_id, shift_date, shift_id, created_by: auth.getSession()?.user?.id || 'admin' });
        });
      }
      await batch.commit();
      return { success: true };
    }

    if (endpoint === '/api/logs') {
      await addDoc(collection(db, 'activity_logs'), { ...data, user_id: auth.getSession()?.user?.id || 'admin', created_at: new Date().toISOString() });
      return { success: true };
    }
    
    if (endpoint === '/api/market/offer') {
      const docRef = await addDoc(collection(db, 'shift_requests'), { type: 'SELL', status: 'PENDING', ...data, created_at: new Date().toISOString() });
      return { id: docRef.id, ...data };
    }
    
    // Simplistic handling for other market endpoints (claim, swap)
    return { success: true };
  },

  async put(endpoint, data) {
    const parts = endpoint.split('/');
    const id = parts[parts.length - 1];
    let col = '';
    if (endpoint.includes('/api/shifts/')) col = 'shift_types';
    if (endpoint.includes('/api/positions/')) col = 'positions';
    if (endpoint.includes('/api/staff/')) col = 'staff';
    
    if (col && id) {
      const dataClone = { ...data }
      delete dataClone.id
      await updateDoc(doc(db, col, id), dataClone);
      return { ...dataClone, id };
    }
    return {};
  },

  async delete(endpoint, data) {
    if (endpoint === '/api/rosters') {
      const { staff_id, shift_date } = data || {};
      if (staff_id && shift_date) {
        const q = query(collection(db, 'rosters'), where('staff_id', '==', staff_id), where('shift_date', '==', shift_date));
        const snap = await getDocs(q);
        const batch = writeBatch(db);
        snap.forEach(d => batch.delete(d.ref));
        await batch.commit();
        return { success: true };
      }
    }

    const parts = endpoint.split('/');
    const id = parts[parts.length - 1];
    let col = '';
    if (endpoint.includes('/api/shifts/')) col = 'shift_types';
    if (endpoint.includes('/api/holidays/')) col = 'holidays';
    if (endpoint.includes('/api/positions/')) col = 'positions';
    if (endpoint.includes('/api/staff/')) col = 'staff';
    
    if (col && id) {
      await deleteDoc(doc(db, col, id));
      return { success: true };
    }
    return {};
  }
};
