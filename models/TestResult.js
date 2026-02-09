const mongoose = require('mongoose');

/**
 * Test Result Schema - Stores student's answers and evaluation
 */
const testResultSchema = new mongoose.Schema({
  test: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Test',
    required: true
  },
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  leaveRequest: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'LeaveRequest',
    required: true
  },
  answers: [{
    question: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question'
    },
    type: {
      type: String,
      enum: ['mcq', 'coding']
    },
    // For MCQ
    selectedOption: Number,
    // For Coding
    code: String,
    testCaseResults: [{
      passed: Boolean,
      input: String,
      expectedOutput: String,
      actualOutput: String,
      executionTime: Number
    }],
    isCorrect: Boolean,
    pointsEarned: Number
  }],
  totalScore: {
    type: Number,
    default: 0
  },
  maxScore: {
    type: Number,
    default: 0
  },
  percentage: {
    type: Number,
    default: 0
  },
  passed: {
    type: Boolean,
    default: false
  },
  submittedAt: {
    type: Date,
    default: Date.now
  },
  timeTaken: {
    type: Number // minutes
  },
  autoSubmitted: {
    type: Boolean,
    default: false
  },
  violations: {
    tabSwitches: {
      type: Number,
      default: 0
    },
    copyPasteAttempts: {
      type: Number,
      default: 0
    }
  }
}, {
  timestamps: true
});

// Calculate percentage before saving
testResultSchema.pre('save', function(next) {
  if (this.maxScore > 0) {
    this.percentage = Math.round((this.totalScore / this.maxScore) * 100);
  }
  next();
});

module.exports = mongoose.model('TestResult', testResultSchema);
