const express = require('express');
const multer = require('multer');
const { forwardToFastAPI } = require('../services/fastapiProxy');
const { authLimiter } = require('../middleware/rateLimiter');
const config = require('../config');

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.maxFileSizeMb * 1024 * 1024 },
});

// Auth routes (with auth rate limiting on login)
router.post('/auth/login/:role', authLimiter, (req, res) => {
  forwardToFastAPI(req, res, `/auth/login/${req.params.role}`);
});

router.post('/auth/refresh', (req, res) => {
  forwardToFastAPI(req, res, '/auth/refresh');
});

router.post('/auth/logout', (req, res) => {
  forwardToFastAPI(req, res, '/auth/logout');
});

router.get('/auth/me', (req, res) => {
  forwardToFastAPI(req, res, '/auth/me');
});

router.post('/auth/change-password', (req, res) => {
  forwardToFastAPI(req, res, '/auth/change-password');
});

// Farmer endpoints
router.post('/farmers/register', (req, res) => {
  forwardToFastAPI(req, res, '/farmers/register');
});

router.get('/farmer/dashboard', (req, res) => {
  forwardToFastAPI(req, res, '/farmers/dashboard');
});

router.get('/farmer/profile', (req, res) => {
  forwardToFastAPI(req, res, '/farmers/profile');
});

router.patch('/farmer/profile', (req, res) => {
  forwardToFastAPI(req, res, '/farmers/profile');
});

router.get('/farmer/verification-status', (req, res) => {
  forwardToFastAPI(req, res, '/farmers/verification-status');
});

router.post('/farmer/documents', upload.single('file'), (req, res) => {
  forwardToFastAPI(req, res, '/farmers/documents');
});

router.get('/farmer/documents', (req, res) => {
  forwardToFastAPI(req, res, '/farmers/documents');
});

router.get('/farmers', (req, res) => {
  forwardToFastAPI(req, res, '/farmers/');
});

router.get('/farmers/:id', (req, res) => {
  forwardToFastAPI(req, res, `/farmers/${req.params.id}`);
});

router.post('/farmers/:id/verify', (req, res) => {
  forwardToFastAPI(req, res, `/farmers/${req.params.id}/verify`);
});

// Fields & Farms
router.post('/fields/farms', (req, res) => {
  forwardToFastAPI(req, res, '/fields/farms');
});

router.get('/fields/farms', (req, res) => {
  forwardToFastAPI(req, res, '/fields/farms');
});

router.post('/fields', (req, res) => {
  forwardToFastAPI(req, res, '/fields/');
});

router.get('/fields', (req, res) => {
  forwardToFastAPI(req, res, '/fields/');
});

router.get('/fields/:id', (req, res) => {
  forwardToFastAPI(req, res, `/fields/${req.params.id}`);
});

// Crop Cycles
router.post('/crop-cycles', (req, res) => {
  forwardToFastAPI(req, res, '/crop-cycles/');
});

router.get('/crop-cycles', (req, res) => {
  forwardToFastAPI(req, res, '/crop-cycles/');
});

router.get('/crop-cycles/:id', (req, res) => {
  forwardToFastAPI(req, res, `/crop-cycles/${req.params.id}`);
});

router.patch('/crop-cycles/:id', (req, res) => {
  forwardToFastAPI(req, res, `/crop-cycles/${req.params.id}`);
});

router.post('/crop-cycles/:id/harvest-date-change-requests', (req, res) => {
  forwardToFastAPI(req, res, `/harvest/${req.params.id}/harvest-date-change-requests`);
});

router.get('/crop-cycles/:id/harvest-history', (req, res) => {
  forwardToFastAPI(req, res, `/harvest/${req.params.id}/harvest-history`);
});

router.post('/crop-cycles/:id/confirm-harvest', (req, res) => {
  forwardToFastAPI(req, res, `/harvest/${req.params.id}/confirm-harvest`);
});

// Area Changes / Crop Failure
router.post('/area-change-requests', (req, res) => {
  forwardToFastAPI(req, res, '/area-changes/');
});

router.get('/area-change-requests', (req, res) => {
  forwardToFastAPI(req, res, '/area-changes/');
});

router.post('/area-change-requests/:id/approve', (req, res) => {
  forwardToFastAPI(req, res, `/area-changes/${req.params.id}/approve`);
});

router.post('/area-change-requests/:id/reject', (req, res) => {
  forwardToFastAPI(req, res, `/area-changes/${req.params.id}/reject`);
});

// Products & Labels
router.get('/products', (req, res) => {
  forwardToFastAPI(req, res, '/products/');
});

router.get('/products/:id', (req, res) => {
  forwardToFastAPI(req, res, `/products/${req.params.id}`);
});

router.post('/products', (req, res) => {
  forwardToFastAPI(req, res, '/products/');
});

router.post('/products/labels', (req, res) => {
  forwardToFastAPI(req, res, '/products/labels');
});

router.post('/products/validate-intended-use', (req, res) => {
  forwardToFastAPI(req, res, '/products/validate-intended-use');
});

// Purchases & Calculation
router.post('/purchases', (req, res) => {
  forwardToFastAPI(req, res, '/purchases/');
});

router.get('/purchases', (req, res) => {
  forwardToFastAPI(req, res, '/purchases/');
});

router.get('/purchases/calculate-quantity', (req, res) => {
  forwardToFastAPI(req, res, '/purchases/calculate-quantity');
});

// Applications & Plans
router.post('/application-plans', (req, res) => {
  forwardToFastAPI(req, res, '/applications/plans');
});

router.get('/application-plans', (req, res) => {
  forwardToFastAPI(req, res, '/applications/plans');
});

router.post('/applications', (req, res) => {
  forwardToFastAPI(req, res, '/applications/');
});

router.get('/applications', (req, res) => {
  forwardToFastAPI(req, res, '/applications/');
});

// Laboratory
router.post('/lab-requests', (req, res) => {
  forwardToFastAPI(req, res, '/lab-requests/');
});

router.get('/lab-requests', (req, res) => {
  forwardToFastAPI(req, res, '/lab-requests/');
});

router.get('/lab-requests/:id', (req, res) => {
  forwardToFastAPI(req, res, `/lab-requests/${req.params.id}`);
});

router.patch('/lab-requests/:id/status', (req, res) => {
  forwardToFastAPI(req, res, `/lab-requests/${req.params.id}/status`);
});

router.post('/lab-requests/:id/samples', upload.none(), (req, res) => {
  forwardToFastAPI(req, res, `/lab-requests/${req.params.id}/samples`);
});

router.post('/lab-reports', (req, res) => {
  forwardToFastAPI(req, res, '/lab-reports/');
});

router.get('/lab-reports', (req, res) => {
  forwardToFastAPI(req, res, '/lab-reports/');
});

router.get('/lab-reports/:id', (req, res) => {
  forwardToFastAPI(req, res, `/lab-reports/${req.params.id}`);
});

router.post('/lab-reports/:id/publish', (req, res) => {
  forwardToFastAPI(req, res, `/lab-reports/${req.params.id}/publish`);
});

// Standards
router.get('/standards', (req, res) => {
  forwardToFastAPI(req, res, '/standards/');
});

router.get('/standards/:id', (req, res) => {
  forwardToFastAPI(req, res, `/standards/${req.params.id}`);
});

router.post('/standards', (req, res) => {
  forwardToFastAPI(req, res, '/standards/');
});

router.patch('/standards/:id', (req, res) => {
  forwardToFastAPI(req, res, `/standards/${req.params.id}`);
});

// Crop Listings & Buyer-facing summary
router.post('/crop-listings', (req, res) => {
  forwardToFastAPI(req, res, '/crop-listings/');
});

router.get('/crop-listings', (req, res) => {
  forwardToFastAPI(req, res, '/crop-listings/');
});

router.get('/crop-listings/:id', (req, res) => {
  forwardToFastAPI(req, res, `/crop-listings/${req.params.id}`);
});

router.get('/crop-listings/:id/summary', (req, res) => {
  forwardToFastAPI(req, res, `/crop-listings/${req.params.id}/summary`);
});

// Admin
router.get('/admin/dashboard', (req, res) => {
  forwardToFastAPI(req, res, '/admin/dashboard');
});

router.get('/admin/users', (req, res) => {
  forwardToFastAPI(req, res, '/admin/users');
});

router.post('/admin/users', (req, res) => {
  forwardToFastAPI(req, res, '/admin/users');
});

router.patch('/admin/users/:id/status', (req, res) => {
  forwardToFastAPI(req, res, `/admin/users/${req.params.id}/status`);
});

router.get('/admin/audit-logs', (req, res) => {
  forwardToFastAPI(req, res, '/admin/audit-logs');
});

// Staff
router.get('/staff/dashboard', (req, res) => {
  forwardToFastAPI(req, res, '/staff/dashboard');
});

router.get('/staff/inspections', (req, res) => {
  forwardToFastAPI(req, res, '/staff/inspections');
});

router.post('/staff/inspections', (req, res) => {
  forwardToFastAPI(req, res, '/staff/inspections');
});

router.post('/staff/advice', (req, res) => {
  forwardToFastAPI(req, res, '/staff/advice');
});

// Shopkeeper
router.get('/shopkeeper/dashboard', (req, res) => {
  forwardToFastAPI(req, res, '/shopkeeper/dashboard');
});

router.post('/shopkeeper/shop', (req, res) => {
  forwardToFastAPI(req, res, '/shopkeeper/shop');
});

router.get('/shopkeeper/farmer-lookup/:farmer_id', (req, res) => {
  forwardToFastAPI(req, res, `/shopkeeper/farmer-lookup/${req.params.farmer_id}`);
});

router.get('/shopkeeper/inventory', (req, res) => {
  forwardToFastAPI(req, res, '/shopkeeper/inventory');
});

router.post('/shopkeeper/inventory', (req, res) => {
  forwardToFastAPI(req, res, '/shopkeeper/inventory');
});

router.patch('/shopkeeper/inventory/:id/adjust', (req, res) => {
  forwardToFastAPI(req, res, `/shopkeeper/inventory/${req.params.id}/adjust`);
});

// Notifications
router.get('/notifications', (req, res) => {
  forwardToFastAPI(req, res, '/notifications/');
});

router.patch('/notifications/:id/read', (req, res) => {
  forwardToFastAPI(req, res, `/notifications/${req.params.id}/read`);
});

router.post('/notifications/mark-all-read', (req, res) => {
  forwardToFastAPI(req, res, '/notifications/mark-all-read');
});

module.exports = router;

