#!/usr/bin/env node
export {};

const args = process.argv.slice(2);

if (args.includes('--setup') || args.includes('-s')) {
  const { runSetup } = await import('./setup/index.js');
  await runSetup();
} else if (args.includes('--tools') || args.includes('-t')) {
  const { showTools } = await import('./setup/tools-list.js');
  showTools();
} else if (args.includes('--help') || args.includes('-h')) {
  console.log(`
Bags MCP Server - Claude integration for Bags.fm

Usage:
  mcp-server-bags             Start MCP server (for Claude)
  mcp-server-bags --setup     Configure or reconfigure credentials
  mcp-server-bags --tools     List all available tools
  mcp-server-bags --help      Show this help
  mcp-server-bags --version   Show version

Examples:
  mcp-server-bags --setup     First-time setup or change API keys
  mcp-server-bags --tools     See what you can do with this server
`);
} else if (args.includes('--version') || args.includes('-v')) {
  console.log('0.1.1');
} else {
  // Only import main when actually starting the server
  // This avoids config validation for other commands
  const { main } = await import('./index.js');
  await main();
}
