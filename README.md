# Parking Server (TypeScript)

שרת Node.js Express פשוט לאחסון מקומות חניה והחזרת המקום הקרוב ביותר למיקום נתון. משתמש ב-Firestore דרך `firebase-admin` כאשר יש אישורים, ונופל לבסיס נתונים זיכרון זמני לפיתוח מקומי.

## נתיבי API

### הוספת חניה
**POST /api/parking/add**
```json
{
  "name": "חניון דיזנגוף סנטר",
  "latitude": 32.0853,
  "longitude": 34.7818,
  "capacity": 500
}
```

### מציאת חניות קרובות  
**GET /api/parking/nearest**
- פרמטרים: `lat`, `lng`, `limit` (אופציונלי), `radius` (אופציונלי במטרים)
- דוגמה: `/api/parking/nearest?lat=32.0853&lng=34.7818&limit=3&radius=1000`

### קבלת כל החניות
**GET /api/parking/all**

## הפעלה מהירה

1. התקנת תלויות:
```powershell
npm install
```

2. הרצה במצב פיתוח (משתמש בבסיס נתונים זיכרון אם אין אישורי Firebase):
```powershell
npm run dev
```

3. בניית הפרויקט והפעלה:
```powershell
npm run build
npm start
```

4. לשימוש עם Firestore אמיתי:
   - הגדר משתנה סביבה `GOOGLE_APPLICATION_CREDENTIALS` לנתיב קובץ JSON של חשבון שירות
   - או הנח קובץ `serviceAccountKey.json` בשורש הפרויקט

## דוגמאות שימוש

### הוספת חניה (PowerShell):
```powershell
$body = @{
    name = "חניון אילון"
    latitude = 32.0853
    longitude = 34.7818
    capacity = 200
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:3000/api/parking/add" -Method Post -Body $body -ContentType "application/json"
```

### חיפוש חניות קרובות:
```powershell
Invoke-RestMethod -Uri "http://localhost:3000/api/parking/nearest?lat=32.0853&lng=34.7818&limit=3"
```
