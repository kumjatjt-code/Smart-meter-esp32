const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const MAX_HISTORY = 30; // เก็บประวัติย้อนหลัง 30 ค่าสำหรับวาดกราฟ

// ค่าเริ่มต้น
function createDefaultData() {
  return {
    voltage: 0,
    current: 0,
    power: 0,
    energy: 0,
    frequency: 0,
    pf: 0,
    ssid: "-",
    updatedAt: "ยังไม่มีข้อมูล",
    lastTimestamp: 0
  };
}

let latestData = createDefaultData();
let history = []; // เก็บประวัติสำหรับกราฟ

// 1. รับข้อมูลจาก ESP32 (HTTP POST)
app.post('/api/data', (req, res) => {
  const { voltage, current, power, energy, frequency, pf, ssid } = req.body;

  if (voltage === undefined || current === undefined) {
    return res.status(400).json({ status: 'error', message: 'Invalid sensor data' });
  }

  const nowStr = new Date().toLocaleTimeString('th-TH', {
    timeZone: 'Asia/Bangkok',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });

  latestData = {
    voltage: Number(voltage) || 0,
    current: Number(current) || 0,
    power: Number(power) || 0,
    energy: Number(energy) || 0,
    frequency: Number(frequency) || 0,
    pf: Number(pf) || 0,
    ssid: ssid || "-",
    updatedAt: new Date().toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' }),
    lastTimestamp: Date.now()
  };

  // บันทึกลงประวัติกราฟ
  history.push({
    time: nowStr,
    voltage: latestData.voltage,
    current: latestData.current,
    power: latestData.power
  });
  if (history.length > MAX_HISTORY) {
    history.shift();
  }

  console.log(`[PZEM] ${latestData.updatedAt} | ${latestData.voltage}V | ${latestData.current}A | ${latestData.power}W | WiFi: ${latestData.ssid}`);
  res.status(200).json({ status: 'ok', message: 'Data saved' });
});

// 2. ส่งข้อมูลล่าสุด + ประวัติกราฟ ให้หน้าเว็บ (HTTP GET)
app.get('/api/data', (req, res) => {
  const isOnline = latestData.lastTimestamp > 0 && (Date.now() - latestData.lastTimestamp) < 20000;
  res.json({
    ...latestData,
    isOnline,
    history
  });
});

// 3. ลบ / รีเซ็ตข้อมูลทั้งหมด (HTTP POST)
app.post('/api/reset', (req, res) => {
  latestData = createDefaultData();
  history = [];
  console.log('[PZEM] ข้อมูลและประวัติกราฟถูกรีเซ็ตแล้ว');
  res.status(200).json({ status: 'ok', message: 'Data reset successfully' });
});

// 4. หน้าเว็บหลัก (ส่งไฟล์ index.html)
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Health Check Endpoint สำหรับ Render
app.get('/health', (req, res) => {
  res.status(200).send('OK');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
