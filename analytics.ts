import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { getBagsClient } from '../lib/bags-client.js';
import { logger } from '../lib/logger.js';
import { handleToolError, formatSuccessResponse } from '../lib/error-handler.js';
import { TokenMintSchema, PublicKeySchema } from '../lib/schemas.js';

export function registerAnalyticsTools(server: McpServer) {
  // Tool 1: get_claim_events
  server.tool(
    'get_claim_events',
    'Get paginated claim transaction history for a token. Returns events with wallet, amount, signature, and timestamp.',
    {
      tokenMint: TokenMintSchema.describe('Token mint public key'),
      limit: z.number().int().min(1).max(100).default(100).describe('Number of events to return (1-100, default: 100)'),
      offset: z.number().int().min(0).default(0).describe('Offset for pagination (default: 0)'),
    },
    async ({ tokenMint, limit, offset }) => {
      try {
        logger.info({ tool: 'get_claim_events', tokenMint, limit, offset }, 'Fetching claim events');

        const client = getBagsClient();
        const response = await client.request(
          `/fee-share/token/claim-events?tokenMint=${tokenMint}&limit=${limit}&offset=${offset}`
        );

        logger.info({ tool: 'get_claim_events', eventCount: response?.length }, 'Fetched claim events');
        return formatSuccessResponse(response);
      } catch (error) {
        return handleToolError('get_claim_events', error);
      }
    }
  );

  // Tool 2: get_pool_config_keys
  server.tool(
    'get_pool_config_keys',
    'Get Meteora DBC pool configuration keys for fee claimer vaults. Returns the first pool config key matching each vault.',
    {
      feeClaimerVaults: z.array(PublicKeySchema)
        .min(1, 'At least one fee claimer vault required')
        .describe('Array of fee claimer vault public keys'),
    },
    async ({ feeClaimerVaults }) => {
      try {
        logger.info({ tool: 'get_pool_config_keys', vaultCount: feeClaimerVaults.length }, 'Fetching pool config keys');

        const client = getBagsClient();
        const response = await client.request('/token-launch/state/pool-config', 'POST', {
          feeClaimerVaults,
        });

        logger.info({ tool: 'get_pool_config_keys', configCount: response?.poolConfigKeys?.length }, 'Fetched pool config keys');
        return formatSuccessResponse(response);
      } catch (error) {
        return handleToolError('get_pool_config_keys', error);
      }
    }
  );

  logger.info('Registered 2 analytics tools');
}
