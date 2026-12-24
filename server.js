const express = require('express');
const cors = require('cors');
const app = express();

app.use(cors());
app.use(express.json());

// ตัวแปรเก็บค่าล่าสุด (เก็บใน Memory)
let latestData = {
  voltage: 0,
  current: 0,
  power: 0,
  energy: 0,
  frequency: 0,
  pf: 0,
  updatedAt: "ยังไม่มีข้อมูล"
};

// Route สำหรับให้ ESP32 ส่งข้อมูลเข้ามา (POST)
app.post('/api/data', (req, res) => {
  latestData = {
    voltage: req.body.voltage,
    current: req.body.current,
    power: req.body.power,
    energy: req.body.energy,
    frequency: req.body.frequency,
    pf: req.body.pf,
    updatedAt: new Date().toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' })
  };
  console.log('Data received:', latestData);
  res.json({ status: 'ok', message: 'Data saved' });
});

// Route สำหรับดึงข้อมูลไปแสดงผล (GET)
app.get('/api/data', (req, res) => {
  res.json(latestData);
});

// หน้าเว็บ Dashboard อย่างง่าย
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="th">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>PZEM-004T Power Monitor</title>
      <style>
        body { font-family: sans-serif; text-align: center; background: #f4f4f9; padding: 20px; }
        .card { background: white; padding: 20px; border-radius: 10px; max-width: 400px; margin: auto; box-shadow: 0 4px 8px rgba(0,0,0,0.1); }
        .value { font-size: 1.5em; font-weight: bold; color: #007bff; }
        p { font-size: 1.1em; border-bottom: 1px solid #eee; padding-bottom: 8px; }
      </style>
    </head>
    <body>
      <div class="card">
        <h2>⚡ PZEM-004T Monitor</h2>
        <p>Voltage: <span class="value" id="v">0</span> V</p>
        <p>Current: <span class="value" id="c">0</span> A</p>
        <p>Power: <span class="value" id="p">0</span> W</p>
        <p>Energy: <span class="value" id="e">0</span> kWh</p>
        <p>Frequency: <span class="value" id="f">0</span> Hz</p>
        <p>PF: <span class="value" id="pf">0</span></p>
        <small>อัปเดตล่าสุด: <span id="time">-</span></small>
      </div>
      <script>
        async function fetchData() {
          const res = await fetch('/api/data');
          const data = await res.json();
          document.getElementById('v').innerText = data.voltage;
          document.getElementById('c').innerText = data.current;
          document.getElementById('p').innerText = data.power;
          document.getElementById('e').innerText = data.energy;
          document.getElementById('f').innerText = data.frequency;
          document.getElementById('pf').innerText = data.pf;
          document.getElementById('time').innerText = data.updatedAt;
        }
        setInterval(fetchData, 2000); // ดึงข้อมูลใหม่ทุก 2 วินาที
        fetchData();
      </script>
    </body>
    </html>
  `);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(\`Server running on port \${PORT}\`));
