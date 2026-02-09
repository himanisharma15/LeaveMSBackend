const Question = require('../models/Question');

/**
 * @desc    Create a new question
 * @route   POST /api/questions/create
 * @access  Private (Admin)
 */
const createQuestion = async (req, res) => {
  try {
    const { type, subject, difficulty, question, options, codingDetails, points, explanation } = req.body;

    // Validation
    if (type === 'mcq' && (!options || options.length < 2)) {
      return res.status(400).json({ message: 'MCQ must have at least 2 options' });
    }

    if (type === 'coding' && (!codingDetails || !codingDetails.testCases)) {
      return res.status(400).json({ message: 'Coding questions must have test cases' });
    }

    const newQuestion = await Question.create({
      type,
      subject,
      difficulty,
      question,
      options: type === 'mcq' ? options : undefined,
      codingDetails: type === 'coding' ? codingDetails : undefined,
      points: points || 1,
      explanation,
      createdBy: req.user._id
    });

    res.status(201).json({
      message: 'Question created successfully',
      question: newQuestion
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

/**
 * @desc    Get all questions
 * @route   GET /api/questions
 * @access  Private (Admin)
 */
const getAllQuestions = async (req, res) => {
  try {
    const { type, subject, difficulty, isActive } = req.query;
    let query = {};

    if (type) query.type = type;
    if (subject) query.subject = subject;
    if (difficulty) query.difficulty = difficulty;
    if (isActive !== undefined) query.isActive = isActive === 'true';

    const questions = await Question.find(query)
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 });

    res.json({ questions, count: questions.length });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

/**
 * @desc    Get question by ID
 * @route   GET /api/questions/:id
 * @access  Private (Admin)
 */
const getQuestionById = async (req, res) => {
  try {
    const question = await Question.findById(req.params.id)
      .populate('createdBy', 'name');

    if (!question) {
      return res.status(404).json({ message: 'Question not found' });
    }

    res.json({ question });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

/**
 * @desc    Update question
 * @route   PUT /api/questions/:id
 * @access  Private (Admin)
 */
const updateQuestion = async (req, res) => {
  try {
    const question = await Question.findById(req.params.id);

    if (!question) {
      return res.status(404).json({ message: 'Question not found' });
    }

    const { type, subject, difficulty, question: questionText, options, codingDetails, points, explanation, isActive } = req.body;

    if (type) question.type = type;
    if (subject) question.subject = subject;
    if (difficulty) question.difficulty = difficulty;
    if (questionText) question.question = questionText;
    if (options) question.options = options;
    if (codingDetails) question.codingDetails = codingDetails;
    if (points) question.points = points;
    if (explanation) question.explanation = explanation;
    if (isActive !== undefined) question.isActive = isActive;

    await question.save();

    res.json({
      message: 'Question updated successfully',
      question
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

/**
 * @desc    Delete question
 * @route   DELETE /api/questions/:id
 * @access  Private (Admin)
 */
const deleteQuestion = async (req, res) => {
  try {
    const question = await Question.findById(req.params.id);

    if (!question) {
      return res.status(404).json({ message: 'Question not found' });
    }

    // Soft delete by marking as inactive
    question.isActive = false;
    await question.save();

    res.json({ message: 'Question deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

/**
 * @desc    Get subjects list
 * @route   GET /api/questions/subjects/list
 * @access  Private
 */
const getSubjects = async (req, res) => {
  try {
    const subjects = await Question.distinct('subject', { isActive: true });
    res.json({ subjects });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  createQuestion,
  getAllQuestions,
  getQuestionById,
  updateQuestion,
  deleteQuestion,
  getSubjects
};
