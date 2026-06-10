import App from './app';
import logger from './config/logger';
import { connectDB, disconnectDB } from './config/database';

async function startServer(): Promise<void> {
  const app = new App();
  const expressApp = app.getApp();
  const envConfig = app.getEnvConfig();

  try {
    // Connect to MongoDB with retry logic
    await connectDB({
      uri: envConfig.MONGODB_URI || 'mongodb://localhost:27017',
      databaseName: envConfig.MONGODB_DATABASE || 'taskflow',
      retryAttempts: envConfig.MONGODB_RETRY_ATTEMPTS,
      retryDelay: envConfig.MONGODB_RETRY_DELAY,
    });

    logger.info('✅ Database connection established');

    // Start server
    const server = expressApp.listen(envConfig.PORT, () => {
      logger.info(`🚀 TaskFlow API Server started successfully`);
      logger.info(`📍 Environment: ${envConfig.NODE_ENV}`);
      logger.info(`🔗 URL: http://${envConfig.HOST}:${envConfig.PORT}`);
      logger.info(`📚 API Prefix: ${envConfig.API_PREFIX}`);
      logger.info(
        `❤️  Health check: http://${envConfig.HOST}:${envConfig.PORT}/health`
      );
      logger.info(`🗄️  MongoDB: ${envConfig.MONGODB_DATABASE}`);
    });

    // Graceful shutdown
    const gracefulShutdown = async () => {
      logger.info('Received shutdown signal, closing server gracefully...');

      server.close(async () => {
        logger.info('HTTP server closed');

        try {
          await disconnectDB();
          logger.info('Database connection closed');
          process.exit(0);
        } catch (error) {
          logger.error('Error closing database connection:', error);
          process.exit(1);
        }
      });

      // Force close after 10 seconds
      setTimeout(() => {
        logger.error(
          'Could not close connections in time, forcefully shutting down'
        );
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', gracefulShutdown);
    process.on('SIGINT', gracefulShutdown);
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

startServer();
