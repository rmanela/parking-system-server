import { Router } from 'express';
import { ParkingController } from '../controllers/ParkingController';

const router = Router();

// פונקציה שמחזירה instance של הקונטרולר
const getParkingController = () => new ParkingController();

// הוספת חניה חדשה
router.post('/add-parking', async (req, res) => {
    const controller = getParkingController();
    await controller.addParking(req, res);
});

// עדכון חניה קיימת לפי מזהה
router.put('/update-parking/:id', async (req, res) => {
    const controller = getParkingController();
    await controller.updateParking(req, res);
});

// מציאת החניה הקרובה ביותר  
router.post('/nearest-parking', async (req, res) => {
    const controller = getParkingController();
    await controller.findNearestParking(req, res);
});

// מחיקת חניה
router.delete('/delete-parking/:id', async (req, res) => {
    const controller = getParkingController();
    await controller.deleteParking(req, res);
});

// עדכון סטטוס פנויות של חניה
router.patch('/parking/:id/availability', async (req, res) => {
    try {
        const { id } = req.params;
        const { פנויות_עכשיו } = req.body;
        
        if (typeof פנויות_עכשיו !== 'boolean') {
            return res.status(400).json({
                success: false,
                message: 'פנויות_עכשיו חייב להיות true או false'
            });
        }
        
        const controller = getParkingController();
        await controller.updateParking(req, res);
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: 'שגיאה בעדכון סטטוס חניה',
            error: error.message
        });
    }
});

// קבלת כל החניות
router.get('/all-parkings', async (req, res) => {
    const controller = getParkingController();
    await controller.getAllParkings(req, res);
});

// בדיקה מהירה - חיפוש חניה קרובה לתל אביב
router.get('/test-nearest', async (req, res) => {
    try {
        const mockRequest = {
            body: { address: 'דיזנגוף 1, תל אביב' } // כתובת ספציפית יותר
        } as any;
        
        const controller = getParkingController();
        await controller.findNearestParking(mockRequest, res);
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: 'שגיאה בבדיקה',
            error: error.message
        });
    }
});

// בדיקת geocoding פשוטה
router.get('/test-geocode/:address', async (req, res) => {
    try {
        const { address } = req.params;
        const controller = getParkingController();
        const googleService = (controller as any).googleMapsService;
        
        const location = await googleService.geocodeAddress(address);
        res.json({
            success: true,
            address: address,
            location: location
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            address: req.params.address,
            error: error.message
        });
    }
});

export default router;