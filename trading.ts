import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { getBagsClient } from '../lib/bags-client.js';
import { logger } from '../lib/logger.js';
import { handleToolError, formatSuccessResponse } from '../lib/error-handler.js';
import { TokenMintSchema, PublicKeySchema, SlippageModeSchema, BpsSchema } from '../lib/schemas.js';

export function registerTradingTools(server: McpServer) {
  // Tool 1: get_trade_quote
  server.tool(
    'get_trade_quote',
    'Get a trading quote for swapping tokens. Returns expected amounts, price impact, route plan, and fees. Use this before creating a swap transaction.',
    {
      inputMint: TokenMintSchema.describe('Input token mint public key'),
      outputMint: TokenMintSchema.describe('Output token mint public key'),
      amount: z.number().int().positive().describe('Swap amount in smallest unit (e.g., lamports for SOL)'),
      slippageMode: SlippageModeSchema.describe('Slippage mode: "auto" or "manual" (default: auto)'),
      slippageBps: BpsSchema.optional().describe('Slippage tolerance in basis points (required if slippageMode is "manual", range 0-10000)'),
    },
    async ({ inputMint, outputMint, amount, slippageMode, slippageBps }) => {
      try {
        // Validate slippageBps is provided if manual mode
        if (slippageMode === 'manual' && slippageBps === undefined) {
          throw new Error('slippageBps is required when slippageMode is "manual"');
        }

        logger.info({ tool: 'get_trade_quote', inputMint, outputMint, amount }, 'Getting trade quote');

        const client = getBagsClient();
        const params = new URLSearchParams({
          inputMint,
          outputMint,
          amount: amount.toString(),
          slippageMode,
        });

        if (slippageBps !== undefined) {
          params.append('slippageBps', slippageBps.toString());
        }

        const response = await client.request(`/trade/quote?${params.toString()}`);

        logger.info({
          tool: 'get_trade_quote',
          inAmount: response.inAmount,
          outAmount: response.outAmount,
          priceImpact: response.priceImpactPct
        }, 'Got trade quote');

        return formatSuccessResponse(response);
      } catch (error) {
        return handleToolError('get_trade_quote', error);
      }
    }
  );

  // Tool 2: create_swap_transaction
  server.tool(
    'create_swap_transaction',
    'Create a swap transaction from a quote. Returns a base64 transaction with compute limits that must be signed and broadcast.',
    {
      quoteResponse: z.any().describe('Complete quote response object from get_trade_quote tool'),
      userPublicKey: PublicKeySchema.optional().describe('User wallet public key (defaults to configured wallet)'),
    },
    async ({ quoteResponse, userPublicKey }) => {
      try {
        const client = getBagsClient();
        const wallet = userPublicKey || client.getPublicKey();

        logger.info({ tool: 'create_swap_transaction', userPublicKey: wallet }, 'Creating swap transaction');

        const response = await client.request('/trade/swap', 'POST', {
          quoteResponse,
          userPublicKey: wallet,
        });

        logger.info({
          tool: 'create_swap_transaction',
          computeUnitLimit: response.computeUnitLimit
        }, 'Created swap transaction');

        return formatSuccessResponse({
          ...response,
          note: 'Sign and broadcast this transaction to execute the swap. Ensure you have enough SOL for transaction fees.',
        });
      } catch (error) {
        return handleToolError('create_swap_transaction', error);
      }
    }
  );

  logger.info('Registered 2 trading tools');
}
