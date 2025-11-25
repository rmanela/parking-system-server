import { Request, Response } from 'express';
import { DatabaseService } from '../services/DatabaseService';
import { CreateUserRequest, UpdateUserRequest } from '../models/User';
import { CreateVehicleRequest, UpdateVehicleRequest } from '../models/Vehicle';

export class UserController {
        // עדכון פרטי אשראי
        async updateCreditCard(req: any, res: any) {
            try {
                const userId = req.user.uid;
                const { cardNumber, expMonth, expYear, holderName, zeout, phone, mail } = req.body;
                if (!cardNumber || !expMonth || !expYear || !holderName) {
                    return res.status(400).json({ error: 'Missing credit card details' });
                }
                // יצירת טוקן דרך נדרים פלוס
                const { NedarimPlusService } = await import('../services/NedarimPlusService');
                // יש להכניס כאן את מזהה המוסד וה-ApiValid שלך
                const mosad = process.env.NEDARIM_MOSAD || 'YOUR_MOSAD_ID';
                const apiValid = process.env.NEDARIM_API_VALID || 'YOUR_API_VALID';
                let token = null;
                try {
                    const tokenResponse = await NedarimPlusService.createToken({
                        mosad,
                        apiValid,
                        cardNumber,
                        expMonth,
                        expYear,
                        holderName,
                        zeout,
                        phone,
                        mail
                    });
                    console.log('NedarimPlus token response:', tokenResponse);
                    // בדוק כאן את שם השדה האמיתי של הטוקן בתגובה
                    token = tokenResponse?.Token || tokenResponse?.token || null;
                } catch (err) {
                    console.error('NedarimPlus tokenization error:', err);
                }
                // שמירה בטוחה: רק 4 ספרות אחרונות, תוקף, שם בעל הכרטיס, וטוקן
                const last4 = cardNumber.slice(-4);
                await this.dbService.updateUserCreditCard(userId, { last4, expMonth, expYear, holderName, token });
                res.json({ success: true, token });
            } catch (error: any) {
                res.status(500).json({ error: error.message });
            }
        }
    private dbService: DatabaseService;

    constructor() {
        this.dbService = new DatabaseService();
    }

    // ==================== User Profile Methods ====================

    /**
     * קבלת פרופיל המשתמש המחובר
     * GET /api/users/me
     */
    async getProfile(req: Request, res: Response) {
        try {
            const userId = (req as any).user?.uid;
            
            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: 'משתמש לא מאומת'
                });
            }

            const user = await this.dbService.getUser(userId);
            
            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: 'משתמש לא נמצא'
                });
            }

            res.status(200).json({
                success: true,
                data: user
            });
        } catch (error) {
            console.error('Error getting user profile:', error);
            res.status(500).json({
                success: false,
                message: 'שגיאה בקבלת פרטי משתמש',
                error: (error as Error).message
            });
        }
    }

    /**
     * יצירת משתמש חדש (בדרך כלל אחרי הרשמה)
     * POST /api/users
     */
    async createUser(req: Request, res: Response) {
        try {
            const userId = (req as any).user?.uid;
            const userData: CreateUserRequest = req.body;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: 'משתמש לא מאומת'
                });
            }

            // בדיקה אם המשתמש כבר קיים
            const existingUser = await this.dbService.getUser(userId);
            if (existingUser) {
                return res.status(409).json({
                    success: false,
                    message: 'משתמש כבר קיים'
                });
            }

            await this.dbService.createUser(userId, {
                ...userData,
                language: userData.language || 'he'
            });

            res.status(201).json({
                success: true,
                message: 'משתמש נוצר בהצלחה'
            });
        } catch (error) {
            console.error('Error creating user:', error);
            res.status(500).json({
                success: false,
                message: 'שגיאה ביצירת משתמש',
                error: (error as Error).message
            });
        }
    }

    /**
     * עדכון פרטי משתמש
     * PUT /api/users/me
     */
    async updateProfile(req: Request, res: Response) {
        try {
            const userId = (req as any).user?.uid;
            const updateData: UpdateUserRequest = req.body;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: 'משתמש לא מאומת'
                });
            }

            await this.dbService.updateUser(userId, updateData);

            res.status(200).json({
                success: true,
                message: 'פרטי המשתמש עודכנו בהצלחה'
            });
        } catch (error) {
            console.error('Error updating user:', error);
            res.status(500).json({
                success: false,
                message: 'שגיאה בעדכון פרטי משתמש',
                error: (error as Error).message
            });
        }
    }

    // ==================== Vehicle Methods ====================

    /**
     * קבלת כל הרכבים של המשתמש
     * GET /api/users/me/vehicles
     */
    async getVehicles(req: Request, res: Response) {
        try {
            const userId = (req as any).user?.uid;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: 'משתמש לא מאומת'
                });
            }

            const vehicles = await this.dbService.getUserVehicles(userId);

            res.status(200).json({
                success: true,
                data: vehicles
            });
        } catch (error) {
            console.error('Error getting vehicles:', error);
            res.status(500).json({
                success: false,
                message: 'שגיאה בקבלת רכבים',
                error: (error as Error).message
            });
        }
    }

    /**
     * הוספת רכב חדש
     * POST /api/users/me/vehicles
     */
    async addVehicle(req: Request, res: Response) {
        try {
            const userId = (req as any).user?.uid;
            const vehicleData: CreateVehicleRequest = req.body;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: 'משתמש לא מאומת'
                });
            }

            // אם זה הרכב הראשון, הגדר אותו כברירת מחדל
            const existingVehicles = await this.dbService.getUserVehicles(userId);
            const isDefault = vehicleData.isDefault ?? (existingVehicles.length === 0);

            const vehicleId = await this.dbService.addVehicle(userId, {
                ...vehicleData,
                userId,
                isDefault
            });

            res.status(201).json({
                success: true,
                message: 'הרכב נוסף בהצלחה',
                data: { vehicleId }
            });
        } catch (error) {
            console.error('Error adding vehicle:', error);
            res.status(500).json({
                success: false,
                message: 'שגיאה בהוספת רכב',
                error: (error as Error).message
            });
        }
    }

    /**
     * עדכון רכב
     * PUT /api/users/me/vehicles/:vehicleId
     */
    async updateVehicle(req: Request, res: Response) {
        try {
            const userId = (req as any).user?.uid;
            const { vehicleId } = req.params;
            const updateData: UpdateVehicleRequest = req.body;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: 'משתמש לא מאומת'
                });
            }

            // בדיקה שהרכב קיים
            const vehicle = await this.dbService.getVehicleById(userId, vehicleId);
            if (!vehicle) {
                return res.status(404).json({
                    success: false,
                    message: 'רכב לא נמצא'
                });
            }

            await this.dbService.updateVehicle(userId, vehicleId, updateData);

            res.status(200).json({
                success: true,
                message: 'הרכב עודכן בהצלחה'
            });
        } catch (error) {
            console.error('Error updating vehicle:', error);
            res.status(500).json({
                success: false,
                message: 'שגיאה בעדכון רכב',
                error: (error as Error).message
            });
        }
    }

    /**
     * מחיקת רכב
     * DELETE /api/users/me/vehicles/:vehicleId
     */
    async deleteVehicle(req: Request, res: Response) {
        try {
            const userId = (req as any).user?.uid;
            const { vehicleId } = req.params;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: 'משתמש לא מאומת'
                });
            }

            // בדיקה שהרכב קיים
            const vehicle = await this.dbService.getVehicleById(userId, vehicleId);
            if (!vehicle) {
                return res.status(404).json({
                    success: false,
                    message: 'רכב לא נמצא'
                });
            }

            await this.dbService.deleteVehicle(userId, vehicleId);

            res.status(200).json({
                success: true,
                message: 'הרכב נמחק בהצלחה'
            });
        } catch (error) {
            console.error('Error deleting vehicle:', error);
            res.status(500).json({
                success: false,
                message: 'שגיאה במחיקת רכב',
                error: (error as Error).message
            });
        }
    }

    /**
     * קבלת רכב ברירת מחדל
     * GET /api/users/me/vehicles/default
     */
    async getDefaultVehicle(req: Request, res: Response) {
        try {
            const userId = (req as any).user?.uid;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: 'משתמש לא מאומת'
                });
            }

            const vehicle = await this.dbService.getDefaultVehicle(userId);

            if (!vehicle) {
                return res.status(404).json({
                    success: false,
                    message: 'לא נמצא רכב ברירת מחדל'
                });
            }

            res.status(200).json({
                success: true,
                data: vehicle
            });
        } catch (error) {
            console.error('Error getting default vehicle:', error);
            res.status(500).json({
                success: false,
                message: 'שגיאה בקבלת רכב ברירת מחדל',
                error: (error as Error).message
            });
        }
    }
}
