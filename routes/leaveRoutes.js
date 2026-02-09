const express = require('express');
const router = express.Router();
const {
  createLeaveRequest,
  getMyLeaveRequests,
  getLeaveRequestById,
  getAllLeaveRequests,
  reviewLeaveRequest,
  getDashboardStats
} = require('../controllers/leaveController');
const { protect, admin, student } = require('../middleware/authMiddleware');

// Student routes
router.post('/create', protect, student, createLeaveRequest);
router.get('/my-requests', protect, student, getMyLeaveRequests);

// Common routes
router.get('/:id', protect, getLeaveRequestById);

// Admin routes
router.get('/admin/all', protect, admin, getAllLeaveRequests);
router.get('/admin/stats', protect, admin, getDashboardStats);
router.put('/admin/:id/review', protect, admin, reviewLeaveRequest);

module.exports = router;
