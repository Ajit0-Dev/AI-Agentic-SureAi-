// Configuration Manager for SureAi System (Production Only)
// Provides easy methods to access configuration settings

import { API_BASE_URL, BACKEND_URL, FRONTEND_URL, DEPLOYMENT_ENV, JOBPRO_ENV, QUEUE_ENV } from './environment.js';
import { JOBPRO_CONFIG } from './jobProConfig.js';

class ConfigManager {
  constructor() {
    this.config = {
      jobpro: JOBPRO_CONFIG,
      app: {
        BACKEND_URL: BACKEND_URL,
        FRONTEND_URL: FRONTEND_URL,
        API_BASE_URL: API_BASE_URL
      },
      deployment: DEPLOYMENT_ENV,
      jobproEnv: JOBPRO_ENV,
      queueEnv: QUEUE_ENV
    };
    
    console.log('🔧 ConfigManager initialized for production environment');
  }

  // ============================================================================
  // PRODUCTION CONFIGURATION METHODS
  // ============================================================================

  /**
   * Get current production configuration
   */
  getProductionConfig() {
    return {
      backend: this.config.app.BACKEND_URL,
      frontend: this.config.app.FRONTEND_URL,
      api: this.config.app.API_BASE_URL,
      jobpro: this.config.jobpro.API_URL,
      deployment: this.config.deployment
    };
  }

  /**
   * Get JobPro configuration
   */
  getJobProConfig() {
    return this.config.jobpro;
  }

  /**
   * Get SureAi backend configuration
   */
  getAppConfig() {
    return this.config.app;
  }

  /**
   * Get JobPro API URL
   */
  getJobProApiUrl() {
    return this.config.jobpro.API_URL;
  }

  /**
   * Get SureAi backend URL
   */
  getAppBackendUrl() {
    return this.config.app.BACKEND_URL;
  }

  /**
   * Get API base URL
   */
  getApiBaseUrl() {
    return this.config.app.API_BASE_URL;
  }

  /**
   * Get frontend URL
   */
  getFrontendUrl() {
    return this.config.app.FRONTEND_URL;
  }

  /**
   * Get deployment environment
   */
  getDeploymentEnv() {
    return this.config.deployment;
  }

  /**
   * Log current configuration
   */
  logCurrentConfig() {
    console.log('🔧 Current Production Configuration:');
    console.log('  Deployment Environment:', this.config.deployment);
    console.log('  Backend URL:', this.config.app.BACKEND_URL);
    console.log('  Frontend URL:', this.config.app.FRONTEND_URL);
    console.log('  API Base URL:', this.config.app.API_BASE_URL);
    console.log('  JobPro API URL:', this.config.jobpro.API_URL);
  }

  /**
   * Validate configuration
   */
  validateConfig() {
    const required = [
      this.config.app.BACKEND_URL,
      this.config.app.FRONTEND_URL,
      this.config.app.API_BASE_URL,
      this.config.jobpro.API_URL
    ];

    const missing = required.filter(url => !url);
    if (missing.length > 0) {
      throw new Error('Missing required configuration values');
    }

    console.log('✅ Configuration validation passed');
    return true;
  }
}

// Create and export singleton instance
const configManager = new ConfigManager();

export default configManager;
