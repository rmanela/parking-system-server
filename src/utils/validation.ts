export class ValidationUtils {
    
    /**
     * בדיקת תקינות כתובת לחיפוש
     */
    static validateAddress(address: string): { isValid: boolean; message?: string; cleanAddress?: string } {
        // בדיקה אם הכתובת קיימת
        if (!address) {
            return {
                isValid: false,
                message: 'חסר שדה חובה: address'
            };
        }

        // נקה את הכתובת
        const cleanAddress = address.trim();

        // בדיקה שהכתובת לא ריקה
        if (cleanAddress.length === 0) {
            return {
                isValid: false,
                message: 'כתובת לא יכולה להיות ריקה'
            };
        }

        // בדיקה שהכתובת מכילה לפחות 3 תווים
        if (cleanAddress.length < 3) {
            return {
                isValid: false,
                message: 'כתובת צריכה להכיל לפחות 3 תווים. דוגמה: "דיזנגוף 1, תל אביב"'
            };
        }

        // בדיקה שזה לא סתם תווים זבל - צריך להכיל אותיות או מספרים
        if (!/[א-ת\w\s]{3,}/.test(cleanAddress)) {
            return {
                isValid: false,
                message: 'כתובת לא תקינה. אנא הכניסי כתובת אמיתית. דוגמה: "דיזנגוף 1, תל אביב"'
            };
        }

        return {
            isValid: true,
            cleanAddress: cleanAddress
        };
    }

    /**
     * בדיקת תקינות נתוני חניה חדשה
     */
    static validateParkingData(data: any): { isValid: boolean; message?: string } {
        const required = ['lat', 'lng', 'כתובת', 'מחיר'];
        
        for (const field of required) {
            if (!data[field] && data[field] !== 0) {
                return {
                    isValid: false,
                    message: `חסר שדה חובה: ${field}`
                };
            }
        }

        // בדיקת קואורדינטות
        if (typeof data.lat !== 'number' || typeof data.lng !== 'number') {
            return {
                isValid: false,
                message: 'קואורדינטות צריכות להיות מספרים'
            };
        }

        // בדיקה שהקואורדינטות בטווח סביר (ישראל בערך)
        if (data.lat < 29 || data.lat > 34 || data.lng < 33 || data.lng > 36) {
            return {
                isValid: false,
                message: 'קואורדינטות לא בטווח של ישראל'
            };
        }

        // בדיקת מחיר
        if (typeof data.מחיר !== 'number' || data.מחיר < 0) {
            return {
                isValid: false,
                message: 'מחיר צריך להיות מספר חיובי'
            };
        }

        return { isValid: true };
    }

    /**
     * ניקוי והכנת הודעות שגיאה ידידותיות למשתמש
     */
    static formatGeocodingError(error: string): { message: string; suggestion?: string } {
        if (error.includes('ZERO_RESULTS')) {
            return {
                message: 'לא הצלחתי למצוא את הכתובת שהזנת',
                suggestion: 'נסי עם כתובת מדויקת יותר, למשל: "דיזנגוף 1, תל אביב" או "רחוב הרצל 15, רמת גן"'
            };
        }

        if (error.includes('OVER_QUERY_LIMIT')) {
            return {
                message: 'חרגנו מהמכסה היומית של Google Maps',
                suggestion: 'אנא נסי שוב מאוחר יותר'
            };
        }

        if (error.includes('REQUEST_DENIED')) {
            return {
                message: 'בעיה בהרשאות Google Maps',
                suggestion: 'צרי קשר עם המפתח'
            };
        }

        return {
            message: 'שגיאה בחיפוש כתובת',
            suggestion: 'נסי עם כתובת אחרת או פנה למפתח'
        };
    }

    /**
     * הצעות לכתובות טובות לדוגמה
     */
    static getAddressSuggestions(): string[] {
        return [
            'דיזנגוף 1, תל אביב',
            'רחוב הרצל 15, רמת גן',
            'כיכר רבין, תל אביב',
            'קניון עזריאלי, תל אביב',
            'רחוב יפו 50, ירושלים',
            'רחוב הרב פרדו 1, בני ברק'
        ];
    }
}