require('dotenv').config();

module.exports = {
  port: parseInt(process.env.EXPRESS_PORT || '3001', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  fastapiBaseUrl: process.env.FASTAPI_BASE_URL || 'http://localhost:8000',
  internalServiceSecret: process.env.INTERNAL_SERVICE_SECRET || 'internal-secret-change-in-production',
  frontendOrigin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
  rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10), // 15 mins
  rateLimitMaxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '200', 10),
  loginRateLimitMax: parseInt(process.env.LOGIN_RATE_LIMIT_MAX || '15', 10),
  maxFileSizeMb: parseInt(process.env.MAX_FILE_SIZE_MB || '50', 10),
};

