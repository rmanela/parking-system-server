import express from 'express';
import { finishParkingAndPay } from '../controllers/ParkingSessionController';

const router = express.Router();

// POST /api/payments/finish-parking
router.post('/finish-parking', finishParkingAndPay);

export default router;
