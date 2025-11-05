import { Router } from 'express';
import parkingRoutes from './parkingRoutes';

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

export default router;