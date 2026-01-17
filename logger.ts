import pino from 'pino';
import { config } from '../config.js';
import { mkdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Create logs directory if it doesn't exist (synchronous to avoid top-level await)
const logsDir = join(__dirname, '../../logs');
try {
  mkdirSync(logsDir, { recursive: true });
} catch (error) {
  // Directory might already exist, ignore error
}

// Create logger that writes to file only (NEVER stdout due to JSON-RPC constraints)
export const logger = pino({
  level: config.LOG_LEVEL,
  transport: {
    targets: [
      {
        target: 'pino/file',
        options: {
          destination: join(logsDir, 'mcp-server-bags.log'),
          mkdir: true,
        },
        level: config.LOG_LEVEL,
      },
      // Also write errors to stderr (safe for MCP)
      {
        target: 'pino/file',
        options: {
          destination: 2, // stderr
        },
        level: 'error',
      },
    ],
  },
});

export default logger;
