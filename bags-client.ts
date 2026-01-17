import { Connection, Keypair } from '@solana/web3.js';
import bs58 from 'bs58';
import { config } from '../config.js';
import { logger } from './logger.js';

// Bags SDK client wrapper
export class BagsClient {
  private apiKey: string;
  private keypair: Keypair;
  private connection: Connection;
  private baseUrl: string = 'https://api.bags.fm';

  constructor() {
    this.apiKey = config.BAGS_API_KEY;

    // Initialize Solana keypair from base58 private key
    try {
      const privateKeyBytes = bs58.decode(config.SOLANA_PRIVATE_KEY);
      this.keypair = Keypair.fromSecretKey(privateKeyBytes);
      logger.info({ publicKey: this.keypair.publicKey.toString() }, 'Initialized Solana keypair');
    } catch (error) {
      logger.error({ error }, 'Failed to decode private key');
      throw new Error('Invalid SOLANA_PRIVATE_KEY: must be base58 encoded');
    }

    // Initialize Solana connection
    this.connection = new Connection(config.SOLANA_RPC_URL, 'confirmed');
    logger.info({ rpcUrl: config.SOLANA_RPC_URL }, 'Initialized Solana connection');
  }

  // Get API headers
  private getHeaders(): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      'x-api-key': this.apiKey,
    };
  }

  // Generic API request method
  async request<T = any>(
    endpoint: string,
    method: 'GET' | 'POST' = 'GET',
    body?: any
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;

    logger.debug({ method, url, body }, 'Making Bags API request');

    try {
      const response = await fetch(url, {
        method,
        headers: this.getHeaders(),
        body: body ? JSON.stringify(body) : undefined,
      });

      const data: any = await response.json();

      // Log rate limit headers
      const rateLimitRemaining = response.headers.get('X-RateLimit-Remaining');
      const rateLimitReset = response.headers.get('X-RateLimit-Reset');

      if (rateLimitRemaining) {
        logger.debug({
          rateLimitRemaining,
          rateLimitReset
        }, 'Rate limit info');
      }

      if (!data.success) {
        logger.error({ endpoint, error: data.error }, 'Bags API error');
        throw new Error(data.error || 'API request failed');
      }

      logger.debug({ endpoint, response: data.response }, 'Bags API response');
      return data.response as T;
    } catch (error) {
      logger.error({ endpoint, error }, 'Bags API request failed');
      throw error;
    }
  }

  // Getter methods for internal objects
  getKeypair(): Keypair {
    return this.keypair;
  }

  getConnection(): Connection {
    return this.connection;
  }

  getPublicKey(): string {
    return this.keypair.publicKey.toString();
  }
}

// Singleton instance
let bagsClientInstance: BagsClient | null = null;

export function getBagsClient(): BagsClient {
  if (!bagsClientInstance) {
    bagsClientInstance = new BagsClient();
  }
  return bagsClientInstance;
}
