async function test() {
  try {
    // login
    const loginRes = await fetch('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@example.com', password: 'admin' })
    });
    const loginData = await loginRes.json();
    const token = loginData.session.access_token;

    // GET positions
    const getRes = await fetch('http://localhost:3000/api/positions', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const positions = await getRes.json();

    if (positions.length > 0) {
      const pos = positions[0];
      // PUT position without auth
      const putRes = await fetch(`http://localhost:3000/api/positions/${pos.id}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          title: pos.title,
          rate_8hr: 700,
          rate_4hr: 350
        })
      });
      console.log("PUT status:", putRes.status);
      const text = await putRes.text();
      console.log("PUT response:", text);
    }
  } catch (err) {
    console.error("Test error:", err);
  }
}
test();
