import express, { Application, json, urlencoded } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import healthRoutes from './routes/health.routes';
import {
  errorHandler,
  notFoundHandler,
} from './middleware/errorHandler.middleware';
import logger from './config/logger';
import { validateEnv, EnvConfig } from './utils/envValidator.util';

class App {
  public app: Application;
  public envConfig: EnvConfig;

  constructor() {
    this.app = express();
    this.envConfig = validateEnv();
    this.initializeMiddlewares();
    this.initializeRoutes();
    this.initializeErrorHandling();
  }

  private initializeMiddlewares(): void {
    // Security middlewares
    this.app.use(helmet());

    // CORS
    this.app.use(
      cors({
        origin: this.envConfig.CORS_ORIGIN,
        credentials: true,
        optionsSuccessStatus: 200,
      })
    );

    // Compression
    this.app.use(compression());

    // Body parsing
    this.app.use(json({ limit: '10mb' }));
    this.app.use(urlencoded({ extended: true, limit: '10mb' }));

    // Rate limiting
    const limiter = rateLimit({
      windowMs: this.envConfig.RATE_LIMIT_WINDOW_MS,
      max: this.envConfig.RATE_LIMIT_MAX_REQUESTS,
      message: 'Too many requests from this IP, please try again later.',
      standardHeaders: true,
      legacyHeaders: false,
    });
    this.app.use(limiter);

    // Request logging middleware
    this.app.use((req, _res, next) => {
      logger.debug(`${req.method} ${req.url}`, {
        ip: req.ip,
        userAgent: req.get('user-agent'),
      });
      next();
    });
  }

  private initializeRoutes(): void {
    const apiPrefix = `${this.envConfig.API_PREFIX}`;

    // Health routes (no prefix for cloud providers)
    this.app.use('/health', healthRoutes);

    // Versioned API routes
    this.app.use(`${apiPrefix}/health`, healthRoutes);

    // Root endpoint
    this.app.get('/', (_req, res) => {
      res.json({
        name: 'TaskFlow API',
        version: process.env.npm_package_version || '0.2.0',
        environment: this.envConfig.NODE_ENV,
        status: 'operational',
        documentation: `${apiPrefix}/docs`,
      });
    });
  }

  private initializeErrorHandling(): void {
    this.app.use(notFoundHandler);
    this.app.use(errorHandler);
  }

  public getApp(): Application {
    return this.app;
  }

  public getEnvConfig(): EnvConfig {
    return this.envConfig;
  }
}

export default App;
