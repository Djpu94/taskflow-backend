import mongoose from 'mongoose';
import logger from './logger';

export interface DatabaseConfig {
  uri: string;
  databaseName: string;
  retryAttempts: number;
  retryDelay: number;
}

class DatabaseConnection {
  private isConnected = false;
  private retryCount = 0;
  private config: DatabaseConfig;

  constructor(config: DatabaseConfig) {
    this.config = config;
  }

  private async sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private setupEventListeners(): void {
    mongoose.connection.on('connected', () => {
      logger.info('MongoDB connection established successfully');
      this.isConnected = true;
      this.retryCount = 0;
    });

    mongoose.connection.on('error', (err: any) => {
      logger.error('MongoDB connection error:', err);
      this.isConnected = false;
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB disconnected');
      this.isConnected = false;
    });

    mongoose.connection.on('reconnected', () => {
      logger.info('MongoDB reconnected');
      this.isConnected = true;
    });

    // Gracefully close connection on app termination
    process.on('SIGINT', async () => {
      await this.disconnect();
      process.exit(0);
    });

    process.on('SIGTERM', async () => {
      await this.disconnect();
      process.exit(0);
    });
  }

  private async connectWithRetry(): Promise<void> {
    try {
      const options: mongoose.ConnectOptions = {
        dbName: this.config.databaseName,
        autoIndex: process.env.NODE_ENV !== 'production', // Don't build indexes in production
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
        family: 4, // Use IPv4, skip trying IPv6
      };

      await mongoose.connect(this.config.uri, options);
      logger.info('MongoDB connected successfully');
    } catch (error) {
      this.retryCount++;

      if (this.retryCount <= this.config.retryAttempts) {
        logger.warn(
          `MongoDB connection attempt ${this.retryCount}/${this.config.retryAttempts} failed. Retrying in ${this.config.retryDelay}ms...`,
          { error: error instanceof Error ? error.message : String(error) }
        );

        await this.sleep(this.config.retryDelay);
        return this.connectWithRetry();
      } else {
        logger.error('MongoDB connection failed after all retry attempts');
        throw error;
      }
    }
  }

  public async connect(): Promise<void> {
    if (this.isConnected) {
      logger.info('MongoDB already connected');
      return;
    }

    this.setupEventListeners();
    await this.connectWithRetry();

    // Enable mongoose debugging in development
    if (process.env.NODE_ENV === 'development') {
      mongoose.set('debug', true);
    }
  }

  public async disconnect(): Promise<void> {
    if (!this.isConnected) {
      return;
    }

    try {
      await mongoose.disconnect();
      logger.info('MongoDB disconnected successfully');
      this.isConnected = false;
    } catch (error) {
      logger.error('Error disconnecting from MongoDB:', error);
      throw error;
    }
  }

  public getConnectionStatus(): boolean {
    return this.isConnected;
  }

  public getMongoose(): typeof mongoose {
    return mongoose;
  }
}

// Singleton instance
let databaseConnection: DatabaseConnection | null = null;

export async function connectDB(config: DatabaseConfig): Promise<void> {
  if (!databaseConnection) {
    databaseConnection = new DatabaseConnection(config);
  }
  return databaseConnection.connect();
}

export async function disconnectDB(): Promise<void> {
  if (databaseConnection) {
    await databaseConnection.disconnect();
    databaseConnection = null;
  }
}

export function getDBStatus(): boolean {
  return databaseConnection ? databaseConnection.getConnectionStatus() : false;
}

export function getMongoose(): typeof mongoose {
  if (!databaseConnection) {
    throw new Error('Database not initialized. Call connectDB first.');
  }
  return databaseConnection.getMongoose();
}

export default { connectDB, disconnectDB, getDBStatus, getMongoose };
