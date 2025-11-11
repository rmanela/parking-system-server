import express from 'express';
import { UserController } from '../controllers/UserController';

const router = express.Router();

// יצירת instance של Controller רק כשצריך (lazy loading)
const getUserController = () => new UserController();

// ==================== User Profile Routes ====================

/**
 * קבלת פרטי המשתמש המחובר
 * GET /api/users/me
 */
router.get('/me', (req, res) => getUserController().getProfile(req, res));

/**
 * יצירת משתמש חדש
 * POST /api/users
 */
router.post('/', (req, res) => getUserController().createUser(req, res));

/**
 * עדכון פרטי משתמש
 * PUT /api/users/me
 */
router.put('/me', (req, res) => getUserController().updateProfile(req, res));

// ==================== Vehicle Routes ====================

/**
 * קבלת כל הרכבים של המשתמש
 * GET /api/users/me/vehicles
 */
router.get('/me/vehicles', (req, res) => getUserController().getVehicles(req, res));

/**
 * קבלת רכב ברירת מחדל
 * GET /api/users/me/vehicles/default
 */
router.get('/me/vehicles/default', (req, res) => getUserController().getDefaultVehicle(req, res));

/**
 * הוספת רכב חדש
 * POST /api/users/me/vehicles
 */
router.post('/me/vehicles', (req, res) => getUserController().addVehicle(req, res));

/**
 * עדכון רכב
 * PUT /api/users/me/vehicles/:vehicleId
 */
router.put('/me/vehicles/:vehicleId', (req, res) => getUserController().updateVehicle(req, res));

/**
 * מחיקת רכב
 * DELETE /api/users/me/vehicles/:vehicleId
 */
router.delete('/me/vehicles/:vehicleId', (req, res) => getUserController().deleteVehicle(req, res));

export default router;
