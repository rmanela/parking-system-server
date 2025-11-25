import axios from 'axios';

export class NedarimPlusService {
  static async createToken({
    mosad,
    apiValid,
    cardNumber,
    expMonth,
    expYear,
    holderName,
    zeout,
    phone,
    mail
  }: {
    mosad: string;
    apiValid: string;
    cardNumber: string;
    expMonth: string;
    expYear: string;
    holderName: string;
    zeout?: string;
    phone?: string;
    mail?: string;
  }) {
    const url = 'https://www.matara.pro/nedarimplus/iframe/';
    const params = new URLSearchParams({
      Mosad: mosad,
      ApiValid: apiValid,
      PaymentType: 'CreateToken',
      CardNumber: cardNumber,
      Tokef: `${expMonth}/${expYear}`,
      Name: holderName,
      Zeout: zeout || '',
      Phone: phone || '',
      Mail: mail || '',
      CVV: '' // אסור לשמור, לא חובה
    });
    try {
      const response = await axios.post(url, params, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
      });
      // יש לעבד את התגובה לפי הפורמט של נדרים פלוס
      return response.data;
    } catch (error) {
      throw error;
    }
  }
}
