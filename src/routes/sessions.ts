import express from 'express';
import { ParkingSessionController } from '../controllers/ParkingSessionController';
import { authenticateUser } from '../middleware/auth';

const router = express.Router();

// מחיקת חניה
/**
 * DELETE /api/sessions/:sessionId
 * מחיקת חניית משתמש
 */
router.delete('/:sessionId', authenticateUser, (req, res) => getSessionController().deleteSession(req, res));

// יצירת instance של Controller רק כשצריך (lazy loading)
const getSessionController = () => new ParkingSessionController();

/**
 * התחלת סשן חניה חדש
 * POST /api/sessions/start
 * דורש אימות
 */
router.post('/start', authenticateUser, (req, res) => getSessionController().startSession(req, res));

/**
 * קבלת חניה פעילה
 * GET /api/sessions/active
 * דורש אימות
 */
router.get('/active', authenticateUser, (req, res) => getSessionController().getActiveSession(req, res));

/**
 * קבלת היסטוריית חניות
 * GET /api/sessions/history?limit=10
 * דורש אימות
 */
router.get('/history', authenticateUser, (req, res) => getSessionController().getHistory(req, res));

/**
 * קבלת סשן ספציפי
 * GET /api/sessions/:sessionId
 * דורש אימות
 */
router.get('/:sessionId', authenticateUser, (req, res) => getSessionController().getSession(req, res));

/**
 * עדכון זמן סיום מתוכנן
 * PUT /api/sessions/:sessionId
 * דורש אימות
 */
router.put('/:sessionId', authenticateUser, (req, res) => getSessionController().updateSession(req, res));

/**
 * סיום סשן חניה
 * PUT /api/sessions/:sessionId/end
 * דורש אימות
 */
router.put('/:sessionId/end', authenticateUser, (req, res) => getSessionController().endSession(req, res));

export default router;
