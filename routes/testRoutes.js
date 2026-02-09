const express = require('express');
const router = express.Router();
const {
  getTest,
  startTest,
  submitTest,
  reportViolation,
  getTestResult
} = require('../controllers/testController');
const { protect, student } = require('../middleware/authMiddleware');

// Student test routes
router.get('/:testId', protect, student, getTest);
router.post('/:testId/start', protect, student, startTest);
router.post('/:testId/submit', protect, student, submitTest);
router.post('/:testId/violation', protect, student, reportViolation);
router.get('/result/:resultId', protect, getTestResult);

module.exports = router;
