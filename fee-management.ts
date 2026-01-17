import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { getBagsClient } from '../lib/bags-client.js';
import { logger } from '../lib/logger.js';
import { handleToolError, formatSuccessResponse } from '../lib/error-handler.js';
import { TokenMintSchema, PublicKeySchema, ProviderSchema, WalletLookupItemSchema } from '../lib/schemas.js';

export function registerFeeManagementTools(server: McpServer) {
  // Tool 1: get_fee_share_wallet
  server.tool(
    'get_fee_share_wallet',
    'Resolve a social media account to its Solana wallet address for fee sharing. Supported providers: twitter, kick, github, instagram, tiktok, onlyfans, and more.',
    {
      provider: ProviderSchema.describe('Social media provider'),
      username: z.string().min(1).describe('Username on the social platform'),
    },
    async ({ provider, username }) => {
      try {
        logger.info({ tool: 'get_fee_share_wallet', provider, username }, 'Looking up fee share wallet');

        const client = getBagsClient();
        const response = await client.request(
          `/token-launch/fee-share/wallet/v2?provider=${provider}&username=${encodeURIComponent(username)}`
        );

        logger.info({ tool: 'get_fee_share_wallet', wallet: response }, 'Fetched fee share wallet');
        return formatSuccessResponse({ provider, username, wallet: response });
      } catch (error) {
        return handleToolError('get_fee_share_wallet', error);
      }
    }
  );

  // Tool 2: get_fee_share_wallets_bulk
  server.tool(
    'get_fee_share_wallets_bulk',
    'Resolve multiple social media accounts to Solana wallet addresses in a single request. Supports 1-100 lookups. No duplicate provider+username pairs allowed.',
    {
      lookups: z.array(WalletLookupItemSchema)
        .min(1, 'At least one lookup required')
        .max(100, 'Maximum 100 lookups allowed')
        .describe('Array of username and provider pairs to look up'),
    },
    async ({ lookups }) => {
      try {
        // Check for duplicates
        const seen = new Set<string>();
        for (const lookup of lookups) {
          const key = `${lookup.provider}:${lookup.username}`;
          if (seen.has(key)) {
            throw new Error(`Duplicate lookup found: ${lookup.provider}:${lookup.username}`);
          }
          seen.add(key);
        }

        logger.info({ tool: 'get_fee_share_wallets_bulk', count: lookups.length }, 'Bulk looking up fee share wallets');

        const client = getBagsClient();
        const response = await client.request('/token-launch/fee-share/wallet/v2/bulk', 'POST', lookups);

        logger.info({ tool: 'get_fee_share_wallets_bulk', count: response?.length }, 'Fetched fee share wallets');
        return formatSuccessResponse(response);
      } catch (error) {
        return handleToolError('get_fee_share_wallets_bulk', error);
      }
    }
  );

  // Tool 3: get_claim_transactions
  server.tool(
    'get_claim_transactions',
    'Generate fee claim transactions for a token. Returns array of base58 transactions. The LAST transaction must be executed last as it withdraws from the vault.',
    {
      feeClaimer: PublicKeySchema.describe('Fee claimer wallet address'),
      tokenMint: TokenMintSchema.describe('Token mint public key'),
      claimVirtualPoolFees: z.boolean().default(true).describe('Claim fees from virtual pool'),
      claimDammV2Fees: z.boolean().default(true).describe('Claim fees from DAMM v2'),
      isCustomFeeVault: z.boolean().optional().describe('Using custom fee vault (optional)'),
    },
    async ({ feeClaimer, tokenMint, claimVirtualPoolFees, claimDammV2Fees, isCustomFeeVault }) => {
      try {
        logger.info({ tool: 'get_claim_transactions', feeClaimer, tokenMint }, 'Generating claim transactions');

        const client = getBagsClient();
        const response = await client.request('/token-launch/claim-txs/v2', 'POST', {
          feeClaimer,
          tokenMint,
          claimVirtualPoolFees,
          claimDammV2Fees,
          isCustomFeeVault,
        });

        logger.info({ tool: 'get_claim_transactions', txCount: response?.transactions?.length }, 'Generated claim transactions');
        return formatSuccessResponse({
          ...response,
          note: 'Execute transactions in order. The LAST transaction must be executed last as it withdraws from the user vault.',
        });
      } catch (error) {
        return handleToolError('get_claim_transactions', error);
      }
    }
  );

  // Tool 4: get_claim_stats
  server.tool(
    'get_claim_stats',
    'Get claim statistics for a token showing all fee claimers and their total claimed amounts.',
    {
      tokenMint: TokenMintSchema.describe('Token mint public key'),
    },
    async ({ tokenMint }) => {
      try {
        logger.info({ tool: 'get_claim_stats', tokenMint }, 'Fetching claim stats');

        const client = getBagsClient();
        const response = await client.request(`/token-launch/claim-stats?tokenMint=${tokenMint}`);

        logger.info({ tool: 'get_claim_stats', claimerCount: response?.length }, 'Fetched claim stats');
        return formatSuccessResponse(response);
      } catch (error) {
        return handleToolError('get_claim_stats', error);
      }
    }
  );

  logger.info('Registered 4 fee management tools');
}
