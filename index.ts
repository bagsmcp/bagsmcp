import { input, password, select } from '@inquirer/prompts';
import { getConfigPath, updateConfig, configExists, ConfigScope } from './claude-config.js';

export async function runSetup(): Promise<void> {
  console.log('\n🔧 Bags MCP Server Setup\n');

  // Get credentials with masked input
  const apiKey = await password({
    message: 'Enter your Bags API key (from dev.bags.fm):',
    mask: '*',
  });

  const privateKey = await password({
    message: 'Enter your Solana private key (base58):',
    mask: '*',
  });

  const rpcUrl = await input({
    message: 'Solana RPC URL:',
    default: 'https://api.mainnet-beta.solana.com',
  });

  // Let user choose where to configure
  const scope = await select({
    message: 'Where do you want to configure the MCP server?',
    choices: [
      {
        name: 'This project only (.mcp.json)',
        value: 'project' as ConfigScope,
        description: 'Creates .mcp.json in current directory - best for project-specific setup',
      },
      {
        name: 'All Claude Code projects (~/.claude.json)',
        value: 'user' as ConfigScope,
        description: 'Available in all your Claude Code sessions',
      },
      {
        name: 'Claude Desktop app',
        value: 'desktop' as ConfigScope,
        description: 'For the standalone Claude Desktop application',
      },
    ],
  });

  const configPath = getConfigPath(scope);
  const exists = await configExists(scope);

  if (exists) {
    console.log(`\n✓ Found existing config at ${configPath}`);
  }

  const savedPath = await updateConfig({ apiKey, privateKey, rpcUrl }, scope);
  console.log(`✓ Config saved to ${savedPath}`);

  console.log('\n✅ Setup complete!\n');

  if (scope === 'project') {
    console.log('Next steps:');
    console.log('1. Add .mcp.json to your .gitignore (contains secrets!)');
    console.log('2. Restart Claude Code in this project');
    console.log('3. Ask Claude: "What Bags tools do you have?"\n');
  } else if (scope === 'user') {
    console.log('Next steps:');
    console.log('1. Restart Claude Code');
    console.log('2. Ask Claude: "What Bags tools do you have?"\n');
  } else {
    console.log('Next steps:');
    console.log('1. Restart Claude Desktop');
    console.log('2. Ask Claude: "What Bags tools do you have?"\n');
  }
}
