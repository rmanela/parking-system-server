const http = require('http');

const sampleParkingSpots = [
    {
        name: "חניון דיזנגוף סנטר",
        lat: 32.0742,
        lng: 34.7742,
        availableSpots: 50,
        totalSpots: 100
    },
    {
        name: "חניון אזרילי",
        lat: 32.0853,
        lng: 34.7818,
        availableSpots: 30,
        totalSpots: 80
    },
    {
        name: "חניון הבימה",
        lat: 32.0794,
        lng: 34.7769,
        availableSpots: 20,
        totalSpots: 60
    },
    {
        name: "חניון רוטשילד",
        lat: 32.0670,
        lng: 34.7732,
        availableSpots: 40,
        totalSpots: 120
    },
    {
        name: "חניון שרונה",
        lat: 32.0647,
        lng: 34.7907,
        availableSpots: 80,
        totalSpots: 200
    }
];

async function addParkingSpot(parking) {
    return new Promise((resolve, reject) => {
        const data = JSON.stringify(parking);
        
        const options = {
            hostname: 'localhost',
            port: 3001,
            path: '/api/parking/add',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': data.length
            }
        };

        const req = http.request(options, (res) => {
            let responseData = '';
            
            res.on('data', (chunk) => {
                responseData += chunk;
            });
            
            res.on('end', () => {
                console.log(`✅ נוסף: ${parking.name}`);
                console.log(`תגובה: ${responseData}\n`);
                resolve(responseData);
            });
        });

        req.on('error', (err) => {
            console.error(`❌ שגיאה בהוספת ${parking.name}:`, err.message);
            reject(err);
        });

        req.write(data);
        req.end();
    });
}

async function addAllSampleData() {
    console.log('🚀 מתחיל להוסיף נתוני דוגמה...\n');
    
    for (const parking of sampleParkingSpots) {
        try {
            await addParkingSpot(parking);
            // המתנה קצרה בין הבקשות
            await new Promise(resolve => setTimeout(resolve, 100));
        } catch (error) {
            console.error('שגיאה:', error.message);
        }
    }
    
    console.log('✅ סיימתי להוסיף את כל הנתונים!');
    console.log('עכשיו אפשר לבדוק את הפונקציונליות עם:');
    console.log('- GET http://localhost:3001/api/parking/nearest?lat=32.0742&lng=34.7742');
    console.log('- POST http://localhost:3001/api/parking/search עם כתובת ב-body');
}

addAllSampleData();