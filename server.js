const express = require('express');
const cors = require('cors');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// เชื่อมต่อ Supabase จาก Environment Variables บน Render
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

// 1. รับข้อมูลจาก ESP32 แล้วบันทึกลง Supabase
app.post('/api/data', async (req, res) => {
  const { voltage, current, power, energy, frequency, pf, ssid } = req.body;

  if (voltage === undefined || current === undefined) {
    return res.status(400).json({ status: 'error', message: 'Invalid sensor data' });
  }

  const row = {
    voltage: Number(voltage) || 0,
    current: Number(current) || 0,
    power: Number(power) || 0,
    energy: Number(energy) || 0,
    frequency: Number(frequency) || 0,
    pf: Number(pf) || 0,
    ssid: ssid || "-"
  };

  const { error } = await supabase.from('pzem_logs').insert([row]);
  if (error) {
    console.error('[Supabase Insert Error]', error.message);
    return res.status(500).json({ status: 'error', message: error.message });
  }

  console.log(`[PZEM] Saved: ${row.voltage}V | ${row.current}A | ${row.power}W | WiFi: ${row.ssid}`);
  res.status(200).json({ status: 'ok', message: 'Data saved to Supabase' });
});

// 2. ส่งข้อมูลล่าสุด + ประวัติย้อนหลัง 50 ค่า ให้หน้าเว็บ
app.get('/api/data', async (req, res) => {
  const { data, error } = await supabase
    .from('pzem_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) {
    console.error('[Supabase Select Error]', error.message);
    return res.status(500).json({ status: 'error', message: error.message });
  }

  if (!data || data.length === 0) {
    return res.json({
      voltage: 0, current: 0, power: 0, energy: 0, frequency: 0, pf: 0,
      ssid: "-", updatedAt: "ยังไม่มีข้อมูล", isOnline: false, history: []
    });
  }

  const latest = data[0];
  const lastTime = new Date(latest.created_at).getTime();
  const isOnline = (Date.now() - lastTime) < 20000;

  const history = [...data].reverse().map(item => ({
    time: new Date(item.created_at).toLocaleTimeString('th-TH', {
      timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit', second: '2-digit'
    }),
    voltage: item.voltage,
    current: item.current,
    power: item.power
  }));

  res.json({
    voltage: latest.voltage,
    current: latest.current,
    power: latest.power,
    energy: latest.energy,
    frequency: latest.frequency,
    pf: latest.pf,
    ssid: latest.ssid,
    updatedAt: new Date(latest.created_at).toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' }),
    isOnline,
    history
  });
});

// 3. ล้างข้อมูลทั้งหมดในตาราง Supabase (ปุ่ม Reset)
app.post('/api/reset', async (req, res) => {
  const { error } = await supabase.from('pzem_logs').delete().neq('id', 0);
  if (error) {
    return res.status(500).json({ status: 'error', message: error.message });
  }
  console.log('[PZEM] ล้างข้อมูลใน Supabase เรียบร้อย');
  res.status(200).json({ status: 'ok', message: 'Data reset successfully' });
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/health', (req, res) => {
  res.status(200).send('OK');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
