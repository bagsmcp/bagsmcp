import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { getBagsClient } from '../lib/bags-client.js';
import { logger } from '../lib/logger.js';
import { handleToolError, formatSuccessResponse } from '../lib/error-handler.js';
import { PublicKeySchema } from '../lib/schemas.js';
import { LAMPORTS_PER_SOL } from '@solana/web3.js';

export function registerPartnerTools(server: McpServer) {
  // Tool 1: create_partner_config
  server.tool(
    'create_partner_config',
    'Create a partner configuration to earn 25% of platform fees. Returns a transaction to sign and broadcast. Note: Only ONE partner key allowed per wallet.',
    {
      partnerWallet: PublicKeySchema.optional().describe('Partner wallet address (defaults to configured wallet)'),
    },
    async ({ partnerWallet }) => {
      try {
        const client = getBagsClient();
        const wallet = partnerWallet || client.getPublicKey();

        logger.info({ tool: 'create_partner_config', partnerWallet: wallet }, 'Creating partner config');

        const response = await client.request('/fee-share/partner-config/creation-tx', 'POST', {
          partnerWallet: wallet,
        });

        logger.info({ tool: 'create_partner_config' }, 'Partner config transaction generated');
        return formatSuccessResponse({
          ...response,
          partnerWallet: wallet,
          note: 'Sign and broadcast this transaction to create your partner key. You can only have ONE partner key per wallet.',
        });
      } catch (error) {
        return handleToolError('create_partner_config', error);
      }
    }
  );

  // Tool 2: get_partner_stats
  server.tool(
    'get_partner_stats',
    'Get partner fee statistics showing claimed and unclaimed fees. Returns amounts in both lamports and SOL.',
    {
      partner: PublicKeySchema.optional().describe('Partner wallet address (defaults to configured wallet)'),
    },
    async ({ partner }) => {
      try {
        const client = getBagsClient();
        const wallet = partner || client.getPublicKey();

        logger.info({ tool: 'get_partner_stats', partner: wallet }, 'Fetching partner stats');

        const response = await client.request(`/fee-share/partner-config/stats?partner=${wallet}`);

        // Convert lamports to SOL for readability
        const claimedSol = Number(response.claimedFees) / LAMPORTS_PER_SOL;
        const unclaimedSol = Number(response.unclaimedFees) / LAMPORTS_PER_SOL;

        logger.info({ tool: 'get_partner_stats', claimedSol, unclaimedSol }, 'Fetched partner stats');

        return formatSuccessResponse({
          partner: wallet,
          claimedFeesLamports: response.claimedFees,
          unclaimedFeesLamports: response.unclaimedFees,
          claimedFeesSol: claimedSol,
          unclaimedFeesSol: unclaimedSol,
        });
      } catch (error) {
        return handleToolError('get_partner_stats', error);
      }
    }
  );

  // Tool 3: get_partner_claim_transactions
  server.tool(
    'get_partner_claim_transactions',
    'Generate transactions to claim accumulated partner fees. Returns array of transactions. The LAST transaction must be executed last as it withdraws from the vault.',
    {
      partnerWallet: PublicKeySchema.optional().describe('Partner wallet address (defaults to configured wallet)'),
    },
    async ({ partnerWallet }) => {
      try {
        const client = getBagsClient();
        const wallet = partnerWallet || client.getPublicKey();

        logger.info({ tool: 'get_partner_claim_transactions', partnerWallet: wallet }, 'Generating partner claim transactions');

        const response = await client.request('/fee-share/partner-config/claim-tx', 'POST', {
          partnerWallet: wallet,
        });

        logger.info({ tool: 'get_partner_claim_transactions', txCount: response?.transactions?.length }, 'Generated partner claim transactions');

        return formatSuccessResponse({
          ...response,
          partnerWallet: wallet,
          note: 'Execute transactions in order. The LAST transaction must be executed last as it withdraws funds from the user vault.',
        });
      } catch (error) {
        return handleToolError('get_partner_claim_transactions', error);
      }
    }
  );

  logger.info('Registered 3 partner management tools');
}
