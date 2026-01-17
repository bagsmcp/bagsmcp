import { z } from 'zod';

// Solana public key validation (base58 encoded, 32-44 chars typically)
export const PublicKeySchema = z
  .string()
  .min(32, 'Public key must be at least 32 characters')
  .max(44, 'Public key must be at most 44 characters')
  .regex(/^[1-9A-HJ-NP-Za-km-z]+$/, 'Public key must be valid base58');

// Social provider enumeration
export const ProviderSchema = z.enum([
  'twitter',
  'kick',
  'github',
  'instagram',
  'tiktok',
  'onlyfans',
  'apple',
  'google',
  'email',
  'solana',
]);

export type Provider = z.infer<typeof ProviderSchema>;

// Basis points (0-10000 where 10000 = 100%)
export const BpsSchema = z
  .number()
  .int('Basis points must be an integer')
  .min(0, 'Basis points must be at least 0')
  .max(10000, 'Basis points must be at most 10000');

// Lamports (positive integer as string to support bigint)
export const LamportsSchema = z
  .string()
  .regex(/^\d+$/, 'Lamports must be a positive integer string');

// Token mint address
export const TokenMintSchema = PublicKeySchema;

// Fee share claimer
export const FeeShareClaimerSchema = z.object({
  username: z.string().min(1, 'Username is required'),
  provider: ProviderSchema,
  bps: BpsSchema,
});

export type FeeShareClaimer = z.infer<typeof FeeShareClaimerSchema>;

// Slippage mode
export const SlippageModeSchema = z.enum(['auto', 'manual']).default('auto');

// Wallet lookup item for bulk queries
export const WalletLookupItemSchema = z.object({
  username: z.string().min(1, 'Username is required'),
  provider: ProviderSchema,
});

export type WalletLookupItem = z.infer<typeof WalletLookupItemSchema>;
