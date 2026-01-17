export function showTools(): void {
  console.log(`
Bags MCP Server - Available Tools (16 total)

TOKEN LAUNCH (6 tools)
  create_token_metadata       Create token with image/details, get IPFS URI
  create_token_launch_tx      Generate transaction to launch token on Bags
  create_fee_share_config     Set up fee sharing between multiple creators
  get_token_creators          Get all creators and their fee shares
  get_token_lifetime_fees     Get total fees collected by a token
  get_claimable_positions     Get all claimable fee positions for a wallet

FEE MANAGEMENT (4 tools)
  get_fee_share_wallet        Resolve social account to Solana wallet
  get_fee_share_wallets_bulk  Bulk resolve multiple social accounts
  get_claim_transactions      Generate transactions to claim fees
  get_claim_stats             Get claim statistics for a token

PARTNER (3 tools)
  create_partner_config       Create partner key (25% platform fee share)
  get_partner_stats           Get partner claimed/unclaimed fees
  get_partner_claim_tx        Generate partner fee claim transactions

TRADING (2 tools)
  get_trade_quote             Get quote for token swap
  create_swap_transaction     Create swap transaction from quote

ANALYTICS (1 tool)
  get_claim_events            Get paginated claim event history

Use these tools through Claude Desktop after running:
  mcp-server-bags --setup
`);
}
