import { Request, Response, NextFunction } from "express";
import logger from "../config/logger";

export class AppError extends Error {
  public statusCode: number;
  public isOperational: boolean;

  constructor(message: string, statusCode: number, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    Error.captureStackTrace(this, this.constructor);
  }
}

export const errorHandler = (
  err: Error | AppError,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  if (err instanceof AppError && err.isOperational) {
    // Operational error - known error type
    logger.warn(`Operational error: ${err.message}`, {
      statusCode: err.statusCode,
      stack: err.stack,
    });

    res.status(err.statusCode).json({
      status: "error",
      message: err.message,
      timestamp: new Date().toISOString(),
    });
  } else {
    // Programming or unknown error
    logger.error(`Unexpected error: ${err.message}`, {
      stack: err.stack,
      name: err.name,
    });

    // Don't leak error details in production
    const message =
      process.env.NODE_ENV === "production"
        ? "Internal server error"
        : err.message;

    res.status(500).json({
      status: "error",
      message,
      timestamp: new Date().toISOString(),
    });
  }
};

export const notFoundHandler = (req: Request, res: Response): void => {
  logger.warn(`Route not found: ${req.method} ${req.url}`);

  res.status(404).json({
    status: "error",
    message: `Cannot ${req.method} ${req.url}`,
    timestamp: new Date().toISOString(),
  });
};
