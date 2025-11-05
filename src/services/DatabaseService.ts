import admin from 'firebase-admin';
import { Parking } from '../models/Parking';

export class DatabaseService {
    private db: FirebaseFirestore.Firestore;

    constructor() {
        // מוודא שFirebase מאותחל
        if (admin.apps.length === 0) {
            throw new Error('Firebase לא מאותחל. יש לאתחל לפני השימוש ב-DatabaseService');
        }
        this.db = admin.firestore();
    }

    async addParking(parkingData: Parking): Promise<string> {
        const docRef = await this.db.collection('חניות').add({
            ...parkingData,
            תאריך_יצירה: new Date(),
            תאריך_עדכון: new Date()
        });
        return docRef.id;
    }

    async updateParking(id: string, updateData: Partial<Parking>): Promise<void> {
        await this.db.collection('חניות').doc(id).update({
            ...updateData,
            תאריך_עדכון: new Date()
        });
    }

    async deleteParking(id: string): Promise<void> {
        await this.db.collection('חניות').doc(id).delete();
    }

    async getAllParkings(): Promise<Parking[]> {
        const snapshot = await this.db.collection('חניות').get();
        return snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as Parking));
    }

    async getParkingById(id: string): Promise<Parking | null> {
        const doc = await this.db.collection('חניות').doc(id).get();
        if (!doc.exists) return null;
        
        return {
            id: doc.id,
            ...doc.data()
        } as Parking;
    }
}