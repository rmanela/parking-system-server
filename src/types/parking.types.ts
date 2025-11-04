// הגדרות טיפוסים עבור אפליקציית החניות

export interface Location {
  latitude: number;
  longitude: number;
}

export interface ParkingSpot {
  id?: string;
  name: string;
  location: Location;
  capacity: number;
  available?: number; // כמה מקומות פנויים כרגע
  createdAt: Date;
  updatedAt?: Date;
}

export interface AddParkingRequest {
  name?: string;
  latitude?: number;
  longitude?: number;
  address?: string; // כתובת במקום קואורדינטות
  capacity?: number;
}

export interface NearestParkingQuery {
  lat?: number;
  lng?: number;
  address?: string; // כתובת במקום קואורדינטות
  limit?: number;
  radius?: number; // ברדיוס מטרים
}

export interface ParkingWithDistance extends ParkingSpot {
  distance: number; // מרחק במטרים
}

export interface NearestParkingResponse {
  count: number;
  results: Array<{
    id: string;
    distance: number;
    data: ParkingSpot;
  }>;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface GeocodeResult {
  latitude: number;
  longitude: number;
  formattedAddress: string;
  city?: string;
  country?: string;
}