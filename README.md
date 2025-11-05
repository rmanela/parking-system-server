# EasyPark Server

Backend server for the EasyPark parking management system.

## Features

- 🚗 Parking management (add, update, find)
- 📍 Location-based parking search
- 🗺️ Google Maps integration
- 🔥 Firebase Firestore database
- 🌐 RESTful API

## Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Setup environment variables:
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. Add Firebase service account key:
   - Download `serviceAccountKey.json` from Firebase Console
   - Place it in the project root

## Development

```bash
npm run dev
```

## Production

```bash
npm run build
npm start
```

## API Endpoints

### GET /
Health check endpoint

### POST /add-parking
Add a new parkinxxxxxxxxx```json
{
  "lat": 32.0855,
  "lng": 34.7820,
  "כתובת": "רחוב הרצל 15, תל אביב",
  "מחיר": 20,
  "פנויות_עכשיו": true
}
```

### PUT /update-parking/:id
Update existing parking spot

### POST /nearest-parking
Find nearest parkinxxxxxxxxxx``json
{
  "address": "תל אביב"
}
```

## Environment Variables

See `.env.example` for required environment variables.

## License

MIT