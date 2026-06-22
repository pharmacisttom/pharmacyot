import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";
import dotenv from "dotenv";
dotenv.config();

const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: "pharmacyot-790ac.firebaseapp.com",
  projectId: "pharmacyot-790ac",
  storageBucket: "pharmacyot-790ac.firebasestorage.app",
  messagingSenderId: "542368731974",
  appId: "1:542368731974:web:123bb0d91d09e5ee9359e2",
  measurementId: "G-6S3XXL0M5J"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function checkShifts() {
  const snap = await getDocs(collection(db, 'shift_types'));
  snap.forEach(doc => console.log(doc.id, doc.data()));
  process.exit(0);
}
checkShifts();
