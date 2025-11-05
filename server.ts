import express from 'express';
import bodyParser from 'body-parser';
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

// Middleware
app.use(bodyParser.json());

// לוג לכל בקשה שמגיעה לשרת
app.use((req, res, next) => {
    console.log('🔥 הי! קיבלתי בקשה חדשה:', req.method, req.url);
    console.log('📅 זמן:', new Date().toLocaleString('he-IL'));
    if (req.body && Object.keys(req.body).length > 0) {
        console.log('📦 נתונים:', req.body);
    }
    next();
});

// הוספת CORS headers
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', process.env.CORS_ORIGIN || '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    
    if (req.method === 'OPTIONS') {
        res.sendStatus(200);
    } else {
        next();
    }
});

// בדיקת תקינות שרת
app.get('/', (req, res) => {
    res.json({ 
        message: 'EasyPark Server is running!',
        version: '1.0.0',
        environment: process.env.NODE_ENV || 'development'
    });
});

// כל הנתיבים
app.use('/', routes);

// הפעלת השרת
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});