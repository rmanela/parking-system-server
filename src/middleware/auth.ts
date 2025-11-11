import { Request, Response, NextFunction } from 'express';
import admin from 'firebase-admin';

/**
 * Middleware לאימות משתמשים באמצעות Firebase Authentication
 * 
 * איך זה עובד:
 * 1. הקליינט שולח Token ב-Header: Authorization: Bearer <token>
 * 2. ה-Middleware בודק את ה-Token עם Firebase
 * 3. אם תקין - מוסיף את פרטי המשתמש ל-req.user
 * 4. אם לא תקין - מחזיר שגיאת 401 Unauthorized
 */

// הרחבת ה-Request type כדי לכלול את המשתמש
declare global {
    namespace Express {
        interface Request {
            user?: admin.auth.DecodedIdToken;
        }
    }
}

/**
 * Middleware לאימות Firebase Token
 */
export const authenticateUser = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        // שלב 1: קבלת ה-Token מה-Header
        const authHeader = req.headers.authorization;

        if (!authHeader) {
            return res.status(401).json({
                success: false,
                message: 'לא נמצא Authorization header',
                error: 'NO_TOKEN'
            });
        }

        // שלב 2: בדיקה שהפורמט הוא: "Bearer <token>"
        const parts = authHeader.split(' ');
        if (parts.length !== 2 || parts[0] !== 'Bearer') {
            return res.status(401).json({
                success: false,
                message: 'פורמט Authorization header לא תקין. צפוי: Bearer <token>',
                error: 'INVALID_FORMAT'
            });
        }

        const token = parts[1];

        // שלב 3: אימות ה-Token עם Firebase
        try {
            const decodedToken = await admin.auth().verifyIdToken(token);
            
            // שלב 4: הוספת פרטי המשתמש ל-request
            req.user = decodedToken;
            
            console.log(`✅ משתמש מאומת: ${decodedToken.email || decodedToken.uid}`);
            
            // שלב 5: המשך לפונקציה הבאה
            next();
        } catch (error) {
            console.error('❌ שגיאה באימות Token:', error);
            
            return res.status(401).json({
                success: false,
                message: 'Token לא תקין או פג תוקף',
                error: 'INVALID_TOKEN'
            });
        }
    } catch (error) {
        console.error('❌ שגיאה כללית ב-authentication middleware:', error);
        
        return res.status(500).json({
            success: false,
            message: 'שגיאת שרת באימות',
            error: 'SERVER_ERROR'
        });
    }
};

/**
 * Middleware אופציונלי - מאפשר גם בקשות ללא אימות
 * שימושי לendpoints שפתוחים לכולם אבל יכולים לתת מידע נוסף למשתמשים מחוברים
 */
export const optionalAuth = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader) {
            // אין token - זה בסדר, ממשיכים בלי משתמש
            return next();
        }

        const parts = authHeader.split(' ');
        if (parts.length === 2 && parts[0] === 'Bearer') {
            const token = parts[1];
            
            try {
                const decodedToken = await admin.auth().verifyIdToken(token);
                req.user = decodedToken;
                console.log(`ℹ️  משתמש מחובר (אופציונלי): ${decodedToken.email || decodedToken.uid}`);
            } catch (error) {
                // Token לא תקין - ממשיכים בלי משתמש
                console.log('ℹ️  Token לא תקין, ממשיכים בלי אימות');
            }
        }

        next();
    } catch (error) {
        // שגיאה - ממשיכים בלי משתמש
        next();
    }
};
