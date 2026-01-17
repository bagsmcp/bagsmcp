import { z } from 'zod';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Define environment schema
const envSchema = z.object({
  BAGS_API_KEY: z.string().min(1, 'BAGS_API_KEY is required. Get your API key from https://dev.bags.fm'),
  SOLANA_PRIVATE_KEY: z.string().min(1, 'SOLANA_PRIVATE_KEY is required. Must be base58 encoded.'),
  SOLANA_RPC_URL: z.string().url('SOLANA_RPC_URL must be a valid URL').default('https://api.mainnet-beta.solana.com'),
  LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']).default('info'),
});

// Parse and validate environment
export type Config = z.infer<typeof envSchema>;

let config: Config;

try {
  config = envSchema.parse(process.env);
} catch (error) {
  if (error instanceof z.ZodError) {
    console.error('❌ Environment configuration error:');
    error.errors.forEach((err) => {
      console.error(`  - ${err.path.join('.')}: ${err.message}`);
    });
    console.error('\nPlease check your .env file or environment variables.');
    console.error('See .env.example for required variables.\n');
    process.exit(1);
  }
  throw error;
}

export { config };
