const request = require('supertest');
const app = require('../server');

describe('Scan API', () => {
  it('should return health check with correct format', async () => {
    const res = await request(app).get('/health');
    expect(res.statusCode).toEqual(200);
    expect(res.body).toHaveProperty('success', true);
    expect(res.body).toHaveProperty('data');
    expect(res.body.data).toHaveProperty('status', 'OK');
    expect(res.body).toHaveProperty('timestamp');
  });

  it('should start a scan with validation', async () => {
    const scanData = {
      target: '192.168.1.1',
      verbosity: 1
    };

    const res = await request(app)
      .post('/api/scans')
      .send(scanData);

    expect(res.statusCode).toEqual(201);
    expect(res.body).toHaveProperty('success', true);
    expect(res.body).toHaveProperty('data');
    expect(res.body.data).toHaveProperty('scanId');
    expect(res.body.data).toHaveProperty('status', 'running');
    expect(res.body).toHaveProperty('timestamp');
  });

  it('should validate scan request and return structured error', async () => {
    const invalidData = {
      // Missing target
      verbosity: 1
    };

    const res = await request(app)
      .post('/api/scans')
      .send(invalidData);

    expect(res.statusCode).toEqual(400);
    expect(res.body).toHaveProperty('success', false);
    expect(res.body).toHaveProperty('error', 'Validation error');
    expect(res.body).toHaveProperty('code', 'VALIDATION_ERROR');
    expect(res.body).toHaveProperty('timestamp');
  });

  it('should get scan history with pagination', async () => {
    const res = await request(app).get('/api/scans/history');
    expect(res.statusCode).toEqual(200);
    expect(res.body).toHaveProperty('success', true);
    expect(res.body).toHaveProperty('data');
    expect(res.body.data).toHaveProperty('scans');
    expect(Array.isArray(res.body.data.scans)).toBe(true);
    expect(res.body.data).toHaveProperty('total');
    expect(res.body.data).toHaveProperty('limit');
    expect(res.body.data).toHaveProperty('offset');
    expect(res.body).toHaveProperty('timestamp');
  });

  it('should validate scan ID format', async () => {
    const res = await request(app).get('/api/scans/invalid-id/status');
    expect(res.statusCode).toEqual(400);
    expect(res.body).toHaveProperty('success', false);
    expect(res.body).toHaveProperty('error', 'Invalid scan ID');
    expect(res.body).toHaveProperty('code', 'INVALID_SCAN_ID');
  });

  it('should handle 404 for non-existent routes', async () => {
    const res = await request(app).get('/non-existent-route');
    expect(res.statusCode).toEqual(404);
    expect(res.body).toHaveProperty('success', false);
    expect(res.body).toHaveProperty('error', 'Route not found');
    expect(res.body).toHaveProperty('code', 'ROUTE_NOT_FOUND');
  });
});