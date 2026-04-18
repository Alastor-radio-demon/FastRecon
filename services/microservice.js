const axios = require('axios');
const logger = require('../middleware/logger');
const config = require('../config');

class MicroserviceClient {
  constructor() {
    this.client = axios.create({
      baseURL: config.microserviceUrl,
      timeout: 30000, // 30 second timeout
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    });

    // Add request interceptor for logging
    this.client.interceptors.request.use(
      (config) => {
        logger.info('Microservice request', {
          method: config.method?.toUpperCase(),
          url: config.url,
          data: config.data
        });
        return config;
      },
      (error) => {
        logger.error('Microservice request error', { error: error.message });
        return Promise.reject(error);
      }
    );

    // Add response interceptor for logging
    this.client.interceptors.response.use(
      (response) => {
        logger.info('Microservice response', {
          status: response.status,
          url: response.config.url,
          data: response.data
        });
        return response;
      },
      (error) => {
        logger.error('Microservice response error', {
          status: error.response?.status,
          url: error.config?.url,
          message: error.message,
          data: error.response?.data
        });
        return Promise.reject(error);
      }
    );
  }

  async startScan(scanData) {
    try {
      const response = await this.client.post('/scan', scanData);
      return response.data;
    } catch (error) {
      throw new Error(`Failed to start scan: ${error.message}`);
    }
  }

  async getScanStatus(scanId) {
    try {
      const response = await this.client.get(`/scan/${scanId}/status`);
      return response.data;
    } catch (error) {
      if (error.response?.status === 404) {
        throw new Error('Scan not found');
      }
      throw new Error(`Failed to get scan status: ${error.message}`);
    }
  }

  async getScanResults(scanId) {
    try {
      const response = await this.client.get(`/scan/${scanId}/results`);
      return response.data;
    } catch (error) {
      if (error.response?.status === 404) {
        throw new Error('Scan results not found');
      }
      throw new Error(`Failed to get scan results: ${error.message}`);
    }
  }

  async cancelScan(scanId) {
    try {
      const response = await this.client.get(`/scan/${scanId}/cancel`);
      return response.data;
    } catch (error) {
      throw new Error(`Failed to cancel scan: ${error.message}`);
    }
  }

  async getScanHistory() {
    try {
      const response = await this.client.get('/scans/history');
      return response.data;
    } catch (error) {
      throw new Error(`Failed to get scan history: ${error.message}`);
    }
  }
}

module.exports = new MicroserviceClient();