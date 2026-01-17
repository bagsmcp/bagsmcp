# User Flow After Installation

## Step 1: Installation
User runs the installation command in their terminal:

```powershell
npm install -g mcp-server-bags
```

**What they see:**
```
npm WARN deprecated ...
added 1 package in 2s
```

No prompts - the installation is automatic and silent.

---

## Step 2: Verify Installation
User can verify the command is available:

```powershell
mcp-server-bags --version
```

**What they see:**
```
(Nothing - the server starts waiting for JSON-RPC input on stdin)
```

Or they can check if it's in their PATH:

```powershell
where.exe mcp-server-bags
```

**What they see:**
```
C:\Users\YourName\AppData\Roaming\npm\mcp-server-bags
C:\Users\YourName\AppData\Roaming\npm\mcp-server-bags.cmd
```

---

## Step 3: Configure Environment Variables
The user needs to set up their API credentials. There are **NO interactive prompts** - they must manually create configuration.

### Option A: Create .env file (for local testing)
User creates a `.env` file in their project directory:

```env
BAGS_API_KEY=your_bags_api_key_here
SOLANA_PRIVATE_KEY=your_base58_encoded_private_key
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
```

### Option B: Configure in Claude Desktop (production use)
User edits their Claude Desktop config file.

**Location on Windows:**
```
%APPDATA%\Claude\claude_desktop_config.json
```

**Location on macOS:**
```
~/Library/Application Support/Claude/claude_desktop_config.json
```

**What they add:**
```json
{
  "mcpServers": {
    "bags": {
      "command": "mcp-server-bags",
      "env": {
        "BAGS_API_KEY": "your_bags_api_key_here",
        "SOLANA_PRIVATE_KEY": "your_base58_encoded_private_key_here",
        "SOLANA_RPC_URL": "https://api.mainnet-beta.solana.com"
      }
    }
  }
}
```

**Important notes for users:**
- Get BAGS_API_KEY from Bags.fm dashboard
- SOLANA_PRIVATE_KEY must be base58 encoded (use bs58.encode() if you have a Uint8Array)
- SOLANA_RPC_URL can be public RPC or private (Helius, QuickNode, etc.)

---

## Step 4: Restart Claude Desktop
After editing the config file, user must:

1. Completely quit Claude Desktop (not just close the window)
2. Reopen Claude Desktop

**What they see:**
- No visible change in the UI
- No confirmation message
- The MCP server runs silently in the background

---

## Step 5: Verify Tools are Available
User opens a chat in Claude Desktop and can ask:

**User message:**
```
What tools do you have available?
```

**Claude's response:**
```
I have access to the following Bags.fm tools:

Token Launch (6 tools):
- create_token_metadata - Create token metadata with image and details
- create_token_launch_transaction - Generate transaction to launch token
- get_token_creators - Get all creators and their fee shares for a token
- get_token_lifetime_fees - Get total lifetime fees collected by a token
- create_fee_share_config - Create fee sharing configuration for token launch
- get_claimable_positions - Get all claimable fee positions for a wallet

Fee Management (4 tools):
- get_fee_share_wallet - Resolve social media account to wallet
- get_fee_share_wallets_bulk - Bulk resolve multiple social accounts
- get_claim_transactions - Generate fee claim transactions
- get_claim_stats - Get claim statistics for a token

Partner Management (3 tools):
- create_partner_config - Create partner configuration for 25% fee share
- get_partner_stats - Get partner fee statistics
- get_partner_claim_transactions - Generate partner fee claim transactions

Trading (2 tools):
- get_trade_quote - Get trading quote for token swap
- create_swap_transaction - Create swap transaction from quote

Analytics (1 tool):
- get_claim_events - Get paginated claim events for a token

Would you like to use any of these tools?
```

---

## Step 6: Using the Tools
User can now interact naturally with Claude to use Bags.fm functionality.

### Example: Launch a Token

**User message:**
```
I want to launch a token called "Test Token" with symbol "TEST".
Use this image: https://example.com/logo.png
```

**What happens behind the scenes:**
1. Claude calls `create_token_metadata` tool
2. MCP server receives the request via stdin (JSON-RPC)
3. Server validates inputs with Zod schemas
4. Server calls Bags API with user's API key
5. Server logs to file: `logs/mcp-server-bags.log`
6. Server returns response via stdout (JSON-RPC)
7. Claude presents the result to user

**Claude's response:**
```
I've created the token metadata for "Test Token" (TEST):

- Token Mint: 7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU
- IPFS URI: https://gateway.irys.xyz/abc123...
- Metadata:
  - Name: Test Token
  - Symbol: TEST
  - Image: https://example.com/logo.png

Next, would you like me to create the launch transaction? I'll need to know:
1. How much SOL do you want to use for the initial buy? (in lamports)
2. Do you want to set up fee sharing with other creators?
```

### Example: Check Partner Stats

**User message:**
```
What are my partner stats?
```

**What happens:**
1. Claude calls `get_partner_stats` with user's configured wallet
2. Server queries Bags API
3. Returns claimed/unclaimed fees in both lamports and SOL

**Claude's response:**
```
Your partner fee statistics:

Partner Wallet: 7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU

Claimed Fees:
- Lamports: 1,500,000,000
- SOL: 1.5 SOL

Unclaimed Fees:
- Lamports: 250,000,000
- SOL: 0.25 SOL

Would you like me to generate claim transactions for your unclaimed fees?
```

---

## Step 7: Error Scenarios

### Scenario A: Missing Environment Variables
If user didn't configure environment variables properly:

**What they see in Claude:**
```
I encountered an error trying to use the Bags tools:

Error: Missing required environment variable: BAGS_API_KEY

Please check your Claude Desktop configuration at:
%APPDATA%\Claude\claude_desktop_config.json

Make sure you have set:
- BAGS_API_KEY
- SOLANA_PRIVATE_KEY
- SOLANA_RPC_URL
```

### Scenario B: Invalid API Key
If user's API key is wrong:

**What they see in Claude:**
```
Error calling Bags API: Unauthorized (401)

Please verify your BAGS_API_KEY is correct. You can get your API key from
the Bags.fm dashboard.
```

### Scenario C: Rate Limit Hit
If user exceeds 1000 requests/hour:

**What they see in Claude:**
```
Error: Rate limit exceeded.

You can make 1000 requests per hour. Please wait and try again later.
```

---

## Step 8: Debugging (if needed)

### Check Logs
If something isn't working, user can check the log file:

**Log location:**
```
<installation-dir>/logs/mcp-server-bags.log
```

For globally installed npm packages, this is typically:
```
C:\Users\YourName\AppData\Roaming\npm\node_modules\mcp-server-bags\logs\mcp-server-bags.log
```

**What they see in logs:**
```json
{"level":30,"time":1705428123000,"msg":"Registered 6 token launch tools"}
{"level":30,"time":1705428123100,"msg":"Registered 4 fee management tools"}
{"level":30,"time":1705428123200,"msg":"MCP Server started"}
{"level":30,"time":1705428456000,"tool":"create_token_metadata","input":{"name":"Test Token"},"msg":"Executing tool"}
{"level":30,"time":1705428457000,"tool":"create_token_metadata","result":{"tokenMint":"7xKXtg..."},"msg":"Tool completed"}
```

### Test with MCP Inspector (advanced users)
User can test the server directly:

```powershell
npx @modelcontextprotocol/inspector mcp-server-bags
```

**What they see:**
```
MCP Inspector running at http://localhost:5173
Server: mcp-server-bags
Tools: 16 available
```

Browser opens showing all tools and allowing direct testing.

---

## Summary of User Experience

### What users DON'T see:
- ❌ No installation prompts
- ❌ No GUI configuration wizard
- ❌ No automatic credential setup
- ❌ No visible confirmation in Claude UI

### What users MUST do:
- ✅ Install globally via npm
- ✅ Manually configure environment variables in Claude Desktop config
- ✅ Restart Claude Desktop
- ✅ Get credentials from Bags.fm dashboard

### What users CAN do:
- ✅ Launch tokens naturally through conversation
- ✅ Claim partner fees
- ✅ Trade tokens
- ✅ Query analytics
- ✅ Manage fee sharing
- ✅ All interactions happen through natural language with Claude

### Pain Points to Document:
1. **Finding the config file** - Many users don't know where `claude_desktop_config.json` is
2. **Getting base58 private key** - Users with Uint8Array need to convert it
3. **No visible confirmation** - Hard to tell if it's working without asking Claude
4. **First-time setup** - Requires reading documentation carefully

### Recommended Additions to README:
- Step-by-step installation video/GIF
- Troubleshooting section with common errors
- How to get/convert Solana private key
- Example conversations showing tool usage
- Link to Bags.fm API key dashboard
