const express = require('express');
const { forwardToFastAPI } = require('../services/fastapiProxy');
const { authLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

// Mount inside gateway/src/routes/api.js via: router.use('/mobile', mobileRoutes);

router.post('/login', authLimiter, (req, res) => {
  forwardToFastAPI(req, res, '/mobile/login');
});

router.get('/profile', (req, res) => {
  forwardToFastAPI(req, res, '/mobile/profile');
});

router.post('/device/register', (req, res) => {
  forwardToFastAPI(req, res, '/mobile/device/register');
});

router.post('/device/update-token', (req, res) => {
  forwardToFastAPI(req, res, '/mobile/device/update-token');
});

router.post('/device/update-language', (req, res) => {
  forwardToFastAPI(req, res, '/mobile/device/update-language');
});

router.get('/alerts', (req, res) => {
  forwardToFastAPI(req, res, '/mobile/alerts');
});

router.get('/alerts/active', (req, res) => {
  forwardToFastAPI(req, res, '/mobile/alerts/active');
});

router.post('/alerts/:alertId/delivered', (req, res) => {
  forwardToFastAPI(req, res, `/mobile/alerts/${req.params.alertId}/delivered`);
});

router.post('/alerts/:alertId/acknowledge', (req, res) => {
  forwardToFastAPI(req, res, `/mobile/alerts/${req.params.alertId}/acknowledge`);
});

router.get('/config', (req, res) => {
  forwardToFastAPI(req, res, '/mobile/config');
});

module.exports = router;
