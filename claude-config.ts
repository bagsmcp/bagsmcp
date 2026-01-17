import * as os from 'os';
import * as path from 'path';
import * as fs from 'fs/promises';

export type ConfigScope = 'project' | 'user' | 'desktop';

export function getConfigPath(scope: ConfigScope): string {
  const home = os.homedir();
  const cwd = process.cwd();

  switch (scope) {
    case 'project':
      // .mcp.json in current project directory (for Claude Code)
      return path.join(cwd, '.mcp.json');
    case 'user':
      // ~/.claude.json (for Claude Code user-level)
      return path.join(home, '.claude.json');
    case 'desktop':
      // Claude Desktop config
      switch (process.platform) {
        case 'darwin':
          return path.join(home, 'Library', 'Application Support', 'Claude', 'claude_desktop_config.json');
        case 'win32':
          return path.join(process.env.APPDATA || path.join(home, 'AppData', 'Roaming'), 'Claude', 'claude_desktop_config.json');
        default:
          return path.join(home, '.config', 'claude', 'claude_desktop_config.json');
      }
  }
}

export async function updateConfig(
  credentials: {
    apiKey: string;
    privateKey: string;
    rpcUrl: string;
  },
  scope: ConfigScope
): Promise<string> {
  const configPath = getConfigPath(scope);
  let config: any = { mcpServers: {} };

  // Read existing config if it exists
  try {
    const content = await fs.readFile(configPath, 'utf-8');
    config = JSON.parse(content);
  } catch (e) {
    // File doesn't exist, use default
  }

  // Add/update bags server entry
  config.mcpServers = config.mcpServers || {};
  config.mcpServers.bags = {
    command: 'mcp-server-bags',
    env: {
      BAGS_API_KEY: credentials.apiKey,
      SOLANA_PRIVATE_KEY: credentials.privateKey,
      SOLANA_RPC_URL: credentials.rpcUrl,
    },
  };

  // Ensure directory exists
  await fs.mkdir(path.dirname(configPath), { recursive: true });

  // Write config
  await fs.writeFile(configPath, JSON.stringify(config, null, 2));

  return configPath;
}

export async function configExists(scope: ConfigScope): Promise<boolean> {
  try {
    await fs.access(getConfigPath(scope));
    return true;
  } catch {
    return false;
  }
}

// Generate the claude mcp add command for manual setup
export function getMcpAddCommand(credentials: {
  apiKey: string;
  privateKey: string;
  rpcUrl: string;
}): string {
  return `claude mcp add bags -s user -- mcp-server-bags -e BAGS_API_KEY="${credentials.apiKey}" -e SOLANA_PRIVATE_KEY="${credentials.privateKey}" -e SOLANA_RPC_URL="${credentials.rpcUrl}"`;
}
