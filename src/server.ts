import App from './app';
import logger from './config/logger';

const app = new App();
const expressApp = app.getApp();
const envConfig = app.envConfig;

const server = expressApp.listen(envConfig.PORT, () => {
  logger.info(`🚀 TaskFlow API Server started successfully`);
  logger.info(`📍 Environment: ${envConfig.NODE_ENV}`);
  logger.info(`🔗 URL: http://${envConfig.HOST}:${envConfig.PORT}`);
  logger.info(`📚 API Prefix: ${envConfig.API_PREFIX}`);
  logger.info(
    `❤️  Health check: http://${envConfig.HOST}:${envConfig.PORT}/health`
  );
});

// Graceful shutdown
const gracefulShutdown = () => {
  logger.info('Received shutdown signal, closing server gracefully...');

  server.close(() => {
    logger.info('Server closed successfully');
    process.exit(0);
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

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  gracefulShutdown();
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  gracefulShutdown();
});

export default server;
