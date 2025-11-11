export interface Vehicle {
    id?: string;
    userId: string;           // מי הבעלים
    licensePlate: string;     // "7693945"
    manufacturer?: string;    // "טויוטה"
    model?: string;           // "קורולה"
    color?: string;           // "לבן"
    photoURL?: string;        // תמונת הרכב
    isDefault: boolean;       // רכב ברירת מחדל?
    createdAt?: Date;
    updatedAt?: Date;
}

export interface CreateVehicleRequest {
    licensePlate: string;
    manufacturer?: string;
    model?: string;
    color?: string;
    photoURL?: string;
    isDefault?: boolean;
}

export interface UpdateVehicleRequest {
    licensePlate?: string;
    manufacturer?: string;
    model?: string;
    color?: string;
    photoURL?: string;
    isDefault?: boolean;
}
