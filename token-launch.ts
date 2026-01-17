import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { getBagsClient } from '../lib/bags-client.js';
import { logger } from '../lib/logger.js';
import { handleToolError, formatSuccessResponse } from '../lib/error-handler.js';
import { TokenMintSchema, FeeShareClaimerSchema, PublicKeySchema } from '../lib/schemas.js';

export function registerTokenLaunchTools(server: McpServer) {
  // Tool 1: create_token_metadata
  server.tool(
    'create_token_metadata',
    'Create token metadata with image and details. Returns tokenMint, tokenMetadata, and IPFS URI for launching the token.',
    {
      name: z.string().max(32, 'Token name must be at most 32 characters').describe('Token name (max 32 characters)'),
      symbol: z.string().max(10, 'Token symbol must be at most 10 characters').describe('Token symbol (max 10 characters, will be converted to uppercase)'),
      description: z.string().max(1000, 'Description must be at most 1000 characters').describe('Token description (max 1000 characters)'),
      imageUrl: z.string().url('Must be a valid image URL').describe('Public URL to token image'),
      telegram: z.string().url().optional().describe('Telegram link (optional)'),
      twitter: z.string().optional().describe('Twitter handle (optional)'),
      website: z.string().url().optional().describe('Website URL (optional)'),
    },
    async ({ name, symbol, description, imageUrl, telegram, twitter, website }) => {
      try {
        logger.info({ tool: 'create_token_metadata', name, symbol }, 'Creating token metadata');

        const client = getBagsClient();
        const response = await client.request('/token-launch/create-token-info', 'POST', {
          name,
          symbol,
          description,
          imageUrl,
          telegram,
          twitter,
          website,
        });

        logger.info({ tool: 'create_token_metadata', tokenMint: response.tokenMint }, 'Token metadata created');
        return formatSuccessResponse(response);
      } catch (error) {
        return handleToolError('create_token_metadata', error);
      }
    }
  );

  // Tool 2: create_token_launch_transaction
  server.tool(
    'create_token_launch_transaction',
    'Generate a token launch transaction. Returns a base58 encoded transaction that must be signed and broadcast by the user.',
    {
      ipfs: z.string().url('Must be a valid IPFS URL').describe('IPFS URL of token metadata from create_token_metadata'),
      tokenMint: TokenMintSchema.describe('Token mint public key from create_token_metadata'),
      initialBuyLamports: z.number().int().positive().describe('Initial buy amount in lamports (1 SOL = 1000000000 lamports)'),
      configKey: PublicKeySchema.describe('Fee share configuration key from create_fee_share_config'),
      wallet: PublicKeySchema.optional().describe('Wallet initiating launch (defaults to configured wallet)'),
      tipLamports: z.number().int().positive().optional().describe('Priority fee amount in lamports (optional)'),
    },
    async ({ ipfs, tokenMint, initialBuyLamports, configKey, wallet, tipLamports }) => {
      try {
        logger.info({ tool: 'create_token_launch_transaction', tokenMint }, 'Creating launch transaction');

        const client = getBagsClient();
        const launchWallet = wallet || client.getPublicKey();

        const response = await client.request('/token-launch/create-launch-transaction', 'POST', {
          ipfs,
          tokenMint,
          wallet: launchWallet,
          initialBuyLamports,
          configKey,
          tipLamports,
        });

        logger.info({ tool: 'create_token_launch_transaction' }, 'Launch transaction created');
        return formatSuccessResponse({
          transaction: response,
          note: 'This transaction must be signed with your private key and broadcast to the Solana network.',
        });
      } catch (error) {
        return handleToolError('create_token_launch_transaction', error);
      }
    }
  );

  // Tool 3: get_token_creators
  server.tool(
    'get_token_creators',
    'Get the creators and their fee shares for a token. Returns array of creators with username, profile picture, royalty basis points, and wallet addresses.',
    {
      tokenMint: TokenMintSchema.describe('Token mint public key'),
    },
    async ({ tokenMint }) => {
      try {
        logger.info({ tool: 'get_token_creators', tokenMint }, 'Fetching token creators');

        const client = getBagsClient();
        const response = await client.request(`/token-launch/creator/v3?tokenMint=${tokenMint}`);

        logger.info({ tool: 'get_token_creators', count: response?.length }, 'Fetched token creators');
        return formatSuccessResponse(response);
      } catch (error) {
        return handleToolError('get_token_creators', error);
      }
    }
  );

  // Tool 4: create_fee_share_config
  server.tool(
    'create_fee_share_config',
    'Create a fee share configuration for token launch. Defines who receives fees and their percentages. Total basis points must equal 10,000 (100%). Maximum 100 claimers.',
    {
      claimers: z.array(FeeShareClaimerSchema)
        .min(1, 'At least one claimer required')
        .max(100, 'Maximum 100 claimers allowed')
        .describe('Array of fee claimers with username, provider, and basis points (bps)'),
    },
    async ({ claimers }) => {
      try {
        // Validate total BPS equals 10,000
        const totalBps = claimers.reduce((sum: number, c: any) => sum + c.bps, 0);
        if (totalBps !== 10000) {
          throw new Error(`Total basis points must equal 10,000 (100%). Current total: ${totalBps}`);
        }

        logger.info({ tool: 'create_fee_share_config', claimerCount: claimers.length }, 'Creating fee share config');

        const client = getBagsClient();
        const response = await client.request('/fee-share/config', 'POST', { claimers });

        logger.info({ tool: 'create_fee_share_config', configKey: response?.configKey }, 'Fee share config created');
        return formatSuccessResponse(response);
      } catch (error) {
        return handleToolError('create_fee_share_config', error);
      }
    }
  );

  // Tool 5: get_claimable_positions
  server.tool(
    'get_claimable_positions',
    'Get all claimable fee positions for a wallet. Returns positions from virtual pools and DAMM v2 with claimable amounts.',
    {
      wallet: PublicKeySchema.optional().describe('Wallet address (defaults to configured wallet)'),
    },
    async ({ wallet }) => {
      try {
        const client = getBagsClient();
        const checkWallet = wallet || client.getPublicKey();

        logger.info({ tool: 'get_claimable_positions', wallet: checkWallet }, 'Fetching claimable positions');

        const response = await client.request(`/token-launch/claimable-positions?wallet=${checkWallet}`);

        logger.info({ tool: 'get_claimable_positions', count: response?.length }, 'Fetched claimable positions');
        return formatSuccessResponse(response);
      } catch (error) {
        return handleToolError('get_claimable_positions', error);
      }
    }
  );

  logger.info('Registered 5 token launch tools');
}
