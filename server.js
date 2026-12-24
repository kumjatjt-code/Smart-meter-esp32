const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
// เผื่ออนาคตมีไฟล์ CSS/JS หรือรูปภาพเพิ่มเติมในโฟลเดอร์เดียวกัน
app.use(express.static(__dirname));

// ตัวแปรเก็บค่าล่าสุด (เก็บใน Memory)
let latestData = {
  voltage: 0,
  current: 0,
  power: 0,
  energy: 0,
  frequency: 0,
  pf: 0,
  ssid: "-",
  updatedAt: "ยังไม่มีข้อมูล",
  lastTimestamp: 0 // ใช้เช็กว่าบอร์ดยังส่งข้อมูลอยู่หรือไม่
};

// -------------------------------------------------------------
// 1. Route สำหรับให้ ESP32 ส่งข้อมูลเข้ามา (HTTP POST)
// -------------------------------------------------------------
app.post('/api/data', (req, res) => {
  const { voltage, current, power, energy, frequency, pf, ssid } = req.body;

  // ตรวจสอบว่ามีข้อมูลส่งมาจริงหรือไม่
  if (voltage === undefined || current === undefined) {
    return res.status(400).json({ status: 'error', message: 'Invalid sensor data' });
  }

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

  console.log(`[PZEM] ${latestData.updatedAt} | ${latestData.voltage}V | ${latestData.current}A | ${latestData.power}W | WiFi: ${latestData.ssid}`);
  res.status(200).json({ status: 'ok', message: 'Data saved' });
});

// -------------------------------------------------------------
// 2. Route สำหรับให้หน้าเว็บดึงข้อมูลไปแสดงผล (HTTP GET)
// -------------------------------------------------------------
app.get('/api/data', (req, res) => {
  // เช็กว่าบอร์ดส่งข้อมูลล่าสุดเกิน 20 วินาทีหรือไม่
  const isOnline = latestData.lastTimestamp > 0 && (Date.now() - latestData.lastTimestamp) < 20000;

  res.json({
    ...latestData,
    isOnline
  });
});

// -------------------------------------------------------------
// 3. หน้าเว็บหลัก (ส่งไฟล์ index.html)
// -------------------------------------------------------------
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Health Check Endpoint สำหรับ Render
app.get('/health', (req, res) => {
  res.status(200).send('OK');
});

// เริ่มรัน Server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
