const mongoose = require('mongoose');

/**
 * Leave Request Schema
 */
const leaveRequestSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  reason: {
    type: String,
    required: [true, 'Reason for leave is required'],
    trim: true,
    maxlength: [500, 'Reason cannot exceed 500 characters']
  },
  startDate: {
    type: Date,
    required: [true, 'Start date is required']
  },
  endDate: {
    type: Date,
    required: [true, 'End date is required']
  },
  subject: {
    type: String,
    required: [true, 'Subject is required'],
    trim: true
  },
  test: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Test'
  },
  testResult: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'TestResult'
  },
  status: {
    type: String,
    enum: ['pending', 'test_assigned', 'test_completed', 'approved', 'rejected'],
    default: 'pending'
  },
  testScore: {
    type: Number,
    default: 0
  },
  testPassed: {
    type: Boolean,
    default: false
  },
  adminRemarks: {
    type: String,
    trim: true
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  reviewedAt: {
    type: Date
  }
}, {
  timestamps: true
});

// Validate end date is after start date
leaveRequestSchema.pre('save', function(next) {
  if (this.endDate <= this.startDate) {
    next(new Error('End date must be after start date'));
  }
  next();
});

module.exports = mongoose.model('LeaveRequest', leaveRequestSchema);
