const fetch = require('node-fetch'); // wait, fetch is built-in in node 18+

async function testPut() {
  try {
    const res = await fetch('http://localhost:3000/api/positions', {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' }
    });
    console.log("GET status:", res.status);
    const data = await res.json();
    console.log("GET data:", data);

    if (data.length > 0) {
      // test PUT
      const pos = data[0];
      const putRes = await fetch(`http://localhost:3000/api/positions/${pos.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: pos.title,
          rate_8hr: 720,
          rate_4hr: 360
        })
      });
      console.log("PUT status:", putRes.status);
      const putText = await putRes.text();
      console.log("PUT response:", putText);
    }
  } catch (e) {
    console.error("Fetch error:", e.message);
  }
}

testPut();
