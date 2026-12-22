// JobPro Configuration Utility
// This file provides JobPro-specific configuration

// JobPro Production Configuration
const JOBPRO_CONFIG = {
  // JobPro Server Details
  SERVER: {
    IP: 'localhost',
    PORT: '3000',
    PROTOCOL: 'http',
    PATH: '/jobpro/pipiline'
  },

  // Connection Settings
  CONNECTION: {
    NAME: 'jobprtal',
    TIMEOUT: 30000,
    RETRY_ATTEMPTS: 3
  },

  // Job Processing Settings
  PROCESSING: {
    STATUS_CHECK_INTERVAL: 5000,   // 5 seconds
    MAX_RETRIES: 3,
    RETRY_DELAY: 2000,             // 2 seconds
    BATCH_SIZE: 10
  },

  // Storage Settings
  STORAGE: {
    PREFIX: 'jobpro_',
    MAX_JOBS: 100,
    CLEANUP_INTERVAL: 300000       // 5 minutes
  }
};

// Function to get JobPro configuration
export function getJobProConfig() {
  return JOBPRO_CONFIG;
}

// SureAi Configuration from .env (Vite)
// Values can be changed in SureAi_frontend/.env

const DEPLOYMENT_ENV_ENV = 'production';
const BACKEND_HOST_ENV = 'localhost';
const BACKEND_PORT_ENV = '8000';
const FRONTEND_HOST_ENV = 'localhost';
const FRONTEND_PORT_ENV = '5005';

const BACKEND_URL_ENV = import.meta.env?.VITE_BACKEND_URL || `http://${BACKEND_HOST_ENV}:${BACKEND_PORT_ENV}`;
const FRONTEND_URL_ENV = import.meta.env?.VITE_FRONTEND_URL || `http://${FRONTEND_HOST_ENV}:${FRONTEND_PORT_ENV}`;
const API_BASE_URL_ENV = import.meta.env?.VITE_API_BASE_URL || `${BACKEND_URL_ENV}/api`;

const SureAi_CONFIG = {
  DEPLOYMENT_ENV: DEPLOYMENT_ENV_ENV,
  BACKEND_HOST: BACKEND_HOST_ENV,
  BACKEND_PORT: BACKEND_PORT_ENV,
  BACKEND_URL: BACKEND_URL_ENV,
  FRONTEND_HOST: FRONTEND_HOST_ENV,
  FRONTEND_PORT: FRONTEND_PORT_ENV,
  FRONTEND_URL: FRONTEND_URL_ENV,
  API_BASE_URL: API_BASE_URL_ENV
};

// Function to get SureAi configuration
export function getAppConfig() {
  return SureAi_CONFIG;
}

// Function to update SureAi configuration (called by deployment script)
export function updateSureAiConfig(newConfig) {
  Object.assign(SureAi_CONFIG, newConfig);
  // Update exported values
  Object.assign(appConfig, newConfig);
}

// Get specific configuration values
export const jobproConfig = getJobProConfig();
export const appConfig = getAppConfig();

// Export JobPro configuration
export const JOBPRO_ENV = jobproConfig;
export const QUEUE_ENV = {
  PROCESSING: jobproConfig.PROCESSING,
  STORAGE: jobproConfig.STORAGE
};

// Export SureAi configuration
// export const API_BASE_URL = appConfig.API_BASE_URL;
const VITE_API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';
export const API_BASE_URL = VITE_API_BASE_URL;

export const BACKEND_URL = appConfig.BACKEND_URL;
export const FRONTEND_URL = appConfig.FRONTEND_URL;
export const DEPLOYMENT_ENV = appConfig.DEPLOYMENT_ENV;

// Utility function to get full API URL
export function getApiUrl(endpoint) {
  const baseUrl = API_BASE_URL;
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${baseUrl}${cleanEndpoint}`;
}

// Utility function to check if we're in production
export function isProduction() {
  console.log("Current DEPLOYMENT_ENV:", DEPLOYMENT_ENV);
  return DEPLOYMENT_ENV === 'production';
}

// Utility function to check if we're in development
export function isDevelopment() {
  console.log("Current DEPLOYMENT_ENV:", DEPLOYMENT_ENV);
  return DEPLOYMENT_ENV === 'development';
}

// Export configuration for debugging
if (typeof window !== 'undefined') {
  window.JOBPRO_CONFIG = jobproConfig;
  window.SureAi_CONFIG = appConfig;
  console.log('JobPro Configuration:', jobproConfig);
  console.log('SureAi Configuration:', appConfig);
}

