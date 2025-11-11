export interface User {
    id?: string;              // Firebase UID
    displayName: string;      // "רות סטל"
    email: string;            // "ruth@gmail.com"
    phone?: string;           // "050-1234567"
    photoURL?: string;        // תמונת פרופיל
    language: string;         // "he" | "en"
    createdAt?: Date;
    updatedAt?: Date;
}

export interface CreateUserRequest {
    displayName: string;
    email: string;
    phone?: string;
    photoURL?: string;
    language?: string;
}

export interface UpdateUserRequest {
    displayName?: string;
    phone?: string;
    photoURL?: string;
    language?: string;
}
