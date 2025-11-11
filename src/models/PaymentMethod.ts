export interface PaymentMethod {
    id?: string;
    userId: string;
    stripeCustomerId?: string;  // מזהה לקוח ב-Stripe
    stripePaymentMethodId?: string; // מזהה אמצעי תשלום ב-Stripe
    last4: string;              // "4242" - 4 ספרות אחרונות
    brand: string;              // "visa" | "mastercard" | "amex"
    expiryMonth: number;        // 1-12
    expiryYear: number;         // 2025
    isDefault: boolean;         // אמצעי תשלום ברירת מחדל
    createdAt?: Date;
    updatedAt?: Date;
}

export interface CreatePaymentMethodRequest {
    stripePaymentMethodId: string;  // מ-Stripe.js
    isDefault?: boolean;
}

export interface UpdatePaymentMethodRequest {
    isDefault?: boolean;
}
