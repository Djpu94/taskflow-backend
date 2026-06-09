import { Router } from 'express';
import healthController from '../controllers/health.controller';

const router = Router();

// Basic health check endpoint
router.get('/', healthController.check);

// Readiness probe (for Kubernetes/Cloud Run)
router.get('/ready', healthController.ready);

// Liveness probe (for Kubernetes/Cloud Run)
router.get('/live', healthController.live);

export default router;
