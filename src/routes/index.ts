import { Router } from 'express';
import parkingRoutes from './parking';
import userRoutes from './users';
import sessionRoutes from './sessions';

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

// נתיבי משתמשים ורכבים
router.use('/users', userRoutes);

// נתיבי סשני חניה
router.use('/sessions', sessionRoutes);

export default router;