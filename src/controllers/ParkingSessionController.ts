import { Request, Response } from 'express';
import { DatabaseService } from '../services/DatabaseService';
import { StartParkingSessionRequest, UpdateParkingSessionRequest } from '../models/ParkingSession';

export class ParkingSessionController {
    private dbService: DatabaseService;

    constructor() {
        this.dbService = new DatabaseService();
    }

    /**
     * התחלת סשן חניה חדש
     * POST /api/sessions/start
     */
    async startSession(req: Request, res: Response) {
        try {
            const userId = (req as any).user?.uid;
            const sessionRequest: StartParkingSessionRequest = req.body;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: 'משתמש לא מאומת'
                });
            }

            // בדיקה שאין כבר חניה פעילה
            const activeSession = await this.dbService.getActiveParkingSession(userId);
            if (activeSession) {
                return res.status(409).json({
                    success: false,
                    message: 'כבר יש חניה פעילה',
                    data: activeSession
                });
            }

            // קבלת פרטי החניה
            const parking = await this.dbService.getParkingById(sessionRequest.parkingId);
            if (!parking) {
                return res.status(404).json({
                    success: false,
                    message: 'חניה לא נמצאה'
                });
            }

            // קבלת פרטי הרכב
            const vehicle = await this.dbService.getVehicleById(userId, sessionRequest.vehicleId);
            if (!vehicle) {
                return res.status(404).json({
                    success: false,
                    message: 'רכב לא נמצא'
                });
            }

            // קבלת אמצעי תשלום
            let paymentMethodId = sessionRequest.paymentMethodId;
            if (!paymentMethodId) {
                const defaultPayment = await this.dbService.getDefaultPaymentMethod(userId);
                if (defaultPayment) {
                    paymentMethodId = defaultPayment.id;
                }
            }

            // יצירת סשן חדש
            const sessionId = await this.dbService.startParkingSession(userId, {
                userId,
                parkingId: sessionRequest.parkingId,
                vehicleId: sessionRequest.vehicleId,
                licensePlate: vehicle.licensePlate,
                parkingAddress: parking.כתובת,
                parkingLat: parking.lat,
                parkingLng: parking.lng,
                startTime: new Date(),
                plannedEndTime: sessionRequest.plannedEndTime,
                pricePerHour: parking.מחיר || 0,
                paymentMethodId,
                status: 'active',
                paymentStatus: 'pending'
            });

            res.status(201).json({
                success: true,
                message: 'החניה התחילה בהצלחה!',
                data: { sessionId }
            });
        } catch (error) {
            console.error('Error starting parking session:', error);
            res.status(500).json({
                success: false,
                message: 'שגיאה בהתחלת חניה',
                error: (error as Error).message
            });
        }
    }

    /**
     * קבלת חניה פעילה
     * GET /api/sessions/active
     */
    async getActiveSession(req: Request, res: Response) {
        try {
            const userId = (req as any).user?.uid;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: 'משתמש לא מאומת'
                });
            }

            const session = await this.dbService.getActiveParkingSession(userId);

            if (!session) {
                return res.status(404).json({
                    success: false,
                    message: 'אין חניה פעילה'
                });
            }

            // חישוב זמן שעבר ומחיר נוכחי
            const now = new Date();
            const startTime = new Date(session.startTime);
            const elapsedMinutes = Math.floor((now.getTime() - startTime.getTime()) / (1000 * 60));
            const currentCost = (elapsedMinutes / 60) * session.pricePerHour;

            res.status(200).json({
                success: true,
                data: {
                    ...session,
                    elapsedMinutes,
                    currentCost: Math.round(currentCost * 100) / 100
                }
            });
        } catch (error) {
            console.error('Error getting active session:', error);
            res.status(500).json({
                success: false,
                message: 'שגיאה בקבלת חניה פעילה',
                error: (error as Error).message
            });
        }
    }

    /**
     * סיום סשן חניה
     * PUT /api/sessions/:sessionId/end
     */
    async endSession(req: Request, res: Response) {
        try {
            const userId = (req as any).user?.uid;
            const { sessionId } = req.params;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: 'משתמש לא מאומת'
                });
            }

            // קבלת הסשן
            const session = await this.dbService.getParkingSession(userId, sessionId);
            if (!session) {
                return res.status(404).json({
                    success: false,
                    message: 'סשן חניה לא נמצא'
                });
            }

            if (session.status !== 'active') {
                return res.status(400).json({
                    success: false,
                    message: 'סשן החניה כבר הסתיים'
                });
            }

            // חישוב זמן ומחיר
            const endTime = new Date();
            const startTime = new Date(session.startTime);
            const duration = Math.floor((endTime.getTime() - startTime.getTime()) / (1000 * 60));
            const totalCost = (duration / 60) * session.pricePerHour;

            // עדכון הסשן
            await this.dbService.endParkingSession(userId, sessionId, {
                endTime,
                duration,
                totalCost: Math.round(totalCost * 100) / 100,
                status: 'completed',
                paymentStatus: 'paid' // בעתיד נשלב עם Stripe
            });

            res.status(200).json({
                success: true,
                message: 'החניה הסתיימה בהצלחה',
                data: {
                    duration,
                    totalCost: Math.round(totalCost * 100) / 100
                }
            });
        } catch (error) {
            console.error('Error ending session:', error);
            res.status(500).json({
                success: false,
                message: 'שגיאה בסיום חניה',
                error: (error as Error).message
            });
        }
    }

    /**
     * עדכון זמן סיום מתוכנן
     * PUT /api/sessions/:sessionId
     */
    async updateSession(req: Request, res: Response) {
        try {
            const userId = (req as any).user?.uid;
            const { sessionId } = req.params;
            const updateData: UpdateParkingSessionRequest = req.body;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: 'משתמש לא מאומת'
                });
            }

            const session = await this.dbService.getParkingSession(userId, sessionId);
            if (!session) {
                return res.status(404).json({
                    success: false,
                    message: 'סשן חניה לא נמצא'
                });
            }

            await this.dbService.updateParkingSession(userId, sessionId, updateData);

            res.status(200).json({
                success: true,
                message: 'הסשן עודכן בהצלחה'
            });
        } catch (error) {
            console.error('Error updating session:', error);
            res.status(500).json({
                success: false,
                message: 'שגיאה בעדכון סשן',
                error: (error as Error).message
            });
        }
    }

    /**
     * קבלת היסטוריית חניות
     * GET /api/sessions/history
     */
    async getHistory(req: Request, res: Response) {
        try {
            const userId = (req as any).user?.uid;
            const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: 'משתמש לא מאומת'
                });
            }

            const history = await this.dbService.getParkingHistory(userId, limit);

            res.status(200).json({
                success: true,
                data: history
            });
        } catch (error) {
            console.error('Error getting parking history:', error);
            res.status(500).json({
                success: false,
                message: 'שגיאה בקבלת היסטוריה',
                error: (error as Error).message
            });
        }
    }

    /**
     * קבלת סשן ספציפי
     * GET /api/sessions/:sessionId
     */
    async getSession(req: Request, res: Response) {
        try {
            const userId = (req as any).user?.uid;
            const { sessionId } = req.params;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: 'משתמש לא מאומת'
                });
            }

            const session = await this.dbService.getParkingSession(userId, sessionId);

            if (!session) {
                return res.status(404).json({
                    success: false,
                    message: 'סשן לא נמצא'
                });
            }

            res.status(200).json({
                success: true,
                data: session
            });
        } catch (error) {
            console.error('Error getting session:', error);
            res.status(500).json({
                success: false,
                message: 'שגיאה בקבלת סשן',
                error: (error as Error).message
            });
        }
    }
}
