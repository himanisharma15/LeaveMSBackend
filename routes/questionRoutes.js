const express = require('express');
const router = express.Router();
const {
  createQuestion,
  getAllQuestions,
  getQuestionById,
  updateQuestion,
  deleteQuestion,
  getSubjects
} = require('../controllers/questionController');
const { protect, admin } = require('../middleware/authMiddleware');

// Admin question management routes
router.post('/create', protect, admin, createQuestion);
router.get('/', protect, admin, getAllQuestions);
router.get('/subjects/list', protect, getSubjects);
router.get('/:id', protect, admin, getQuestionById);
router.put('/:id', protect, admin, updateQuestion);
router.delete('/:id', protect, admin, deleteQuestion);

module.exports = router;
