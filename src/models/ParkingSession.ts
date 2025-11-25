export interface ParkingSession {
    id?: string;
    userId: string;
    parkingId: string;         // reference לחניה
    vehicleId: string;         // reference לרכב
    licensePlate: string;      // "7693945" - שמירה נפרדת למקרה שהרכב נמחק
    
    // פרטי החניה (שמירה כי המחירים עשויים להשתנות)
    parkingAddress: string;
    parkingLat: number;
    parkingLng: number;
    
    // זמנים
    startTime: Date;
    endTime?: Date;
    plannedEndTime?: Date;     // מתי המשתמש מתכנן לסיים
    duration?: number;         // משך בפועל בדקות
    
    // מחירים
    pricePerHour: number;      // המחיר שהיה בזמן ההתחלה
    totalCost?: number;        // עלות סופית
    
    // סטטוסים
    status: 'active' | 'completed' | 'cancelled';
    paymentStatus: 'pending' | 'paid' | 'failed' | 'refunded';
    
    // פרטי תשלום
    paymentMethodId?: string;
    stripePaymentIntentId?: string;  // מזהה התשלום ב-Stripe
    
    createdAt?: Date;
    updatedAt?: Date;
    requestedDuration: number; // בדקות
    actualDuration?: number; // בדקות
    price?: number;
}

export interface StartParkingSessionRequest {
    parkingId: string;
    vehicleId: string;
    plannedEndTime?: Date;
    requestedDuration: number; // בדקות
    paymentMethodId?: string;
}

export interface UpdateParkingSessionRequest {
    plannedEndTime?: Date;
    requestedDuration?: number;
}
export interface ParkingSession {
    id?: string;
    userId: string;
    parkingId: string;         // reference לחניה
    vehicleId: string;         // reference לרכב
    licensePlate: string;      // "7693945" - שמירה נפרדת למקרה שהרכב נמחק
    
    // פרטי החניה (שמירה כי המחירים עשויים להשתנות)
    parkingAddress: string;
    parkingLat: number;
    parkingLng: number;
    
    // זמנים
    startTime: Date;
    endTime?: Date;
    plannedEndTime?: Date;     // מתי המשתמש מתכנן לסיים
    duration?: number;         // משך בפועל בדקות
    
    // מחירים
    pricePerHour: number;      // המחיר שהיה בזמן ההתחלה
    totalCost?: number;        // עלות סופית
    
    // סטטוסים
    status: 'active' | 'completed' | 'cancelled';
    paymentStatus: 'pending' | 'paid' | 'failed' | 'refunded';
    
    // פרטי תשלום
    paymentMethodId?: string;
    stripePaymentIntentId?: string;  // מזהה התשלום ב-Stripe
    
    createdAt?: Date;
    updatedAt?: Date;
}

export interface StartParkingSessionRequest {
    parkingId: string;
    vehicleId: string;
    plannedEndTime?: Date;
    paymentMethodId?: string;  // אם לא מצוין - ישתמש בברירת המחדל
}

export interface EndParkingSessionRequest {
    sessionId: string;
}

export interface UpdateParkingSessionRequest {
    plannedEndTime?: Date;
}

export interface ParkingSessionResponse extends ParkingSession {
    elapsedMinutes?: number;   // כמה דקות עברו
    currentCost?: number;      // עלות נוכחית (לסשן פעיל)
}
