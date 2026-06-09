import { Request, Response } from "express";
import logger from "../config/logger";

interface HealthResponse {
  status: "healthy" | "unhealthy";
  timestamp: string;
  uptime: number;
  environment: string;
  version: string;
  services: {
    server: boolean;
    database?: boolean;
  };
}

class HealthController {
  private startTime: Date;

  constructor() {
    this.startTime = new Date();
  }

  public check = (_req: Request, res: Response): void => {
    const uptime = (Date.now() - this.startTime.getTime()) / 1000;

    const healthResponse: HealthResponse = {
      status: "healthy",
      timestamp: new Date().toISOString(),
      uptime: Math.floor(uptime),
      environment: process.env.NODE_ENV || "development",
      version: process.env.npm_package_version || "0.1.0",
      services: {
        server: true,
        // database will be added in future versions
      },
    };

    logger.info("Health check performed", {
      uptime: healthResponse.uptime,
      environment: healthResponse.environment,
    });

    res.status(200).json(healthResponse);
  };

  public ready = (_req: Request, res: Response): void => {
    // For now, server is always ready
    // This will check database connections in future versions
    res.status(200).json({
      ready: true,
      timestamp: new Date().toISOString(),
    });
  };

  public live = (_req: Request, res: Response): void => {
    // Simple liveness probe
    res.status(200).json({
      alive: true,
      timestamp: new Date().toISOString(),
    });
  };
}

export default new HealthController();
