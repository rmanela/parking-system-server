import express, { Request, Response, Application } from 'express';
import cors from 'cors';
import * as dotenv from 'dotenv';
import parkingRoutes from './routes/parking';
import { getConnectionStatus } from './firebase';

// טעינת משתני סביבה
dotenv.config();

const app: Application = express();
const PORT = process.env.PORT || 3003;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// נתיבים
app.use('/api/parking', parkingRoutes);

// בדיקת בריאות השרת
app.get('/health', (req: Request, res: Response) => {
  const dbStatus = getConnectionStatus();
  
  res.status(200).json({ 
    status: 'Server is running',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    database: dbStatus
  });
});

// בדיקת סטטוס בסיס הנתונים
app.get('/db-status', (req: Request, res: Response) => {
  const dbStatus = getConnectionStatus();
  
  res.json({
    ...dbStatus,
    instructions: dbStatus.isConnected ? 
      'בסיס הנתונים מחובר ועובד תקין' :
      'כדי להתחבר ל-Firebase: הנח קובץ serviceAccountKey.json בתיקיית הפרויקט'
  });
});

// נתיב ברירת מחדל - מידע על ה-API
app.get('/', (req: Request, res: Response) => {
  res.json({ 
    message: 'Parking Management Server API',
    version: '2.0.0',
    language: 'TypeScript',
    endpoints: {
      'POST /api/parking/add': 'הוספת חניה חדשה',
      'GET /api/parking/nearest': 'מציאת החניה הקרובה ביותר (query)',
      'POST /api/parking/search': 'חיפוש חניות קרובות (body)',
      'GET /api/parking/all': 'קבלת כל החניות',
      'GET /health': 'בדיקת בריאות השרת'
    },
    examples: {
      addParkingWithCoordinates: {
        method: 'POST',
        url: '/api/parking/add',
        body: {
          name: 'חניון דיזנגוף סנטר',
          latitude: 32.0853,
          longitude: 34.7818,
          capacity: 500
        }
      },
      addParkingWithAddress: {
        method: 'POST',
        url: '/api/parking/add',
        body: {
          name: 'חניון בן גוריון',
          address: 'בן גוריון 1, תל אביב',
          capacity: 200
        }
      },
      findNearestWithCoordinates: {
        method: 'GET',
        url: '/api/parking/nearest?lat=32.0853&lng=34.7818&limit=3&radius=1000',
        description: 'מחפש 3 חניות הקרובות ביותר ברדיוס של 1000 מטר'
      },
      findNearestWithAddress: {
        method: 'GET',
        url: '/api/parking/nearest?address=דיזנגוף 50 תל אביב&limit=3',
        description: 'מחפש 3 חניות הקרובות ביותר לכתובת'
      },
      searchWithBodyHebrew: {
        method: 'POST',
        url: '/api/parking/search',
        body: {
          address: 'דיזנגוף 50, תל אביב',
          limit: 3,
          radius: 1000
        },
        description: 'חיפוש חניות עם כתובת בעברית ב-body (מומלץ!)'
      },
      searchWithBodyCoordinates: {
        method: 'POST',
        url: '/api/parking/search',
        body: {
          latitude: 32.0853,
          longitude: 34.7818,
          limit: 3,
          radius: 1000
        },
        description: 'חיפוש חניות עם קואורדינטות ב-body'
      }
    }
  });
});

// טיפול בנתיבים לא קיימים
app.use('*', (req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'הנתיב המבוקש לא נמצא',
    availableEndpoints: [
      'GET /',
      'GET /health', 
      'POST /api/parking/add',
      'GET /api/parking/nearest',
      'GET /api/parking/all'
    ]
  });
});

// הפעלת השרת
app.listen(PORT, () => {
  console.log(`🚀 השרת רץ על פורט ${PORT}`);
  console.log(`📍 נתיב הבריאות: http://localhost:${PORT}/health`);
  console.log(`📚 תיעוד API: http://localhost:${PORT}/`);
});

export default app;