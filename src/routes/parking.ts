import express, { Request, Response } from 'express';
import { db } from '../firebase';
import { geocodeAddress, geocodeHebrewWithSuggestions } from '../geocoding';
import { 
  AddParkingRequest, 
  NearestParkingQuery, 
  ParkingSpot, 
  NearestParkingResponse,
  ApiResponse 
} from '../types/parking.types';

const router = express.Router();
const COLLECTION = 'חניות';

/**
 * חישוב מרחק Haversine בין שתי נקודות גיאוגרפיות
 * @param lat1 קו רוחב נקודה 1
 * @param lon1 קו אורך נקודה 1  
 * @param lat2 קו רוחב נקודה 2
 * @param lon2 קו אורך נקודה 2
 * @returns מרחק במטרים
 */
function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (x: number) => x * Math.PI / 180;
  const R = 6371000; // רדיוס כדור הארץ במטרים
  
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
            Math.sin(dLon/2) * Math.sin(dLon/2);
            
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

/**
 * POST /api/parking/add
 * הוספת חניה חדשה למערכת
 * אפשר לשלוח latitude+longitude או address
 */
router.post('/add', async (req: Request<{}, ApiResponse<ParkingSpot>, AddParkingRequest>, res: Response<ApiResponse<ParkingSpot>>) => {
  try {
    const { name = 'חניה ללא שם', latitude, longitude, address, capacity = 1 } = req.body;
    
    let finalLat: number;
    let finalLng: number;
    let finalAddress: string | undefined;

    // אם יש כתובת - נמיר אותה לקואורדינטות
    if (address && (!latitude || !longitude)) {
      console.log(`🔍 מקבל כתובת: "${address}"`);
      
      const geocodeWithSuggestions = await geocodeHebrewWithSuggestions(address);
      if (!geocodeWithSuggestions.result) {
        return res.status(400).json({ 
          success: false,
          error: `לא הצלחתי למצוא קואורדינטות עבור הכתובת: "${address}"`,
          message: geocodeWithSuggestions.suggestions.length > 0 ? 
            `טיפים לשיפור:\n${geocodeWithSuggestions.suggestions.join('\n')}` :
            'נסה לכתוב את הכתובת באנגלית או להוסיף פרטים נוספים'
        });
      }
      
      finalLat = geocodeWithSuggestions.result.latitude;
      finalLng = geocodeWithSuggestions.result.longitude;
      finalAddress = geocodeWithSuggestions.result.formattedAddress;
      
    } else if (typeof latitude === 'number' && typeof longitude === 'number') {
      // אם יש קואורדינטות - השתמש בהן
      finalLat = latitude;
      finalLng = longitude;
      finalAddress = address;
      
    } else {
      return res.status(400).json({ 
        success: false,
        error: 'חייב לשלוח או (latitude + longitude) או address' 
      });
    }

    // בדיקת תקינות הקואורדינטות
    if (finalLat < -90 || finalLat > 90) {
      return res.status(400).json({ 
        success: false,
        error: 'latitude חייב להיות בין -90 ל-90' 
      });
    }

    if (finalLng < -180 || finalLng > 180) {
      return res.status(400).json({ 
        success: false,
        error: 'longitude חייב להיות בין -180 ל-180' 
      });
    }

    // בדיקת כפילויות - חניה באותו מיקום
    const collectionRef = db!.collection(COLLECTION);
    const existingSnapshot = await collectionRef.get();
    
    const DUPLICATE_RADIUS = 50; // 50 מטר
    let duplicateFound = false;
    
    existingSnapshot.forEach(doc => {
      const existingData = doc.data() as ParkingSpot;
      const { latitude: existingLat, longitude: existingLng } = existingData.location;
      
      if (typeof existingLat === 'number' && typeof existingLng === 'number') {
        const distance = haversineDistance(finalLat, finalLng, existingLat, existingLng);
        if (distance <= DUPLICATE_RADIUS) {
          duplicateFound = true;
        }
      }
    });

    if (duplicateFound) {
      return res.status(409).json({ 
        success: false,
        error: `כבר קיימת חניה במרחק של פחות מ-${DUPLICATE_RADIUS} מטר מהמיקום הזה`,
        message: 'נסה מיקום אחר או עדכן את החניה הקיימת'
      });
    }

    const parkingSpot: Omit<ParkingSpot, 'id'> = {
      name,
      location: { latitude: finalLat, longitude: finalLng },
      capacity,
      available: capacity, // בהתחלה כל המקומות פנויים
      createdAt: new Date()
    };

    const result = await collectionRef.add(parkingSpot);

    const responseData: ParkingSpot = { ...parkingSpot, id: result.id };

    return res.status(201).json({ 
      success: true,
      data: responseData,
      message: finalAddress ? 
        `חניה נוספה בהצלחה בכתובת: ${finalAddress}` :
        'חניה נוספה בהצלחה'
    });
    
  } catch (error) {
    console.error('Error adding parking:', error);
    return res.status(500).json({ 
      success: false,
      error: 'שגיאה פנימית בשרת' 
    });
  }
});

/**
 * GET /api/parking/nearest
 * מציאת החניות הקרובות ביותר למיקום נתון
 * Query params: (lat + lng) או address, limit (אופציונלי), radius (אופציונלי)
 */
router.get('/nearest', async (req: Request, res: Response<NearestParkingResponse | ApiResponse>) => {
  try {
    const { lat, lng, address, limit = '5', radius = '10000' } = req.query;
    
    let finalLat: number;
    let finalLng: number;

    // אם יש כתובת - נמיר אותה לקואורדינטות
    if (address && (!lat || !lng)) {
      console.log(`🔍 מקבל כתובת לחיפוש: "${address}"`);
      
      const geocodeWithSuggestions = await geocodeHebrewWithSuggestions(address as string);
      if (!geocodeWithSuggestions.result) {
        return res.status(400).json({ 
          success: false,
          error: `לא הצלחתי למצוא קואורדינטות עבור הכתובת: "${address}"`,
          message: geocodeWithSuggestions.suggestions.length > 0 ? 
            `טיפים לשיפור:\n${geocodeWithSuggestions.suggestions.join('\n')}` :
            'נסה לכתוב את הכתובת באנגלית או להוסיף פרטים נוספים'
        });
      }
      
      finalLat = geocodeWithSuggestions.result.latitude;
      finalLng = geocodeWithSuggestions.result.longitude;
      
    } else if (lat && lng) {
      // אם יש קואורדינטות - השתמש בהן
      finalLat = parseFloat(lat as string);
      finalLng = parseFloat(lng as string);
      
    } else {
      return res.status(400).json({ 
        success: false,
        error: 'חייב לשלוח או (lat + lng) או address' 
      });
    }

    const limitNum = parseInt(limit as string, 10);
    const radiusNum = parseFloat(radius as string);

    // בדיקת תקינות הפרמטרים
    if (Number.isNaN(finalLat) || Number.isNaN(finalLng)) {
      return res.status(400).json({ 
        success: false,
        error: 'קואורדינטות לא תקינות' 
      });
    }

    if (finalLat < -90 || finalLat > 90 || finalLng < -180 || finalLng > 180) {
      return res.status(400).json({ 
        success: false,
        error: 'קואורדינטות לא תקינות' 
      });
    }

    const collectionRef = db!.collection(COLLECTION);
    const snapshot = await collectionRef.get();

    const results: Array<{ id: string; distance: number; data: ParkingSpot }> = [];

    // חישוב מרחק לכל חניה
    snapshot.forEach(doc => {
      const data = doc.data() as ParkingSpot;
      const { latitude, longitude } = data.location;
      
      if (typeof latitude === 'number' && typeof longitude === 'number') {
        const distance = haversineDistance(finalLat, finalLng, latitude, longitude);
        
        // כלול רק חניות ברדיוס המבוקש
        if (distance <= radiusNum) {
          results.push({ 
            id: doc.id, 
            distance: Math.round(distance), // עיגול למטר הקרוב
            data: { ...data, id: doc.id }
          });
        }
      }
    });

    // מיון לפי מרחק (הקרוב ביותר ראשון)
    results.sort((a, b) => a.distance - b.distance);

    const response: NearestParkingResponse = {
      count: results.length,
      results: results.slice(0, limitNum)
    };

    return res.json(response);
    
  } catch (error) {
    console.error('Error finding nearest parking:', error);
    return res.status(500).json({ 
      success: false,
      error: 'שגיאה פנימית בשרת' 
    });
  }
});

/**
 * POST /api/parking/search
 * חיפוש חניות קרובות עם body (טוב יותר לכתובות בעברית)
 */
router.post('/search', async (req: Request, res: Response<NearestParkingResponse | ApiResponse>) => {
  try {
    const { latitude, longitude, address, limit = 5, radius = 10000 } = req.body;
    
    let finalLat: number;
    let finalLng: number;

    // אם יש כתובת - נמיר אותה לקואורדינטות
    if (address && (!latitude || !longitude)) {
      console.log(`🔍 מקבל כתובת לחיפוש: "${address}"`);
      
      const geocodeWithSuggestions = await geocodeHebrewWithSuggestions(address);
      if (!geocodeWithSuggestions.result) {
        return res.status(400).json({ 
          success: false,
          error: `לא הצלחתי למצוא קואורדינטות עבור הכתובת: "${address}"`,
          message: geocodeWithSuggestions.suggestions.length > 0 ? 
            `טיפים לשיפור:\n${geocodeWithSuggestions.suggestions.join('\n')}` :
            'נסה לכתוב את הכתובת באנגלית או להוסיף פרטים נוספים'
        });
      }
      
      finalLat = geocodeWithSuggestions.result.latitude;
      finalLng = geocodeWithSuggestions.result.longitude;
      
    } else if (typeof latitude === 'number' && typeof longitude === 'number') {
      // אם יש קואורדינטות - השתמש בהן
      finalLat = latitude;
      finalLng = longitude;
      
    } else {
      return res.status(400).json({ 
        success: false,
        error: 'חייב לשלוח או (latitude + longitude) או address' 
      });
    }

    // בדיקת תקינות הפרמטרים
    if (Number.isNaN(finalLat) || Number.isNaN(finalLng)) {
      return res.status(400).json({ 
        success: false,
        error: 'קואורדינטות לא תקינות' 
      });
    }

    if (finalLat < -90 || finalLat > 90 || finalLng < -180 || finalLng > 180) {
      return res.status(400).json({ 
        success: false,
        error: 'קואורדינטות לא תקינות' 
      });
    }

    const collectionRef = db!.collection(COLLECTION);
    const snapshot = await collectionRef.get();

    const results: Array<{ id: string; distance: number; data: ParkingSpot }> = [];

    // חישוב מרחק לכל חניה
    snapshot.forEach(doc => {
      const data = doc.data() as ParkingSpot;
      const { latitude: parkingLat, longitude: parkingLng } = data.location;
      
      if (typeof parkingLat === 'number' && typeof parkingLng === 'number') {
        const distance = haversineDistance(finalLat, finalLng, parkingLat, parkingLng);
        
        // כלול רק חניות ברדיוס המבוקש
        if (distance <= radius) {
          results.push({ 
            id: doc.id, 
            distance: Math.round(distance), // עיגול למטר הקרוב
            data: { ...data, id: doc.id }
          });
        }
      }
    });

    // מיון לפי מרחק (הקרוב ביותר ראשון)
    results.sort((a, b) => a.distance - b.distance);

    const response: NearestParkingResponse = {
      count: results.length,
      results: results.slice(0, limit)
    };

    return res.json(response);
    
  } catch (error) {
    console.error('Error searching parking:', error);
    return res.status(500).json({ 
      success: false,
      error: 'שגיאה פנימית בשרת' 
    });
  }
});

/**
 * GET /api/parking/all
 * קבלת כל החניות במערכת (למטרות ניהול)
 */
router.get('/all', async (req: Request, res: Response<ApiResponse<ParkingSpot[]>>) => {
  try {
    const collectionRef = db!.collection(COLLECTION);
    const snapshot = await collectionRef.get();

    const parkings: ParkingSpot[] = [];
    snapshot.forEach(doc => {
      const data = doc.data() as ParkingSpot;
      parkings.push({ ...data, id: doc.id });
    });

    return res.json({
      success: true,
      data: parkings,
      message: `נמצאו ${parkings.length} חניות`
    });
    
  } catch (error) {
    console.error('Error getting all parkings:', error);
    return res.status(500).json({ 
      success: false,
      error: 'שגיאה פנימית בשרת' 
    });
  }
});

/**
 * DELETE /api/parking/:id
 * מחיקת חניה לפי ID (לא עובד עם Mock DB)
 */
router.delete('/:id', async (req: Request, res: Response<ApiResponse>) => {
  try {
    const { id } = req.params;
    
    return res.status(501).json({
      success: false,
      error: 'מחיקת חניות לא זמינה עם בסיס נתונים זמני'
    });
    
  } catch (error) {
    console.error('Error deleting parking:', error);
    return res.status(500).json({ 
      success: false,
      error: 'שגיאה פנימית בשרת' 
    });
  }
});

/**
 * DELETE /api/parking/clear/all
 * מחיקת כל החניות (עובד רק עם Mock DB)
 */
router.delete('/clear/all', async (req: Request, res: Response<ApiResponse>) => {
  try {
    // ב-Mock DB נמחק את כל הנתונים
    if (db && typeof (db as any)._data === 'object') {
      (db as any)._data[COLLECTION] = {};
      return res.json({
        success: true,
        message: 'כל החניות נמחקו בהצלחה'
      });
    }

    return res.status(501).json({
      success: false,
      error: 'מחיקה כללית לא זמינה עם Firebase'
    });
    
  } catch (error) {
    console.error('Error clearing all parkings:', error);
    return res.status(500).json({ 
      success: false,
      error: 'שגיאה פנימית בשרת' 
    });
  }
});

export default router;