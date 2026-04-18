const express = require('express');
const { v4: uuidv4 } = require('uuid');
const microservice = require('../services/microservice');
const logger = require('../middleware/logger');
const { scanRequestSchema, scanIdSchema, historyQuerySchema } = require('../middleware/validation');

const router = express.Router();

// Helper function to create standardized responses
const createResponse = (success, data = null, error = null, code = null) => {
  const response = {
    success,
    timestamp: new Date().toISOString()
  };

  if (success) {
    response.data = data;
  } else {
    response.error = error;
    if (code) response.code = code;
  }

  return response;
};

// POST /api/scans - Start a new scan
router.post('/', async (req, res) => {
  try {
    // Validate request
    const { error, value } = scanRequestSchema.validate(req.body);
    if (error) {
      logger.warn('Scan request validation failed', { errors: error.details });
      return res.status(400).json(createResponse(false, null, 'Validation error', 'VALIDATION_ERROR'));
    }

    logger.info('Starting new scan', { target: value.target, tags: value.tags });

    // Call microservice
    const microserviceResponse = await microservice.startScan(value);

    // Store in history (in-memory for now)
    const scanId = microserviceResponse.scan_id || uuidv4();
    const scanRecord = {
      scanId,
      target: value.target,
      tags: value.tags,
      status: 'running',
      timestamp: new Date().toISOString(),
      microserviceData: microserviceResponse
    };

    // TODO: Store in database
    global.scanHistory = global.scanHistory || [];
    global.scanHistory.push(scanRecord);

    logger.info('Scan started successfully', { scanId, target: value.target });

    res.status(201).json(createResponse(true, {
      scanId,
      status: 'running',
      message: 'Scan started successfully',
      microserviceResponse
    }));

  } catch (error) {
    logger.error('Error starting scan', { error: error.message, target: req.body.target });
    res.status(500).json(createResponse(false, null, 'Failed to start scan', 'START_SCAN_ERROR'));
  }
});

// GET /api/scans/:scanId/status - Get scan status
router.get('/:scanId/status', async (req, res) => {
  try {
    // Validate scanId
    const { error } = scanIdSchema.validate({ scanId: req.params.scanId });
    if (error) {
      return res.status(400).json(createResponse(false, null, 'Invalid scan ID', 'INVALID_SCAN_ID'));
    }

    const { scanId } = req.params;

    logger.info('Getting scan status', { scanId });

    // Get status from microservice
    const status = await microservice.getScanStatus(scanId);

    // Update local record if exists
    if (global.scanHistory) {
      const localScan = global.scanHistory.find(scan => scan.scanId === scanId);
      if (localScan) {
        localScan.status = status.status;
        localScan.lastUpdated = new Date().toISOString();
      }
    }

    res.json(createResponse(true, status));

  } catch (error) {
    logger.error('Error getting scan status', { scanId: req.params.scanId, error: error.message });
    if (error.message.includes('not found')) {
      return res.status(404).json(createResponse(false, null, 'Scan not found', 'SCAN_NOT_FOUND'));
    }
    res.status(500).json(createResponse(false, null, 'Failed to get scan status', 'GET_STATUS_ERROR'));
  }
});

// GET /api/scans/:scanId/results - Get scan results
router.get('/:scanId/results', async (req, res) => {
  try {
    // Validate scanId
    const { error } = scanIdSchema.validate({ scanId: req.params.scanId });
    if (error) {
      return res.status(400).json(createResponse(false, null, 'Invalid scan ID', 'INVALID_SCAN_ID'));
    }

    const { scanId } = req.params;

    logger.info('Getting scan results', { scanId });

    // Get results from microservice
    const results = await microservice.getScanResults(scanId);

    res.json(createResponse(true, results));

  } catch (error) {
    logger.error('Error getting scan results', { scanId: req.params.scanId, error: error.message });
    if (error.message.includes('not found')) {
      return res.status(404).json(createResponse(false, null, 'Scan results not found', 'RESULTS_NOT_FOUND'));
    }
    res.status(500).json(createResponse(false, null, 'Failed to get scan results', 'GET_RESULTS_ERROR'));
  }
});

// DELETE /api/scans/:scanId - Cancel scan
router.delete('/:scanId', async (req, res) => {
  try {
    // Validate scanId
    const { error } = scanIdSchema.validate({ scanId: req.params.scanId });
    if (error) {
      return res.status(400).json(createResponse(false, null, 'Invalid scan ID', 'INVALID_SCAN_ID'));
    }

    const { scanId } = req.params;

    logger.info('Cancelling scan', { scanId });

    // Cancel via microservice
    const result = await microservice.cancelScan(scanId);

    // Update local record
    if (global.scanHistory) {
      const localScan = global.scanHistory.find(scan => scan.scanId === scanId);
      if (localScan) {
        localScan.status = 'cancelled';
        localScan.cancelledAt = new Date().toISOString();
      }
    }

    res.json(createResponse(true, result));

  } catch (error) {
    logger.error('Error cancelling scan', { scanId: req.params.scanId, error: error.message });
    res.status(500).json(createResponse(false, null, 'Failed to cancel scan', 'CANCEL_SCAN_ERROR'));
  }
});

// GET /api/scans/history - Get scan history
router.get('/history', (req, res) => {
  try {
    // Validate query parameters
    const { error, value } = historyQuerySchema.validate(req.query);
    if (error) {
      return res.status(400).json(createResponse(false, null, 'Invalid query parameters', 'INVALID_QUERY'));
    }

    const { limit, offset } = value;

    logger.info('Getting scan history', { limit, offset });

    // Get from local storage (TODO: database)
    const history = global.scanHistory || [];
    const paginatedHistory = history
      .slice(offset, offset + limit)
      .map(scan => ({
        scanId: scan.scanId,
        target: scan.target,
        status: scan.status,
        timestamp: scan.timestamp,
        tags: scan.tags
      }));

    res.json(createResponse(true, {
      scans: paginatedHistory,
      total: history.length,
      limit,
      offset
    }));

  } catch (error) {
    logger.error('Error getting scan history', { error: error.message });
    res.status(500).json(createResponse(false, null, 'Failed to get scan history', 'GET_HISTORY_ERROR'));
  }
});

module.exports = router;