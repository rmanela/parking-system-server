import { Request, Response } from 'express';
import { DatabaseService } from '../services/DatabaseService';
import { GoogleMapsService } from '../services/GoogleMapsService';
import { Parking, ParkingSearchRequest, ApiResponse } from '../models/Parking';
import { ValidationUtils } from '../utils/validation';

export class ParkingController {
    private databaseService: DatabaseService;
    private googleMapsService: GoogleMapsService;

    constructor() {
        this.databaseService = new DatabaseService();
        this.googleMapsService = new GoogleMapsService(process.env.GOOGLE_API_KEY!);
    }

    // הוספת חניה חדשה
    async addParking(req: Request, res: Response): Promise<void> {
        try {
            const parkingData: Parking = req.body;
            
            // בדיקת תקינות נתונים
            const validation = ValidationUtils.validateParkingData(parkingData);
            if (!validation.isValid) {
                res.status(400).json({
                    success: false,
                    message: validation.message
                } as ApiResponse);
                return;
            }

            const id = await this.databaseService.addParking(parkingData);
            
            res.status(201).json({
                success: true,
                message: 'חניה נוספה בהצלחה',
                data: { id }
            } as ApiResponse);
            
        } catch (error: any) {
            res.status(500).json({
                success: false,
                message: 'שגיאה בהוספת חניה',
                error: error.message
            } as ApiResponse);
        }
    }

    // עדכון חניה
    async updateParking(req: Request, res: Response): Promise<void> {
        try {
            const { id } = req.params;
            const updateData: Partial<Parking> = req.body;

            await this.databaseService.updateParking(id, updateData);
            
            res.json({
                success: true,
                message: 'חניה עודכנה בהצלחה',
                data: { id }
            } as ApiResponse);
            
        } catch (error: any) {
            res.status(500).json({
                success: false,
                message: 'שגיאה בעדכון חניה',
                error: error.message
            } as ApiResponse);
        }
    }

    // מחיקת חניה
    async deleteParking(req: Request, res: Response): Promise<void> {
        try {
            const { id } = req.params;
            
            await this.databaseService.deleteParking(id);
            
            res.json({
                success: true,
                message: 'חניה נמחקה בהצלחה',
                data: { id }
            } as ApiResponse);
            
        } catch (error: any) {
            res.status(500).json({
                success: false,
                message: 'שגיאה במחיקת חניה',
                error: error.message
            } as ApiResponse);
        }
    }

    // חיפוש חניה קרובה
    async findNearestParking(req: Request, res: Response): Promise<void> {
        try {
            const { address }: ParkingSearchRequest = req.body;
            console.log('🔍 בקשה חדשה לחיפוש חניה:', { address });
            
            if (!address || address.trim().length < 3) {
                res.status(400).json({
                    success: false,
                    message: 'כתובת צריכה להכיל לפחות 3 תווים. דוגמה: "דיזנגוף 1, תל אביב"'
                } as ApiResponse);
                return;
            }

            // נוקה את הכתובת
            const cleanAddress = address.trim();
            
            // בדוק שהכתובת מכילה משהו מעבר לרווחים ותווים בודדים
            if (cleanAddress.length === 0 || cleanAddress.length < 3) {
                res.status(400).json({
                    success: false,
                    message: 'כתובת לא יכולה להיות ריקה או קצרה מדי. דוגמאות טובות: "דיזנגוף 1, תל אביב", "רחוב הרצל, רמת גן"'
                } as ApiResponse);
                return;
            }

            // בדוק שזה לא סתם תו אחד או תווים זבל
            if (!/[א-ת\w\s]{3,}/.test(cleanAddress)) {
                res.status(400).json({
                    success: false,
                    message: 'כתובת לא תקינה. אנא הכניסי כתובת אמיתית. דוגמה: "דיזנגוף 1, תל אביב"'
                } as ApiResponse);
                return;
            }

            console.log('📧 כתובת אחרי ניקוי ובדיקה:', cleanAddress);

            // המרת כתובת לקואורדינטות
            const userLocation = await this.googleMapsService.geocodeAddress(cleanAddress);
            console.log('📍 מיקום המשתמש:', userLocation);
            
            // קבלת כל החניות
            const allParkings = await this.databaseService.getAllParkings();
            console.log('🚗 נמצאו חניות במסד הנתונים:', allParkings.length);
            console.log('📋 רשימת חניות:', allParkings.map(p => ({ 
                id: p.id, 
                כתובת: p.כתובת, 
                פנויות_עכשיו: p.פנויות_עכשיו,
                "מקומות פנויים": p["מקומות פנויים"],
                lat: p.lat,
                lng: p.lng
            })));
            
            // הראה את כל השדות של החניה הראשונה
            if (allParkings.length > 0) {
                console.log('🔍 כל השדות של החניה הראשונה:', allParkings[0]);
            }
            
            if (allParkings.length === 0) {
                res.status(404).json({
                    success: false,
                    message: 'לא נמצאו חניות במערכת'
                } as ApiResponse);
                return;
            }

            // חיפוש החניה הקרובה ביותר
            let nearestParking: Parking | null = null;
            let minDistance = Infinity;
            console.log('🔄 מתחיל לחשב מרחקים...');

            for (const parking of allParkings) {
                // בדוק אם החניה פנויה - השדה הנכון הוא "מקומות פנויים" עם רווח
                const isAvailable = parking.פנויות_עכשיו || parking["מקומות פנויים"];
                                  
                console.log(`🚗 בודק חניה: ${parking.כתובת}, פנויה: ${isAvailable} (פנויות_עכשיו: ${parking.פנויות_עכשיו}, מקומות פנויים: ${parking["מקומות פנויים"]})`);
                
                // חפש את החניה הקרובה ביותר (גם פנויה וגם תפוסה!)
                if (parking.lat && parking.lng) {
                    try {
                        const directions = await this.googleMapsService.getDirections(
                            userLocation, 
                            { lat: parking.lat, lng: parking.lng }
                        );

                        console.log(`📏 מרחק לחניה ${parking.כתובת}: ${directions.distance} מטרים`);

                        if (directions.distance < minDistance) {
                            console.log(`✅ חניה חדשה קרובה יותר! ${parking.כתובת} - ${directions.distance}m`);
                            minDistance = directions.distance;
                            nearestParking = {
                                ...parking,
                                מרחק_נסיעה_במטרים: directions.distance,
                                זמן_נסיעה_בדקות: directions.duration
                            };
                        }
                    } catch (error) {
                        console.log(`⚠️ Google Directions נכשל עבור ${parking.כתובת}, משתמש בחישוב ישיר`);
                        // אם Google Directions נכשל, השתמש בחישוב ישיר
                        const directDistance = this.googleMapsService.calculateDistance(
                            userLocation.lat, userLocation.lng,
                            parking.lat, parking.lng
                        );
                        
                        console.log(`📏 מרחק ישיר לחניה ${parking.כתובת}: ${directDistance} מטרים`);
                        
                        if (directDistance < minDistance) {
                            console.log(`✅ חניה חדשה קרובה יותר (ישיר)! ${parking.כתובת} - ${directDistance}m`);
                            minDistance = directDistance;
                            nearestParking = {
                                ...parking,
                                מרחק_נסיעה_במטרים: directDistance,
                                זמן_נסיעה_בדקות: Math.round(directDistance / 1000 * 3) // הערכה: 3 דקות לק"מ
                            };
                        }
                    }
                }
            }

            if (!nearestParking) {
                console.log('❌ לא נמצאה חניה קרובה');
                res.status(404).json({
                    success: false,
                    message: 'לא נמצאה חניה קרובה'
                } as ApiResponse);
                return;
            }

            // בדוק זמינות החניה שנמצאה
            const isNearestAvailable = nearestParking.פנויות_עכשיו || nearestParking["מקומות פנויים"];
            
            console.log('🎯 החניה הקרובה ביותר:', {
                כתובת: nearestParking.כתובת,
                מרחק: nearestParking.מרחק_נסיעה_במטרים,
                זמן: nearestParking.זמן_נסיעה_בדקות,
                זמינה: isNearestAvailable
            });

            res.json({
                success: true,
                message: isNearestAvailable ? 'נמצאה חניה קרובה ופנויה!' : 'נמצאה חניה קרובה (ייתכן שתפוסה)',
                data: { 
                    nearest: {
                        ...nearestParking,
                        זמינה: isNearestAvailable,
                        סטטוס: isNearestAvailable ? 'פנויה' : 'ייתכן שתפוסה'
                    }
                }
            } as ApiResponse);
            
        } catch (error: any) {
            console.error('💥 שגיאה בחיפוש חניה:', error.message);
            
            // אם זה שגיאת geocoding, תן הודעה ברורה יותר
            if (error.message.includes('הקידוד הגיאוגרפי נכשל') || error.message.includes('ZERO_RESULTS')) {
                res.status(400).json({
                    success: false,
                    message: 'לא הצלחתי למצוא את הכתובת שהזנת. אנא נסי עם כתובת מדויקת יותר.',
                    suggestion: 'דוגמאות לכתובות טובות: "דיזנגוף 1, תל אביב", "רחוב הרצל 15, רמת גן"',
                    error: error.message
                } as ApiResponse);
            } else {
                res.status(500).json({
                    success: false,
                    message: 'שגיאה בחיפוש חניה',
                    error: error.message
                } as ApiResponse);
            }
        }
    }

    // קבלת כל החניות
    async getAllParkings(req: Request, res: Response): Promise<void> {
        try {
            const parkings = await this.databaseService.getAllParkings();
            
            // הראה את כל השדות של החניה הראשונה לדיבוג
            if (parkings.length > 0) {
                console.log('🔍 דוגמה - כל השדות של חניה:', JSON.stringify(parkings[0], null, 2));
            }
            
            res.json({
                success: true,
                message: 'רשימת חניות התקבלה בהצלחה',
                data: { parkings, count: parkings.length }
            } as ApiResponse);
            
        } catch (error: any) {
            res.status(500).json({
                success: false,
                message: 'שגיאה בקבלת רשימת חניות',
                error: error.message
            } as ApiResponse);
        }
    }
}