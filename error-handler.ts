import { logger } from './logger.js';

export interface ErrorResponse {
  content: Array<{ type: "text"; text: string }>;
  isError: true;
}

export function handleToolError(toolName: string, error: unknown): ErrorResponse {
  logger.error({ tool: toolName, error }, 'Tool execution failed');

  let errorMessage = 'An unknown error occurred';

  if (error instanceof Error) {
    errorMessage = error.message;
  } else if (typeof error === 'string') {
    errorMessage = error;
  }

  // Don't expose sensitive information
  const sanitizedMessage = errorMessage
    .replace(/BAGS_API_KEY=\S+/g, 'BAGS_API_KEY=***')
    .replace(/SOLANA_PRIVATE_KEY=\S+/g, 'SOLANA_PRIVATE_KEY=***');

  return {
    content: [
      {
        type: 'text' as const,
        text: `Error in ${toolName}: ${sanitizedMessage}`,
      },
    ],
    isError: true,
  };
}

export function formatSuccessResponse(data: any): { content: Array<{ type: "text"; text: string }> } {
  return {
    content: [
      {
        type: 'text' as const,
        text: JSON.stringify(data, null, 2),
      },
    ],
  };
}
