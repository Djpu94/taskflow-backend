import request from 'supertest';
import App from '../src/app';

describe('Health Check Endpoints', () => {
  const app = new App();
  const expressApp = app.getApp();

  describe('GET /health', () => {
    it('should return healthy status', async () => {
      const response = await request(expressApp).get('/health');

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('status', 'healthy');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('uptime');
      expect(response.body).toHaveProperty('environment');
      expect(response.body).toHaveProperty('services');
      expect(response.body.services).toHaveProperty('server', true);
    });

    it('should have valid uptime value', async () => {
      const response = await request(expressApp).get('/health');

      expect(response.body.uptime).toBeGreaterThanOrEqual(0);
      expect(typeof response.body.uptime).toBe('number');
    });

    it('should return correct environment', async () => {
      const response = await request(expressApp).get('/health');

      expect(response.body.environment).toBe(process.env.NODE_ENV || 'test');
    });
  });

  describe('GET /health/ready', () => {
    it('should return ready status', async () => {
      const response = await request(expressApp).get('/health/ready');

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('ready', true);
      expect(response.body).toHaveProperty('timestamp');
    });
  });

  describe('GET /health/live', () => {
    it('should return alive status', async () => {
      const response = await request(expressApp).get('/health/live');

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('alive', true);
      expect(response.body).toHaveProperty('timestamp');
    });
  });

  describe('Root endpoint', () => {
    it('should return API information', async () => {
      const response = await request(expressApp).get('/');

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('name', 'TaskFlow API');
      expect(response.body).toHaveProperty('version');
      expect(response.body).toHaveProperty('environment');
      expect(response.body).toHaveProperty('status', 'operational');
    });
  });
});
