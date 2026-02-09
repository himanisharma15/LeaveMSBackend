const LeaveRequest = require('../models/LeaveRequest');
const Test = require('../models/Test');
const Question = require('../models/Question');

/**
 * @desc    Create a new leave request
 * @route   POST /api/leave/create
 * @access  Private (Student)
 */
const createLeaveRequest = async (req, res) => {
  try {
    const { reason, startDate, endDate, subject } = req.body;

    // Validate dates
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (end <= start) {
      return res.status(400).json({ message: 'End date must be after start date' });
    }

    // Create leave request
    const leaveRequest = await LeaveRequest.create({
      student: req.user._id,
      reason,
      startDate: start,
      endDate: end,
      subject,
      status: 'pending'
    });

    // Generate test automatically
    await generateTestForLeave(leaveRequest._id, req.user._id, subject);

    const populatedLeave = await LeaveRequest.findById(leaveRequest._id)
      .populate('student', 'name email rollNumber')
      .populate('test');

    res.status(201).json({
      message: 'Leave request created successfully. Test assigned.',
      leaveRequest: populatedLeave
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

/**
 * Helper function to generate test for leave request
 */
const generateTestForLeave = async (leaveRequestId, studentId, subject) => {
  try {
    // Get random MCQ questions for Round 1
    const mcqQuestions = await Question.aggregate([
      { $match: { subject, type: 'mcq', isActive: true } },
      { $sample: { size: 10 } }
    ]);

    if (mcqQuestions.length === 0) {
      throw new Error('No questions available for this subject');
    }

    // Create test
    const test = await Test.create({
      leaveRequest: leaveRequestId,
      student: studentId,
      subject,
      round: 1,
      questions: mcqQuestions.map((q, index) => ({
        question: q._id,
        order: index + 1
      })),
      duration: 30, // 30 minutes
      status: 'not_started'
    });

    // Update leave request with test
    await LeaveRequest.findByIdAndUpdate(leaveRequestId, {
      test: test._id,
      status: 'test_assigned'
    });

    return test;
  } catch (error) {
    throw error;
  }
};

/**
 * @desc    Get all leave requests for student
 * @route   GET /api/leave/my-requests
 * @access  Private (Student)
 */
const getMyLeaveRequests = async (req, res) => {
  try {
    const leaveRequests = await LeaveRequest.find({ student: req.user._id })
      .populate('test')
      .populate('testResult')
      .populate('reviewedBy', 'name')
      .sort({ createdAt: -1 });

    res.json({ leaveRequests });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

/**
 * @desc    Get single leave request details
 * @route   GET /api/leave/:id
 * @access  Private
 */
const getLeaveRequestById = async (req, res) => {
  try {
    const leaveRequest = await LeaveRequest.findById(req.params.id)
      .populate('student', 'name email rollNumber department')
      .populate('test')
      .populate('testResult')
      .populate('reviewedBy', 'name');

    if (!leaveRequest) {
      return res.status(404).json({ message: 'Leave request not found' });
    }

    // Check authorization
    if (req.user.role === 'student' && leaveRequest.student._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    res.json({ leaveRequest });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

/**
 * @desc    Get all leave requests (Admin)
 * @route   GET /api/leave/admin/all
 * @access  Private (Admin)
 */
const getAllLeaveRequests = async (req, res) => {
  try {
    const { status, subject } = req.query;
    let query = {};

    if (status) query.status = status;
    if (subject) query.subject = subject;

    const leaveRequests = await LeaveRequest.find(query)
      .populate('student', 'name email rollNumber department')
      .populate('test')
      .populate('testResult')
      .populate('reviewedBy', 'name')
      .sort({ createdAt: -1 });

    res.json({ leaveRequests, count: leaveRequests.length });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

/**
 * @desc    Update leave request status (Admin)
 * @route   PUT /api/leave/admin/:id/review
 * @access  Private (Admin)
 */
const reviewLeaveRequest = async (req, res) => {
  try {
    const { status, remarks } = req.body;

    const leaveRequest = await LeaveRequest.findById(req.params.id);

    if (!leaveRequest) {
      return res.status(404).json({ message: 'Leave request not found' });
    }

    leaveRequest.status = status;
    leaveRequest.adminRemarks = remarks;
    leaveRequest.reviewedBy = req.user._id;
    leaveRequest.reviewedAt = Date.now();

    await leaveRequest.save();

    const updatedLeave = await LeaveRequest.findById(leaveRequest._id)
      .populate('student', 'name email rollNumber')
      .populate('reviewedBy', 'name');

    res.json({
      message: 'Leave request reviewed successfully',
      leaveRequest: updatedLeave
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

/**
 * @desc    Get dashboard statistics (Admin)
 * @route   GET /api/leave/admin/stats
 * @access  Private (Admin)
 */
const getDashboardStats = async (req, res) => {
  try {
    const totalRequests = await LeaveRequest.countDocuments();
    const pendingRequests = await LeaveRequest.countDocuments({ status: 'pending' });
    const approvedRequests = await LeaveRequest.countDocuments({ status: 'approved' });
    const rejectedRequests = await LeaveRequest.countDocuments({ status: 'rejected' });
    const testCompleted = await LeaveRequest.countDocuments({ status: 'test_completed' });
    
    const passedTests = await LeaveRequest.countDocuments({ testPassed: true });
    const failedTests = await LeaveRequest.countDocuments({ 
      testPassed: false,
      status: { $in: ['test_completed', 'rejected'] }
    });

    // Get subject-wise statistics
    const subjectStats = await LeaveRequest.aggregate([
      {
        $group: {
          _id: '$subject',
          count: { $sum: 1 },
          approved: {
            $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] }
          },
          avgScore: { $avg: '$testScore' }
        }
      }
    ]);

    res.json({
      totalRequests,
      pendingRequests,
      approvedRequests,
      rejectedRequests,
      testCompleted,
      passedTests,
      failedTests,
      passRate: totalRequests > 0 ? ((passedTests / totalRequests) * 100).toFixed(2) : 0,
      subjectStats
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  createLeaveRequest,
  getMyLeaveRequests,
  getLeaveRequestById,
  getAllLeaveRequests,
  reviewLeaveRequest,
  getDashboardStats
};
