import express from 'express';
import bodyParser from 'body-parser';
import cors from 'cors';
import dotenv from 'dotenv';
import routes from './src/routes';
import admin from 'firebase-admin';
import path from 'path';

// טעינת משתני סביבה
dotenv.config();

// אתחול Firebase
const serviceAccount = require(path.resolve(process.cwd(), 'serviceAccountKey.json'));

if (admin.apps.length === 0) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        projectId: 'easypark-76405'
    });
}

// הגדרת Firestore לסביבת Windows
const db = admin.firestore();
db.settings({
    ignoreUndefinedProperties: true,
    preferRest: true,
    ssl: true
});

const app = express();

// CORS Configuration - חיבור בטוח ללקוח
const corsOptions = {
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    credentials: true, // אפשר cookies ו-credentials
    optionsSuccessStatus: 200 // תמיכה בדפדפנים ישנים
};

// Middleware
app.use(cors(corsOptions));
app.use(bodyParser.json({ limit: '10mb' })); // הגבלת גודל בקשות
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));

// לוג לכל בקשה שמגיעה לשרת - מידע מפורט יותר
app.use((req, res, next) => {
    const timestamp = new Date().toLocaleString('he-IL');
    const clientIP = req.ip || req.connection.remoteAddress;
    
    console.log('🔥 בקשה חדשה מהלקוח:');
    console.log(`   📅 זמן: ${timestamp}`);
    console.log(`   🌐 שיטה: ${req.method}`);
    console.log(`   📍 נתיב: ${req.url}`);
    console.log(`   � IP: ${clientIP}`);
    console.log(`   🔗 Origin: ${req.get('Origin') || 'לא צוין'}`);
    
    if (req.body && Object.keys(req.body).length > 0) {
        console.log('   📦 נתונים:', JSON.stringify(req.body, null, 2));
    }
    
    next();
});

// הוספת headers אבטחה נוספים
app.use((req, res, next) => {
    // אבטחת CSP (Content Security Policy)
    res.header('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline'");
    
    // מניעת XSS
    res.header('X-Content-Type-Options', 'nosniff');
    res.header('X-Frame-Options', 'DENY');
    res.header('X-XSS-Protection', '1; mode=block');
    
    // הסתרת מידע על השרת
    res.removeHeader('X-Powered-By');
    
    next();
});

// בדיקת תקינות שרת
app.get('/', (req, res) => {
    res.json({ 
        message: 'EasyPark Server is running!',
        version: '1.0.0',
        environment: process.env.NODE_ENV || 'development',
        clientURL: process.env.CLIENT_URL || 'לא מוגדר',
        serverTime: new Date().toISOString(),
        status: 'ready'
    });
});

// endpoint מיוחד לבדיקת חיבור מהלקוח
app.get('/api/connection-test', (req, res) => {
    res.json({
        success: true,
        message: 'החיבור בין הלקוח לשרת פועל בהצלחה! 🚀',
        serverInfo: {
            name: 'EasyPark Server',
            version: '1.0.0',
            timestamp: new Date().toISOString(),
            clientOrigin: req.get('Origin') || 'לא זוהה',
            userAgent: req.get('User-Agent') || 'לא זוהה'
        }
    });
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({
        success: true,
        message: 'Server is running',
        timestamp: new Date().toISOString()
    });
});

// כל הנתיבים של ה-API
app.use('/api', routes);

// Middleware לטיפול בשגיאות - חייב להיות בסוף
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('❌ שגיאה בשרת:', err);
    
    res.status(500).json({
        success: false,
        message: 'שגיאה פנימית בשרת',
        error: process.env.NODE_ENV === 'development' ? err.message : 'משהו השתבש'
    });
});

// Middleware לטיפול ב-404
app.use('*', (req, res) => {
    res.status(404).json({
        success: false,
        message: `הנתיב ${req.originalUrl} לא נמצא בשרת`,
        availableEndpoints: [
            'GET /',
            'GET /health', 
            'GET /api/connection-test',
            'POST /add-parking',
            'POST /nearest-parking',
            'GET /all-parkings'
        ]
    });
});

// הפעלת השרת
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});