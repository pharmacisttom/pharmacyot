import { initializeApp } from "firebase/app";
import { getFirestore, getDoc, doc } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCAyWMhsutPhCUIQCOnA4cRbv-QLNlRqz8",
  authDomain: "pharmacyot-790ac.firebaseapp.com",
  projectId: "pharmacyot-790ac",
  storageBucket: "pharmacyot-790ac.firebasestorage.app",
  messagingSenderId: "109278227471",
  appId: "1:109278227471:web:b7610c751432998fbf877a",
  measurementId: "G-L4FJD2M569"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function checkTom() {
  try {
    const docSnap = await getDoc(doc(db, "staff", "IrNDEwrUNgjcb2h5oD4N"));
    console.log(docSnap.data());
  } catch (e) {
    console.error(e);
  }
}

checkTom().then(() => setTimeout(() => process.exit(0), 1000));
