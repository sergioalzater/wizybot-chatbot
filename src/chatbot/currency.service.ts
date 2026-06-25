import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

@Injectable()
export class CurrencyService {
  constructor(private configService: ConfigService) {}

  /**
   * Converts a given amount from one currency to another using Open Exchange Rates API.
   * Note: The free plan of Open Exchange Rates only allows USD as base currency.
   * If 'from' is not USD, we convert it to USD first, then to the 'to' currency.
   */
  async convertCurrencies(amount: number, from: string, to: string): Promise<number> {
    const appId = this.configService.get<string>('OPEN_EXCHANGE_APP_ID');
    if (!appId) {
      throw new HttpException('Open Exchange App ID is not configured', HttpStatus.INTERNAL_SERVER_ERROR);
    }

    try {
      const response = await axios.get(`https://openexchangerates.org/api/latest.json?app_id=${appId}`);
      const rates = response.data.rates;

      if (!rates[from]) throw new Error(`Invalid source currency: ${from}`);
      if (!rates[to]) throw new Error(`Invalid target currency: ${to}`);

      // Convert from -> USD -> to
      const amountInUsd = amount / rates[from];
      const convertedAmount = amountInUsd * rates[to];

      return convertedAmount;
    } catch (error) {
      console.error('Error converting currencies:', error.message);
      throw new HttpException('Currency conversion failed', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}
