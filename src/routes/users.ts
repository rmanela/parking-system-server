import express from 'express';
import { UserController } from '../controllers/UserController';
import { authenticateUser } from '../middleware/auth';

const router = express.Router();
// עדכון פרטי אשראי
/**
 * PUT /api/users/me/credit-card
 * עדכון פרטי כרטיס אשראי של המשתמש
 */
router.put('/me/credit-card', authenticateUser, (req, res) => getUserController().updateCreditCard(req, res));

// יצירת instance של Controller רק כשצריך (lazy loading)
const getUserController = () => new UserController();

// ==================== User Profile Routes ====================

/**
 * קבלת פרטי המשתמש המחובר
 * GET /api/users/me
 * דורש אימות
 */
router.get('/me', authenticateUser, (req, res) => getUserController().getProfile(req, res));

/**
 * יצירת משתמש חדש
 * POST /api/users
 * דורש אימות
 */
router.post('/', authenticateUser, (req, res) => getUserController().createUser(req, res));

/**
 * עדכון פרטי משתמש
 * PUT /api/users/me
 * דורש אימות
 */
router.put('/me', authenticateUser, (req, res) => getUserController().updateProfile(req, res));

// ==================== Vehicle Routes ====================

/**
 * קבלת כל הרכבים של המשתמש
 * GET /api/users/me/vehicles
 * דורש אימות
 */
router.get('/me/vehicles', authenticateUser, (req, res) => getUserController().getVehicles(req, res));

/**
 * קבלת רכב ברירת מחדל
 * GET /api/users/me/vehicles/default
 * דורש אימות
 */
router.get('/me/vehicles/default', authenticateUser, (req, res) => getUserController().getDefaultVehicle(req, res));

/**
 * הוספת רכב חדש
 * POST /api/users/me/vehicles
 * דורש אימות
 */
router.post('/me/vehicles', authenticateUser, (req, res) => getUserController().addVehicle(req, res));

/**
 * עדכון רכב
 * PUT /api/users/me/vehicles/:vehicleId
 * דורש אימות
 */
router.put('/me/vehicles/:vehicleId', authenticateUser, (req, res) => getUserController().updateVehicle(req, res));

/**
 * מחיקת רכב
 * DELETE /api/users/me/vehicles/:vehicleId
 * דורש אימות
 */
router.delete('/me/vehicles/:vehicleId', authenticateUser, (req, res) => getUserController().deleteVehicle(req, res));

export default router;
