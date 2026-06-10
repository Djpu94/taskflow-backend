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
  // MongoDB configuration
  MONGODB_URI: string | undefined;
  MONGODB_DATABASE: string | undefined;
  MONGODB_RETRY_ATTEMPTS: number;
  MONGODB_RETRY_DELAY: number;
}

export function validateEnv(): EnvConfig {
  const requiredEnvVars = [
    'NODE_ENV',
    'PORT',
    'MONGODB_URI',
    'MONGODB_DATABASE',
  ];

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
    MONGODB_URI: process.env.MONGODB_URI,
    MONGODB_DATABASE: process.env.MONGODB_DATABASE,
    MONGODB_RETRY_ATTEMPTS: parseInt(
      process.env.MONGODB_RETRY_ATTEMPTS || '3',
      10
    ),
    MONGODB_RETRY_DELAY: parseInt(
      process.env.MONGODB_RETRY_DELAY || '5000',
      10
    ),
  };

  // Validate PORT is a number
  if (isNaN(config.PORT)) {
    throw new Error('PORT must be a number');
  }

  // Validate MongoDB URI format
  if (
    !config.MONGODB_URI?.startsWith('mongodb://') &&
    !config.MONGODB_URI?.startsWith('mongodb+srv://')
  ) {
    throw new Error('MONGODB_URI must be a valid MongoDB connection string');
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
    MONGODB_DATABASE: config.MONGODB_DATABASE,
  });

  return config;
}
