import * as admin from 'firebase-admin';
import * as fs from 'fs';
import * as path from 'path';
import { ParkingSpot } from './types/parking.types';

let db: admin.firestore.Firestore | MockFirestore | null = null;
let firebaseAdmin: typeof admin | null = null;
let isRealFirebase = false;

// Mock Firestore למטרות פיתוח מקומי
class MockFirestore {
  private _data: { [collection: string]: { [id: string]: any } } = {};

  collection(name: string) {
    this._data[name] = this._data[name] || {};
    const data = this._data;
    
    return {
      async add(doc: any): Promise<{ id: string; get(): Promise<any> }> {
        const id = 'mock_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
        data[name][id] = { ...doc, createdAt: new Date() };
        
        return {
          id,
          async get() {
            const docData = data[name][id];
            return { id, data: () => docData };
          }
        };
      },

      async get(): Promise<{ forEach(fn: (doc: any) => void): void }> {
        const docs = Object.keys(data[name]).map(id => ({
          id,
          data: () => data[name][id]
        }));
        
        return {
          forEach: (fn: (doc: any) => void) => docs.forEach(fn)
        };
      }
    };
  }
}

console.log('🔧 מנסה להתחבר ל-Firebase...');

// נסיון 1: משתנה סביבה GOOGLE_APPLICATION_CREDENTIALS
if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  try {
    console.log(`📁 מנסה עם GOOGLE_APPLICATION_CREDENTIALS: ${process.env.GOOGLE_APPLICATION_CREDENTIALS}`);
    
    if (fs.existsSync(process.env.GOOGLE_APPLICATION_CREDENTIALS)) {
      firebaseAdmin = admin;
      admin.initializeApp({
        credential: admin.credential.applicationDefault()
      });
      db = admin.firestore();
      isRealFirebase = true;
      console.log('✅ Firebase initialized successfully using GOOGLE_APPLICATION_CREDENTIALS');
    } else {
      console.log('❌ קובץ ה-service account לא נמצא בנתיב שצוין');
    }
  } catch (error) {
    console.error('❌ שגיאה באתחול Firebase עם GOOGLE_APPLICATION_CREDENTIALS:', error instanceof Error ? error.message : error);
  }
}

// נסיון 2: קובץ מקומי serviceAccountKey.json
if (!isRealFirebase) {
  const localKeyPath = path.join(process.cwd(), 'serviceAccountKey.json');
  
  try {
    if (fs.existsSync(localKeyPath)) {
      console.log(`📁 מנסה עם קובץ מקומי: ${localKeyPath}`);
      
      const serviceAccount = require(localKeyPath);
      // זמנית נעבוד במצב Mock עד שנפתור את בעיית החיבור
      console.log('⚠️  עובד במצב Mock זמנית - נתונים לא נשמרים!');
      console.log(`🏢 פרויקט Firebase זמין: ${serviceAccount.project_id}`);
    } else {
      console.log('⚠️  קובץ serviceAccountKey.json לא נמצא');
    }
  } catch (error) {
    console.error('❌ שגיאה באתחול Firebase עם serviceAccountKey.json:', error instanceof Error ? error.message : error);
  }
}

// אם Firebase לא הצליח להתאתחל, השתמש ב-Mock
if (!db) {
  console.warn('⚠️  ⚠️  ⚠️  ⚠️  ⚠️  ⚠️  ⚠️  ⚠️  ⚠️  ⚠️  ⚠️  ⚠️');
  console.warn('⚠️  אין חיבור ל-Firebase - משתמש בבסיס נתונים זמני!');
  console.warn('⚠️  הנתונים ימחקו כשהשרת יעצור!');
  console.warn('⚠️  ⚠️  ⚠️  ⚠️  ⚠️  ⚠️  ⚠️  ⚠️  ⚠️  ⚠️  ⚠️  ⚠️');
  console.warn('');
  console.warn('כדי להתחבר ל-Firebase:');
  console.warn('1. הורידי את קובץ ה-service account מ-Firebase Console');
  console.warn('2. שמי אותו בשם serviceAccountKey.json בתיקיית הפרויקט');
  console.warn('3. או הגדירי את המשתנה GOOGLE_APPLICATION_CREDENTIALS');
  console.warn('');
  
  db = new MockFirestore();
  firebaseAdmin = null;
  isRealFirebase = false;
}

// פונקציה לבדיקת סטטוס החיבור
export function getConnectionStatus() {
  return {
    isConnected: isRealFirebase,
    connectionType: isRealFirebase ? 'Firebase Firestore' : 'Mock Database',
    message: isRealFirebase ? 
      'מחובר לבסיס נתונים אמיתי של Firebase' : 
      'משתמש בבסיס נתונים זמני - הנתונים לא נשמרים!'
  };
}

export { db, firebaseAdmin as admin, isRealFirebase };
export type { MockFirestore };