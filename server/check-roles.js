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

async function checkRoles() {
  const snap = await getDocs(collection(db, 'staff'));
  const roles = new Set();
  const positions = new Set();
  snap.forEach(doc => {
    const data = doc.data();
    roles.add(data.role);
    positions.add(data.position_title);
  });
  console.log("Roles:", Array.from(roles));
  console.log("Positions:", Array.from(positions));
  process.exit(0);
}
checkRoles();
