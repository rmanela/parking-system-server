# 🔥 הוראות להתחברות ל-Firebase

## למה צריך Firebase?
- החניות יישמרו באמת (לא נמחקות)
- אפשר לגשת אליהן מכל מקום
- יש גיבוי אוטומטי

## שלבי ההתקנה:

### 1. ליצור פרויקט Firebase
1. לכי ל: https://console.firebase.google.com/
2. לחצי "Create a project"
3. בחרי שם לפרויקט (למשל: "parking-management")

### 2. להפעיל Firestore
1. בתפריט השמאלי - "Firestore Database"
2. לחצי "Create database"
3. בחרי "Start in test mode"

### 3. להוריד קובץ מפתח
1. Project Settings (גלגל השיניים)
2. Service accounts
3. "Generate new private key"
4. שמרי את הקובץ בשם: `serviceAccountKey.json`
5. העתיקי אותו לתיקיית הפרויקט שלך

### 4. לאתחל מחדש את השרת
```bash
npm run dev
```

## אחרי זה:
✅ החניות יישמרו באמת
✅ לא יימחקו כשהשרת נעצר
✅ אפשר לגשת אליהן מכל מקום