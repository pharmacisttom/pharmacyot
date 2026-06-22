import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, updateDoc, doc, query, where } from "firebase/firestore";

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

async function updateCode() {
  try {
    const snap = await getDocs(collection(db, "staff"));
    let found = false;
    for (const d of snap.docs) {
      if (d.data().employee_code === '3560100974171') {
        found = true;
        console.log(`Found Tom! ID: ${d.id}`);
        await updateDoc(doc(db, "staff", d.id), {
          employee_code: '3'
        });
        console.log(`Updated successfully to 3!`);
      }
    }
    if (!found) {
      console.log('Tom not found. Existing codes:');
      snap.forEach(d => console.log(d.data().employee_code));
    }
  } catch (e) {
    console.error(e);
  }
}

updateCode().then(() => setTimeout(() => process.exit(0), 1000));
