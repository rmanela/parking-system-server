import axios from 'axios';

export class GoogleMapsService {
    private apiKey: string;

    constructor(apiKey: string) {
        this.apiKey = apiKey;
    }

    async geocodeAddress(address: string): Promise<{ lat: number; lng: number }> {
        try {
            // נוקה ונתקן את הכתובת
            const cleanAddress = address.trim();
            console.log('🔍 מחפש כתובת:', cleanAddress);
            
            const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(cleanAddress)}&key=${this.apiKey}`;
            console.log('🌐 URL בקשה:', url.replace(this.apiKey, 'API_KEY_HIDDEN'));
            
            const response = await axios.get(url);
            console.log('📍 תגובת Google:', response.data.status, response.data.results?.length || 0, 'תוצאות');
            
            if (response.data.status === 'OK' && response.data.results.length > 0) {
                const location = response.data.results[0].geometry.location;
                const foundAddress = response.data.results[0].formatted_address;
                console.log('✅ נמצאה כתובת:', foundAddress, '-> קואורדינטות:', location);
                return { lat: location.lat, lng: location.lng };
            } else {
                // נסה עם כתובת פשוטה יותר
                if (cleanAddress.includes(',')) {
                    console.log('🔄 מנסה עם כתובת מקוצרת...');
                    const shortAddress = cleanAddress.split(',')[0].trim() + ', ישראל';
                    return await this.geocodeWithFallback(shortAddress);
                }
                
                console.error('❌ Google Geocoding נכשל:', response.data);
                throw new Error(`הקידוד הגיאוגרפי נכשל: ${response.data.status}. בדוק שהכתובת נכונה: "${cleanAddress}"`);
            }
        } catch (error: any) {
            console.error('💥 שגיאה ב-geocoding:', error.message);
            throw error;
        }
    }

    private async geocodeWithFallback(address: string): Promise<{ lat: number; lng: number }> {
        const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${this.apiKey}`;
        const response = await axios.get(url);
        
        if (response.data.status === 'OK' && response.data.results.length > 0) {
            const location = response.data.results[0].geometry.location;
            console.log('✅ נמצאה עם כתובת מקוצרת:', response.data.results[0].formatted_address);
            return { lat: location.lat, lng: location.lng };
        } else {
            throw new Error(`גם הכתובת המקוצרת נכשלה: ${response.data.status}`);
        }
    }

    async getDirections(origin: { lat: number; lng: number }, destination: { lat: number; lng: number }): Promise<{ distance: number; duration: number }> {
        const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${origin.lat},${origin.lng}&destination=${destination.lat},${destination.lng}&key=${this.apiKey}`;
        
        const response = await axios.get(url);
        
        if (response.data.status === 'OK' && response.data.routes.length > 0) {
            const route = response.data.routes[0].legs[0];
            return {
                distance: route.distance.value, // במטרים
                duration: Math.round(route.duration.value / 60) // בדקות
            };
        } else {
            throw new Error('Directions not found');
        }
    }

    calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
        const toRad = (x: number) => x * Math.PI / 180;
        const R = 6371; // רדיוס כדור הארץ בק"מ
        
        const dLat = toRad(lat2 - lat1);
        const dLng = toRad(lng2 - lng1);
        
        const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                  Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
                  Math.sin(dLng/2) * Math.sin(dLng/2);
        
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        
        return R * c * 1000; // החזר במטרים
    }
}