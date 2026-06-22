import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, deleteDoc, doc, setDoc } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCAyWMhsutPhCUIQCOnA4cRbv-QLNlRqz8",
  authDomain: "pharmacyot-790ac.firebaseapp.com",
  projectId: "pharmacyot-790ac",
  storageBucket: "pharmacyot-790ac.firebasestorage.app",
  messagingSenderId: "109278227471",
  appId: "1:109278227471:web:b7610c751432998fbf877a"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function clearAndSeed() {
  const collectionsToClear = [
    'staff', 'rosters', 'shift_types', 'holidays', 'positions', 'shift_requests', 'activity_logs'
  ];

  for (const colName of collectionsToClear) {
    console.log(`Clearing collection: ${colName}...`);
    const q = collection(db, colName);
    const snap = await getDocs(q);
    for (const d of snap.docs) {
      await deleteDoc(d.ref);
    }
  }

  console.log('Seeding shift_types from ex.jpg template...');
  const shifts = [
    { code: 'M', name: 'เวรเช้า (Morning)', start_time: '07:00:00', end_time: '15:00:00', duration_hours: 8, color_bg: 'bg-orange-50', color_text: 'text-orange-600', is_active: true },
    { code: 'E', name: 'เวรบ่าย (Evening)', start_time: '15:00:00', end_time: '23:00:00', duration_hours: 8, color_bg: 'bg-blue-50', color_text: 'text-blue-600', is_active: true },
    { code: 'N', name: 'เวรดึก (Night)', start_time: '23:00:00', end_time: '07:00:00', duration_hours: 8, color_bg: 'bg-purple-50', color_text: 'text-purple-600', is_active: true },
    { code: 'OFF', name: 'วันหยุดประจำสัปดาห์ (Off Duty)', start_time: null, end_time: null, duration_hours: 0, color_bg: 'bg-slate-50', color_text: 'text-slate-600', is_active: true },
    { code: 'L', name: 'วันลาหยุดงาน (Leave)', start_time: null, end_time: null, duration_hours: 0, color_bg: 'bg-rose-50', color_text: 'text-rose-600', is_active: true }
  ];

  for (const s of shifts) {
    await setDoc(doc(db, 'shift_types', s.code), s);
  }

  console.log('Done clearing and seeding!');
  process.exit(0);
}

clearAndSeed().catch(console.error);
