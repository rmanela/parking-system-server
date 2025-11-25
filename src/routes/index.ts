import { Router } from 'express';

import parkingRoutes from './parking';
import userRoutes from './users';
import sessionRoutes from './sessions';
import geocodeRoutes from './geocode';

const router = Router();

// בדיקת תקינות API
router.get('/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        message: 'EasyPark API is running',
        timestamp: new Date().toISOString()
    });
});

// נתיבי חניות - עם הנתיבים הישנים
router.use('/', parkingRoutes);

// נתיב גיאוקודינג (המרת קואורדינטות לכתובת)
router.use('/geocode', geocodeRoutes);

// נתיבי משתמשים ורכבים
router.use('/users', userRoutes);

// נתיבי סשני חניה
router.use('/sessions', sessionRoutes);

export default router;