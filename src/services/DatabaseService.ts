import admin from 'firebase-admin';
import { Parking } from '../models/Parking';
import { User } from '../models/User';
import { Vehicle } from '../models/Vehicle';
import { ParkingSession } from '../models/ParkingSession';
import { PaymentMethod } from '../models/PaymentMethod';

export class DatabaseService {
    private db: FirebaseFirestore.Firestore;

    constructor() {
        // מוודא שFirebase מאותחל
        if (admin.apps.length === 0) {
            throw new Error('Firebase לא מאותחל. יש לאתחל לפני השימוש ב-DatabaseService');
        }
        this.db = admin.firestore();
    }

    // עדכון פרטי אשראי למשתמש (רק נתונים לא רגישים)
    async updateUserCreditCard(userId: string, card: any) {
        const userRef = this.db.collection('users').doc(userId);
        // card: { last4, expMonth, expYear, holderName }
        await userRef.set({ creditCard: card }, { merge: true });
    }

    // מחיקת חניית משתמש
    async deleteParkingSession(userId: string, sessionId: string) {
        const sessionRef = this.db.collection('parkingSessions').doc(sessionId);
        const sessionDoc = await sessionRef.get();
        if (!sessionDoc.exists) throw new Error('Session not found');
        const session = sessionDoc.data();
        if (session && session.userId !== userId) throw new Error('Unauthorized');
        await sessionRef.delete();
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

    // ==================== User Methods ====================
    
    async createUser(userId: string, userData: User): Promise<void> {
        await this.db.collection('users').doc(userId).set({
            ...userData,
            createdAt: new Date(),
            updatedAt: new Date()
        });
    }

    async getUser(userId: string): Promise<User | null> {
        const doc = await this.db.collection('users').doc(userId).get();
        if (!doc.exists) return null;
        
        return {
            id: doc.id,
            ...doc.data()
        } as User;
    }

    async updateUser(userId: string, updateData: Partial<User>): Promise<void> {
        await this.db.collection('users').doc(userId).update({
            ...updateData,
            updatedAt: new Date()
        });
    }

    async deleteUser(userId: string): Promise<void> {
        await this.db.collection('users').doc(userId).delete();
    }

    // ==================== Vehicle Methods ====================
    
    async addVehicle(userId: string, vehicleData: Vehicle): Promise<string> {
        const docRef = await this.db
            .collection('users')
            .doc(userId)
            .collection('vehicles')
            .add({
                ...vehicleData,
                userId,
                createdAt: new Date(),
                updatedAt: new Date()
            });
        return docRef.id;
    }

    async getUserVehicles(userId: string): Promise<Vehicle[]> {
        const snapshot = await this.db
            .collection('users')
            .doc(userId)
            .collection('vehicles')
            .get();
        
        return snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as Vehicle));
    }

    async getVehicleById(userId: string, vehicleId: string): Promise<Vehicle | null> {
        const doc = await this.db
            .collection('users')
            .doc(userId)
            .collection('vehicles')
            .doc(vehicleId)
            .get();
        
        if (!doc.exists) return null;
        
        return {
            id: doc.id,
            ...doc.data()
        } as Vehicle;
    }

    async updateVehicle(userId: string, vehicleId: string, updateData: Partial<Vehicle>): Promise<void> {
        await this.db
            .collection('users')
            .doc(userId)
            .collection('vehicles')
            .doc(vehicleId)
            .update({
                ...updateData,
                updatedAt: new Date()
            });
    }

    async deleteVehicle(userId: string, vehicleId: string): Promise<void> {
        await this.db
            .collection('users')
            .doc(userId)
            .collection('vehicles')
            .doc(vehicleId)
            .delete();
    }

    async getDefaultVehicle(userId: string): Promise<Vehicle | null> {
        const snapshot = await this.db
            .collection('users')
            .doc(userId)
            .collection('vehicles')
            .where('isDefault', '==', true)
            .limit(1)
            .get();
        
        if (snapshot.empty) return null;
        
        const doc = snapshot.docs[0];
        return {
            id: doc.id,
            ...doc.data()
        } as Vehicle;
    }

    // ==================== Payment Method Methods ====================
    
    async addPaymentMethod(userId: string, paymentData: PaymentMethod): Promise<string> {
        const docRef = await this.db
            .collection('users')
            .doc(userId)
            .collection('paymentMethods')
            .add({
                ...paymentData,
                userId,
                createdAt: new Date(),
                updatedAt: new Date()
            });
        return docRef.id;
    }

    async getUserPaymentMethods(userId: string): Promise<PaymentMethod[]> {
        const snapshot = await this.db
            .collection('users')
            .doc(userId)
            .collection('paymentMethods')
            .get();
        
        return snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as PaymentMethod));
    }

    async getDefaultPaymentMethod(userId: string): Promise<PaymentMethod | null> {
        const snapshot = await this.db
            .collection('users')
            .doc(userId)
            .collection('paymentMethods')
            .where('isDefault', '==', true)
            .limit(1)
            .get();
        
        if (snapshot.empty) return null;
        
        const doc = snapshot.docs[0];
        return {
            id: doc.id,
            ...doc.data()
        } as PaymentMethod;
    }

    async updatePaymentMethod(userId: string, paymentId: string, updateData: Partial<PaymentMethod>): Promise<void> {
        await this.db
            .collection('users')
            .doc(userId)
            .collection('paymentMethods')
            .doc(paymentId)
            .update({
                ...updateData,
                updatedAt: new Date()
            });
    }

    async deletePaymentMethod(userId: string, paymentId: string): Promise<void> {
        await this.db
            .collection('users')
            .doc(userId)
            .collection('paymentMethods')
            .doc(paymentId)
            .delete();
    }

    // ==================== Parking Session Methods ====================
    
    async startParkingSession(userId: string, sessionData: ParkingSession): Promise<string> {
        const docRef = await this.db
            .collection('users')
            .doc(userId)
            .collection('parkingSessions')
            .add({
                ...sessionData,
                userId,
                status: 'active',
                paymentStatus: 'pending',
                createdAt: new Date(),
                updatedAt: new Date()
            });
        return docRef.id;
    }

    async getActiveParkingSession(userId: string): Promise<ParkingSession | null> {
        const snapshot = await this.db
            .collection('users')
            .doc(userId)
            .collection('parkingSessions')
            .where('status', '==', 'active')
            .limit(1)
            .get();
        
        if (snapshot.empty) return null;
        
        const doc = snapshot.docs[0];
        return {
            id: doc.id,
            ...doc.data()
        } as ParkingSession;
    }

    async getParkingSession(userId: string, sessionId: string): Promise<ParkingSession | null> {
        const doc = await this.db
            .collection('users')
            .doc(userId)
            .collection('parkingSessions')
            .doc(sessionId)
            .get();
        
        if (!doc.exists) return null;
        
        return {
            id: doc.id,
            ...doc.data()
        } as ParkingSession;
    }

    async endParkingSession(userId: string, sessionId: string, endData: Partial<ParkingSession>): Promise<void> {
        await this.db
            .collection('users')
            .doc(userId)
            .collection('parkingSessions')
            .doc(sessionId)
            .update({
                ...endData,
                duration: endData.actualDuration ?? null,
                status: 'completed',
                updatedAt: new Date()
            });
    }

    async getParkingHistory(userId: string, limit?: number): Promise<ParkingSession[]> {
        let query = this.db
            .collection('users')
            .doc(userId)
            .collection('parkingSessions')
            .orderBy('createdAt', 'desc');

        if (limit) {
            query = query.limit(limit);
        }

        const snapshot = await query.get();

        return snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }) as ParkingSession);
    }

    async updateParkingSession(userId: string, sessionId: string, updateData: Partial<ParkingSession>): Promise<void> {
        await this.db
            .collection('users')
            .doc(userId)
            .collection('parkingSessions')
            .doc(sessionId)
            .update({
                ...updateData,
                updatedAt: new Date()
            });
    }
}