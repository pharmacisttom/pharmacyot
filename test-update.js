import { api } from './src/lib/apiClient.js';
import { db } from './src/lib/firebase.js';
import { collection, getDocs } from 'firebase/firestore';

async function testUpdate() {
  try {
    const snap = await getDocs(collection(db, 'staff'));
    const tom = snap.docs.find(d => d.data().employee_code === '3560100974171' || d.data().first_name === 'ภก.จัตพล');
    
    if (tom) {
      console.log('Found Tom:', tom.id, tom.data());
      
      const updateData = { ...tom.data(), employee_code: '3' };
      // Remove undefined
      for (const k in updateData) {
        if (updateData[k] === undefined) delete updateData[k];
      }
      
      console.log('Attempting update with:', updateData);
      await api.put(`/api/staff/${tom.id}`, updateData);
      console.log('Update success!');
    } else {
      console.log('Tom not found');
    }
  } catch (err) {
    console.error('Update failed:', err);
  }
}

testUpdate().then(() => setTimeout(() => process.exit(0), 1500));
