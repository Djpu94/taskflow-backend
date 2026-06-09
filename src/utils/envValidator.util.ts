import logger from '../config/logger';
import 'dotenv/config';

export interface EnvConfig {
  NODE_ENV: string;
  PORT: number;
  HOST: string;
  API_VERSION: string;
  API_PREFIX: string;
  CORS_ORIGIN: string[];
  RATE_LIMIT_WINDOW_MS: number;
  RATE_LIMIT_MAX_REQUESTS: number;
  LOG_LEVEL: string;
  LOG_DIR: string;
}

export function validateEnv(): EnvConfig {
  const requiredEnvVars = ['NODE_ENV', 'PORT'];

  const missingVars = requiredEnvVars.filter((envVar) => !process.env[envVar]);
  if (missingVars.length > 0) {
    logger.error(
      `Missing required environment variables: ${missingVars.join(', ')}`
    );
    throw new Error(
      `Missing required environment variables: ${missingVars.join(', ')}`
    );
  }

  const config: EnvConfig = {
    NODE_ENV: process.env.NODE_ENV || 'development',
    PORT: parseInt(process.env.PORT || '3000', 10),
    HOST: process.env.HOST || 'localhost',
    API_VERSION: process.env.API_VERSION || 'v1',
    API_PREFIX: process.env.API_PREFIX || '/api/v1',
    CORS_ORIGIN: process.env.CORS_ORIGIN
      ? process.env.CORS_ORIGIN.split(',')
      : ['http://localhost:4200', 'http://localhost:3000'],
    RATE_LIMIT_WINDOW_MS: parseInt(
      process.env.RATE_LIMIT_WINDOW_MS || '900000',
      10
    ),
    RATE_LIMIT_MAX_REQUESTS: parseInt(
      process.env.RATE_LIMIT_MAX_REQUESTS || '100',
      10
    ),
    LOG_LEVEL: process.env.LOG_LEVEL || 'info',
    LOG_DIR: process.env.LOG_DIR || 'logs',
  };

  // Validate PORT is a number
  if (isNaN(config.PORT)) {
    throw new Error('PORT must be a number');
  }

  // Validate environment
  const validEnvs = ['development', 'staging', 'production', 'test'];
  if (!validEnvs.includes(config.NODE_ENV)) {
    throw new Error(`NODE_ENV must be one of: ${validEnvs.join(', ')}`);
  }

  logger.info('Environment variables validated successfully', {
    NODE_ENV: config.NODE_ENV,
    PORT: config.PORT,
    API_PREFIX: config.API_PREFIX,
  });

  return config;
}
