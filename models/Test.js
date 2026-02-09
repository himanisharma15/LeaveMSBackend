const mongoose = require('mongoose');

/**
 * Test Schema - Represents a test assigned to a leave request
 */
const testSchema = new mongoose.Schema({
  leaveRequest: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'LeaveRequest',
    required: true
  },
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  subject: {
    type: String,
    required: true
  },
  round: {
    type: Number,
    enum: [1, 2],
    default: 1
  },
  questions: [{
    question: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question'
    },
    order: Number
  }],
  duration: {
    type: Number,
    required: true,
    default: 30 // minutes
  },
  startTime: {
    type: Date
  },
  endTime: {
    type: Date
  },
  status: {
    type: String,
    enum: ['not_started', 'in_progress', 'completed', 'expired'],
    default: 'not_started'
  },
  tabSwitchCount: {
    type: Number,
    default: 0
  },
  maxTabSwitches: {
    type: Number,
    default: 3
  },
  passingScore: {
    type: Number,
    default: 60 // percentage
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Test', testSchema);
