import pino from 'pino';
import type { Logger } from 'pino';

const isProd = process.env.NODE_ENV === 'production';

export const logger: Logger = pino({
  level: process.env.LOG_LEVEL || (isProd ? 'info' : 'debug'),
  transport: !isProd
    ? {
        target: 'pino-pretty',
        options: { colorize: true }
      }
    : undefined
});

export default logger;
