import { initializeApp } from "firebase/app";
import { getFirestore, doc, updateDoc } from "firebase/firestore";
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

async function fixShift() {
  const docRef = doc(db, 'shift_types', 'ryuN1H0KThMfne2C1F0V');
  await updateDoc(docRef, {
    is_active: true,
    name: 'เวรเสริม 4 ชั่วโมง',
    id: null
  });
  console.log("Updated shift");
  process.exit(0);
}
fixShift();
