import NodeGeocoder from 'node-geocoder';
import { GeocodeResult } from './types/parking.types';

// הגדרת ספק הגיאוקודינג
const geocoder = NodeGeocoder({
  provider: 'openstreetmap',
  formatter: null
});

/**
 * מפה של כתובות ידועות לקואורדינטות (fallback)
 */
const KNOWN_ADDRESSES: { [key: string]: { latitude: number; longitude: number; formattedAddress: string } } = {
  // תל אביב - מקומות מרכזיים
  'dizengoff street, tel aviv': { latitude: 32.0853, longitude: 34.7818, formattedAddress: 'Dizengoff Street, Tel Aviv, Israel' },
  'dizengoff, tel aviv': { latitude: 32.0853, longitude: 34.7818, formattedAddress: 'Dizengoff Street, Tel Aviv, Israel' },
  'rothschild boulevard, tel aviv': { latitude: 32.0638, longitude: 34.7743, formattedAddress: 'Rothschild Boulevard, Tel Aviv, Israel' },
  'rothschild, tel aviv': { latitude: 32.0638, longitude: 34.7743, formattedAddress: 'Rothschild Boulevard, Tel Aviv, Israel' },
  'ben gurion, tel aviv': { latitude: 32.0668, longitude: 34.7647, formattedAddress: 'Ben Gurion Boulevard, Tel Aviv, Israel' },
  'allenby street, tel aviv': { latitude: 32.0668, longitude: 34.7647, formattedAddress: 'Allenby Street, Tel Aviv, Israel' },
  'habima square, tel aviv': { latitude: 32.0754, longitude: 34.7803, formattedAddress: 'Habima Square, Tel Aviv, Israel' },
  'tel aviv': { latitude: 32.0853, longitude: 34.7818, formattedAddress: 'Tel Aviv, Israel' },
  
  // עברית עם תרגום
  'דיזנגוף, תל אביב': { latitude: 32.0853, longitude: 34.7818, formattedAddress: 'Dizengoff Street, Tel Aviv, Israel' },
  'רוטשילד, תל אביב': { latitude: 32.0638, longitude: 34.7743, formattedAddress: 'Rothschild Boulevard, Tel Aviv, Israel' },
  'בן גוריון, תל אביב': { latitude: 32.0668, longitude: 34.7647, formattedAddress: 'Ben Gurion Boulevard, Tel Aviv, Israel' },
  'הבימה, תל אביב': { latitude: 32.0754, longitude: 34.7803, formattedAddress: 'Habima Square, Tel Aviv, Israel' },
  'תל אביב': { latitude: 32.0853, longitude: 34.7818, formattedAddress: 'Tel Aviv, Israel' },
  
  // ירושלים
  'jerusalem': { latitude: 31.7683, longitude: 35.2137, formattedAddress: 'Jerusalem, Israel' },
  'ירושלים': { latitude: 31.7683, longitude: 35.2137, formattedAddress: 'Jerusalem, Israel' },
  
  // חיפה
  'haifa': { latitude: 32.7940, longitude: 34.9896, formattedAddress: 'Haifa, Israel' },
  'חיפה': { latitude: 32.7940, longitude: 34.9896, formattedAddress: 'Haifa, Israel' }
};

/**
 * חיפוש בכתובות הידועות
 */
function findInKnownAddresses(address: string): GeocodeResult | null {
  const normalizedAddress = address.toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/,\s*israel$/i, '')
    .replace(/,\s*ישראל$/i, '')
    .trim();
  
  console.log(`🔍 מחפש בכתובות ידועות: "${normalizedAddress}"`);
  
  for (const [known, coords] of Object.entries(KNOWN_ADDRESSES)) {
    if (normalizedAddress.includes(known) || known.includes(normalizedAddress)) {
      console.log(`✅ נמצא בכתובות ידועות: ${known} -> ${coords.formattedAddress}`);
      return {
        latitude: coords.latitude,
        longitude: coords.longitude,
        formattedAddress: coords.formattedAddress,
        city: 'Tel Aviv',
        country: 'Israel'
      };
    }
  }
  
  return null;
}
function preprocessHebrewAddress(address: string): string[] {
  // מילון תרגום עברית-אנגלית של עירים ומקומות מפורסמים
  const hebrewToEnglish: { [key: string]: string } = {
    // ערים
    'תל אביב': 'Tel Aviv',
    'תל-אביב': 'Tel Aviv',
    'ירושלים': 'Jerusalem',
    'חיפה': 'Haifa',
    'באר שבע': 'Beer Sheva',
    'פתח תקווה': 'Petah Tikva',
    'ראשון לציון': 'Rishon LeZion',
    'נתניה': 'Netanya',
    'אשדוד': 'Ashdod',
    'חולון': 'Holon',
    'בת ים': 'Bat Yam',
    'רמת גן': 'Ramat Gan',
    'גבעתיים': 'Givatayim',
    'הרצליה': 'Herzliya',
    
    // רחובות מפורסמים בתל אביב
    'דיזנגוף': 'Dizengoff',
    'שדרות רוטשילד': 'Rothschild Boulevard',
    'רוטשילד': 'Rothschild',
    'בן יהודה': 'Ben Yehuda',
    'אלנבי': 'Allenby',
    'שינקין': 'Sheinkin',
    'בן גוריון': 'Ben Gurion',
    'יפו': 'Jaffa',
    'הבימה': 'Habima',
    'כיכר הבימה': 'Habima Square',
    'דרך נמיר': 'Namir Road',
    'שדרות שאול המלך': 'Shaul HaMelech Boulevard',
    'שאול המלך': 'Shaul HaMelech',
    'קיבוץ גלויות': 'Kibbutz Galuyot',
    'ארלוזורוב': 'Arlozorov',
    'בגרוזנברג': 'Bagritzky',
    'פרישמן': 'Frishman',
    'גורדון': 'Gordon',
    'בוגרשוב': 'Bograshov',
    'מזא"ה': 'Maze',
    
    // מילים נפוצות
    'רחוב': 'Street',
    'שדרות': 'Boulevard',
    'כיכר': 'Square',
    'דרך': 'Road',
    'מרכז': 'Center',
    'קניון': 'Mall',
    'חניון': 'Parking',
    'תחנה מרכזית': 'Central Station',
    'נמל תעופה': 'Airport',
    'ישראל': 'Israel'
  };

  // יצירת מספר גרסאות של הכתובת
  const variations: string[] = [];
  
  // גרסה מקורית
  variations.push(address);
  
  // תרגום מילים עבריות לאנגלית
  let translatedAddress = address;
  Object.entries(hebrewToEnglish).forEach(([hebrew, english]) => {
    const regex = new RegExp(hebrew, 'gi');
    translatedAddress = translatedAddress.replace(regex, english);
  });
  
  // הוספת Israel אם אין
  if (!translatedAddress.toLowerCase().includes('israel')) {
    translatedAddress += ', Israel';
  }
  
  variations.push(translatedAddress);
  
  // גרסה עם הוספת Tel Aviv אם לא מוזכרת עיר
  const cities = ['tel aviv', 'jerusalem', 'haifa', 'beer sheva', 'petah tikva', 'rishon lezion', 'netanya'];
  const hasCity = cities.some(city => translatedAddress.toLowerCase().includes(city));
  
  if (!hasCity && !translatedAddress.toLowerCase().includes('israel')) {
    variations.push(`${translatedAddress}, Tel Aviv, Israel`);
  }
  
  // גרסה פשוטה - רק שם הרחוב והעיר
  const simplified = translatedAddress
    .replace(/\d+/g, '') // הסרת מספרים
    .replace(/,/g, ' ')
    .split(' ')
    .filter(word => word.length > 2)
    .slice(0, 3)
    .join(' ') + ', Israel';
  
  variations.push(simplified);
  
  console.log(`🔄 גרסאות כתובת עבור "${address}":`, variations);
  
  return [...new Set(variations)]; // הסרת כפילויות
}

/**
 * המרת כתובת לקואורדינטות עם תמיכה בעברית
 * @param address הכתובת להמרה
 * @returns קואורדינטות או null אם לא נמצא
 */
export async function geocodeAddress(address: string): Promise<GeocodeResult | null> {
  try {
    console.log(`🔍 מחפש קואורדינטות עבור: "${address}"`);
    
    // יצירת גרסאות שונות של הכתובת
    const addressVariations = preprocessHebrewAddress(address);
    
    // ניסיון לחפש עם כל גרסה
    for (const variation of addressVariations) {
      try {
        console.log(`🔄 מנסה עם: "${variation}"`);
        const results = await geocoder.geocode(variation);
        
        if (results && results.length > 0) {
          const result = results[0];
          
          if (result.latitude && result.longitude) {
            const geocodeResult: GeocodeResult = {
              latitude: result.latitude,
              longitude: result.longitude,
              formattedAddress: result.formattedAddress || variation,
              city: result.city,
              country: result.country
            };
            
            console.log(`✅ נמצא עם "${variation}": ${geocodeResult.formattedAddress} (${geocodeResult.latitude}, ${geocodeResult.longitude})`);
            return geocodeResult;
          }
        }
      } catch (variationError) {
        console.log(`⚠️ גרסה "${variation}" נכשלה:`, variationError instanceof Error ? variationError.message : variationError);
        continue;
      }
    }
    
    console.log(`❌ לא נמצאו תוצאות עבור אף אחת מהגרסאות של: "${address}"`);
    return null;
    
  } catch (error) {
    console.error('❌ שגיאה בגיאוקודינג:', error);
    return null;
  }
}

/**
 * בדיקה אם כתובת נראית כמו כתובת ישראלית
 * @param address הכתובת לבדיקה
 * @returns true אם נראה כמו כתובת ישראלית
 */
function looksLikeIsraeliAddress(address: string): boolean {
  const hebrewPattern = /[\u0590-\u05FF]/; // תווים עבריים
  const israelCities = [
    'תל אביב', 'ירושלים', 'חיפה', 'באר שבע', 'פתח תקווה', 'ראשון לציון',
    'tel aviv', 'jerusalem', 'haifa', 'israel', 'דיזנגוף', 'רוטשילד'
  ];
  
  const hasHebrew = hebrewPattern.test(address);
  const hasIsraeliTerms = israelCities.some(city => 
    address.toLowerCase().includes(city.toLowerCase())
  );
  
  return hasHebrew || hasIsraeliTerms;
}

/**
 * המרת קואורדינטות לכתובת (Reverse Geocoding)
 * @param lat קו רוחב
 * @param lng קו אורך  
 * @returns כתובת או null אם לא נמצא
 */
export async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  try {
    console.log(`🔍 מחפש כתובת עבור קואורדינטות: (${lat}, ${lng})`);
    
    const results = await geocoder.reverse({ lat, lon: lng });
    
    if (results && results.length > 0) {
      const address = results[0].formattedAddress;
      if (address) {
        console.log(`✅ נמצאה כתובת: ${address}`);
        return address;
      }
    }
    
    console.log(`❌ לא נמצאה כתובת עבור הקואורדינטות`);
    return null;
    
  } catch (error) {
    console.error('❌ שגיאה ב-reverse geocoding:', error);
    return null;
  }
}

/**
 * פונקציית עזר - המרת כתובת בעברית עם הצעות שיפור
 * @param address הכתובת בעברית
 * @returns תוצאה עם הצעות לשיפור
 */
export async function geocodeHebrewWithSuggestions(address: string): Promise<{
  result: GeocodeResult | null;
  suggestions: string[];
  originalAddress: string;
}> {
  const result = await geocodeAddress(address);
  
  // הצעות לשיפור אם לא נמצא
  const suggestions: string[] = [];
  
  if (!result && looksLikeIsraeliAddress(address)) {
    suggestions.push(`נסה להוסיף ", ישראל" בסוף הכתובת`);
    suggestions.push(`נסה לכתוב בעברית עם פסיקים: "רחוב [שם], [עיר]"`);
    suggestions.push(`נסה לכתוב באנגלית: למשל "Dizengoff Street, Tel Aviv"`);
    
    if (address.includes('דיזנגוף')) {
      suggestions.push(`נסה: "Dizengoff Street, Tel Aviv, Israel"`);
    }
    if (address.includes('רוטשילד')) {
      suggestions.push(`נסה: "Rothschild Boulevard, Tel Aviv, Israel"`);
    }
  }
  
  return {
    result,
    suggestions,
    originalAddress: address
  };
}