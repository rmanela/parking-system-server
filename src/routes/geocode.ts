import express from 'express';
const fetch = require('node-fetch');

const router = express.Router();

// Reverse geocoding endpoint
router.get('/reverse', async (req, res) => {
  const { lat, lon } = req.query;
  if (!lat || !lon) {
    return res.status(400).json({ success: false, message: 'lat and lon are required' });
  }
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&accept-language=he`;
    const response = await fetch(url, {
      headers: { 'User-Agent': 'EasyParkApp/1.0 (contact@example.com)' }
    });
    const data = await response.json();
    if (data && data.display_name) {
      res.json({ success: true, address: data.display_name });
    } else {
      res.status(404).json({ success: false, message: 'Address not found' });
    }
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Error fetching address', error: error?.message || String(error) });
  }
});

export default router;
