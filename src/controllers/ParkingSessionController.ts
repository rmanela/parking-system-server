// פונקציה לייצוא ישיר לנתיב תשלו
import { Request, Response } from 'express';
export async function finishParkingAndPay(req: Request, res: Response) {
    // כאן תמומש הלוגיקה של סיום חניה + תשלום (שלד בסיסי)
    try {
        // דוגמה: קבלת userId, sessionId, שליפת פרטי תשלום, קריאה ל-API של נדרים פלוס וכו'
        // const userId = req.user?.uid;
        // const { sessionId } = req.body;
        // ...
        res.status(200).json({ success: true, message: 'תשלום בוצע (שלד בלבד)' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'שגיאה בביצוע תשלום', error: (error as Error).message });
    }
}
import { DatabaseService } from '../services/DatabaseService';
import { StartParkingSessionRequest, UpdateParkingSessionRequest } from '../models/ParkingSession';

export class ParkingSessionController {
        // מחיקת חניה
        async deleteSession(req: Request, res: Response) {
            try {
                const userId = (req as any).user?.uid;
                const sessionId = req.params.sessionId;
                await this.dbService.deleteParkingSession(userId, sessionId);
                res.json({ success: true });
            } catch (error: any) {
                res.status(500).json({ error: error.message });
            }
        }
    private dbService: DatabaseService;

    constructor() {
        this.dbService = new DatabaseService()
        ;
    }

    async startSession(req: Request, res: Response) {
        try {
            const userId = (req as any).user?.uid;
            const sessionRequest: StartParkingSessionRequest = req.body;

            if (!userId) {
                return res.status(401).json({ success: false, message: 'משתמש לא מאומת' });
            }

            const activeSession = await this.dbService.getActiveParkingSession(userId);
            if (activeSession) {
                return res.status(409).json({ success: false, message: 'כבר יש חניה פעילה', data: activeSession });
            }

            const parking = await this.dbService.getParkingById(sessionRequest.parkingId);
            if (!parking) {
                return res.status(404).json({ success: false, message: 'חניה לא נמצאה' });
            }

            const vehicle = await this.dbService.getVehicleById(userId, sessionRequest.vehicleId);
            if (!vehicle) {
                return res.status(404).json({ success: false, message: 'רכב לא נמצא' });
            }

            let paymentMethodId = sessionRequest.paymentMethodId;
            if (!paymentMethodId) {
                const defaultPayment = await this.dbService.getDefaultPaymentMethod(userId);
                if (defaultPayment) {
                    paymentMethodId = defaultPayment.id;
                }
            }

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
                requestedDuration: sessionRequest.requestedDuration,
                pricePerHour: parking.מחיר || 0,
                paymentMethodId,
                status: 'active',
                paymentStatus: 'pending'
            });

            res.status(201).json({ success: true, message: 'החניה התחילה בהצלחה!', data: { sessionId } });
        } catch (error) {
            console.error('Error starting parking session:', error);
            res.status(500).json({ success: false, message: 'שגיאה בהתחלת חניה', error: (error as Error).message });
        }
    }

    async getActiveSession(req: Request, res: Response) {
        try {
            const userId = (req as any).user?.uid;
            if (!userId) {
                return res.status(401).json({ success: false, message: 'משתמש לא מאומת' });
            }
            const session = await this.dbService.getActiveParkingSession(userId);
            if (!session) {
                return res.status(404).json({ success: false, message: 'אין חניה פעילה' });
            }
            const now = new Date();
            const startTime = new Date(session.startTime);
            const elapsedMinutes = Math.floor((now.getTime() - startTime.getTime()) / (1000 * 60));
            const currentCost = (elapsedMinutes / 60) * session.pricePerHour;
            res.status(200).json({ success: true, data: { ...session, elapsedMinutes, currentCost: Math.round(currentCost * 100) / 100 } });
        } catch (error) {
            console.error('Error getting active session:', error);
            res.status(500).json({ success: false, message: 'שגיאה בקבלת חניה פעילה', error: (error as Error).message });
        }
    }

    async endSession(req: Request, res: Response) {
        try {
            const userId = (req as any).user?.uid;
            const { sessionId } = req.params;
            console.log('End session request:', { userId, sessionId });
            if (!userId) {
                return res.status(401).json({ success: false, message: 'משתמש לא מאומת' });
            }
            const session = await this.dbService.getParkingSession(userId, sessionId);
            console.log('Fetched session for end:', session);
            if (!session) {
                return res.status(404).json({ success: false, message: 'סשן חניה לא נמצא' });
            }
            if (session.status !== 'active') {
                return res.status(400).json({ success: false, message: 'סשן החניה כבר הסתיים' });
            }
            const endTime = new Date();
            let startTime: Date;
            if (
                session.startTime &&
                typeof session.startTime === 'object' &&
                '_seconds' in session.startTime &&
                typeof (session.startTime as any)._seconds === 'number'
            ) {
                startTime = new Date((session.startTime as any)._seconds * 1000);
            } else {
                startTime = new Date(session.startTime as any);
            }
            const actualDuration = Math.floor((endTime.getTime() - startTime.getTime()) / (1000 * 60));
            const totalCost = (actualDuration / 60) * session.pricePerHour;
            console.log('--- DEBUG END SESSION ---');
            console.log('startTime:', startTime, 'endTime:', endTime);
            console.log('actualDuration (minutes):', actualDuration);
            console.log('pricePerHour:', session.pricePerHour);
            console.log('totalCost:', totalCost);
            console.log('-------------------------');
            await this.dbService.endParkingSession(userId, sessionId, {
                endTime,
                actualDuration,
                totalCost: Math.round(totalCost * 100) / 100,
            });
            res.status(200).json({ success: true, message: 'החניה הסתיימה בהצלחה', data: { actualDuration, totalCost: Math.round(totalCost * 100) / 100, endTime } });
        } catch (error) {
            console.error('Error ending session:', error);
            res.status(500).json({ success: false, message: 'שגיאה בסיום חניה', error: (error as Error).message });
        }
    }

    async updateSession(req: Request, res: Response) {
        try {
            const userId = (req as any).user?.uid;
            const { sessionId } = req.params;
            const updateData: UpdateParkingSessionRequest = req.body;
            if (!userId) {
                return res.status(401).json({ success: false, message: 'משתמש לא מאומת' });
            }
            const session = await this.dbService.getParkingSession(userId, sessionId);
            if (!session) {
                return res.status(404).json({ success: false, message: 'סשן חניה לא נמצא' });
            }
            await this.dbService.updateParkingSession(userId, sessionId, updateData);
            res.status(200).json({ success: true, message: 'הסשן עודכן בהצלחה' });
        } catch (error) {
            console.error('Error updating session:', error);
            res.status(500).json({ success: false, message: 'שגיאה בעדכון סשן', error: (error as Error).message });
        }
    }

    async getHistory(req: Request, res: Response) {
        try {
            const userId = (req as any).user?.uid;
            const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;
            if (!userId) {
                return res.status(401).json({ success: false, message: 'משתמש לא מאומת' });
            }
            const history = await this.dbService.getParkingHistory(userId, limit);
            res.status(200).json({ success: true, data: history });
        } catch (error) {
            console.error('Error getting parking history:', error);
            res.status(500).json({ success: false, message: 'שגיאה בקבלת היסטוריה', error: (error as Error).message });
        }
    }

    async getSession(req: Request, res: Response) {
        try {
            const userId = (req as any).user?.uid;
            const { sessionId } = req.params;
            if (!userId) {
                return res.status(401).json({ success: false, message: 'משתמש לא מאומת' });
            }
            const session = await this.dbService.getParkingSession(userId, sessionId);
            if (!session) {
                return res.status(404).json({ success: false, message: 'סשן לא נמצא' });
            }
            res.status(200).json({ success: true, data: session });
        } catch (error) {
            console.error('Error getting session:', error);
            res.status(500).json({ success: false, message: 'שגיאה בקבלת סשן', error: (error as Error).message });
        }
    }
}
