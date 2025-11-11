import express from 'express';
import { ParkingSessionController } from '../controllers/ParkingSessionController';

const router = express.Router();

// יצירת instance של Controller רק כשצריך (lazy loading)
const getSessionController = () => new ParkingSessionController();

/**
 * התחלת סשן חניה חדש
 * POST /api/sessions/start
 */
router.post('/start', (req, res) => getSessionController().startSession(req, res));

/**
 * קבלת חניה פעילה
 * GET /api/sessions/active
 */
router.get('/active', (req, res) => getSessionController().getActiveSession(req, res));

/**
 * קבלת היסטוריית חניות
 * GET /api/sessions/history?limit=10
 */
router.get('/history', (req, res) => getSessionController().getHistory(req, res));

/**
 * קבלת סשן ספציפי
 * GET /api/sessions/:sessionId
 */
router.get('/:sessionId', (req, res) => getSessionController().getSession(req, res));

/**
 * עדכון זמן סיום מתוכנן
 * PUT /api/sessions/:sessionId
 */
router.put('/:sessionId', (req, res) => getSessionController().updateSession(req, res));

/**
 * סיום סשן חניה
 * PUT /api/sessions/:sessionId/end
 */
router.put('/:sessionId/end', (req, res) => getSessionController().endSession(req, res));

export default router;
