export interface Parking {
    id?: string;
    lat: number;
    lng: number;
    כתובת: string;
    מחיר: number;
    פנויות_עכשיו?: boolean;
    "מקומות פנויים"?: boolean;  // השם הנכון עם רווח!
    סוג_חניה?: 'רחוב' | 'מגרש' | 'מקורה';
    שעות_פעילות?: string;
    מרחק_נסיעה_במטרים?: number;
    זמן_נסיעה_בדקות?: number;
    תאריך_יצירה?: Date;
    תאריך_עדכון?: Date;
}

export interface ParkingSearchRequest {
    address: string;
    radius?: number; // רדיוס חיפוש במטרים
    maxPrice?: number; // מחיר מקסימלי
    parkingType?: 'רחוב' | 'מגרש' | 'מקורה';
}

export interface ParkingSearchResult {
    parking: Parking;
    distance: number;
    duration: number;
}

export interface ApiResponse<T = any> {
    success: boolean;
    message: string;
    data?: T;
    error?: string;
}