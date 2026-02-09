const mongoose = require('mongoose');

/**
 * Question Schema - Stores both MCQ and Coding questions
 */
const questionSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['mcq', 'coding'],
    required: true
  },
  subject: {
    type: String,
    required: true,
    trim: true
  },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    required: true
  },
  question: {
    type: String,
    required: [true, 'Question text is required'],
    trim: true
  },
  // For MCQ questions
  options: [{
    text: String,
    isCorrect: Boolean
  }],
  // For Coding questions
  codingDetails: {
    starterCode: String,
    testCases: [{
      input: String,
      expectedOutput: String,
      isHidden: {
        type: Boolean,
        default: false
      }
    }],
    timeLimit: {
      type: Number,
      default: 2000 // milliseconds
    },
    memoryLimit: {
      type: Number,
      default: 256 // MB
    }
  },
  points: {
    type: Number,
    default: 1
  },
  explanation: {
    type: String,
    trim: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

// Index for faster queries
questionSchema.index({ subject: 1, difficulty: 1, type: 1, isActive: 1 });

module.exports = mongoose.model('Question', questionSchema);
