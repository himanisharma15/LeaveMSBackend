const Test = require('../models/Test');
const TestResult = require('../models/TestResult');
const LeaveRequest = require('../models/LeaveRequest');
const Question = require('../models/Question');

/**
 * @desc    Get test details for student
 * @route   GET /api/test/:testId
 * @access  Private (Student)
 */
const getTest = async (req, res) => {
  try {
    const test = await Test.findById(req.params.testId)
      .populate('questions.question')
      .populate('leaveRequest');

    if (!test) {
      return res.status(404).json({ message: 'Test not found' });
    }

    // Check if test belongs to the student
    if (test.student.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    // Check if test is expired
    if (test.status === 'completed') {
      return res.status(400).json({ message: 'Test already completed' });
    }

    res.json({ test });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

/**
 * @desc    Start test
 * @route   POST /api/test/:testId/start
 * @access  Private (Student)
 */
const startTest = async (req, res) => {
  try {
    const test = await Test.findById(req.params.testId);

    if (!test) {
      return res.status(404).json({ message: 'Test not found' });
    }

    if (test.student.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (test.status !== 'not_started') {
      return res.status(400).json({ message: 'Test already started or completed' });
    }

    test.status = 'in_progress';
    test.startTime = new Date();
    test.endTime = new Date(Date.now() + test.duration * 60 * 1000);

    await test.save();

    const populatedTest = await Test.findById(test._id)
      .populate('questions.question');

    res.json({
      message: 'Test started successfully',
      test: populatedTest
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

/**
 * @desc    Submit test
 * @route   POST /api/test/:testId/submit
 * @access  Private (Student)
 */
const submitTest = async (req, res) => {
  try {
    const { answers, autoSubmitted } = req.body;
    const test = await Test.findById(req.params.testId)
      .populate('questions.question')
      .populate('leaveRequest');

    if (!test) {
      return res.status(404).json({ message: 'Test not found' });
    }

    if (test.student.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (test.status === 'completed') {
      return res.status(400).json({ message: 'Test already submitted' });
    }

    // Evaluate answers
    const evaluatedAnswers = [];
    let totalScore = 0;
    let maxScore = 0;

    for (const answer of answers) {
      const question = test.questions.find(
        q => q.question._id.toString() === answer.questionId
      )?.question;

      if (!question) continue;

      maxScore += question.points;
      let isCorrect = false;
      let pointsEarned = 0;

      if (question.type === 'mcq') {
        // Check MCQ answer
        const correctOption = question.options.findIndex(opt => opt.isCorrect);
        isCorrect = answer.selectedOption === correctOption;
        pointsEarned = isCorrect ? question.points : 0;
      } else if (question.type === 'coding') {
        // Evaluate coding answer (simplified - in production use a code execution service)
        const testCaseResults = evaluateCodingAnswer(
          answer.code,
          question.codingDetails.testCases
        );
        
        const passedCases = testCaseResults.filter(tc => tc.passed).length;
        const totalCases = testCaseResults.length;
        
        isCorrect = passedCases === totalCases;
        pointsEarned = (passedCases / totalCases) * question.points;

        evaluatedAnswers.push({
          question: question._id,
          type: 'coding',
          code: answer.code,
          testCaseResults,
          isCorrect,
          pointsEarned
        });
        
        totalScore += pointsEarned;
        continue;
      }

      evaluatedAnswers.push({
        question: question._id,
        type: question.type,
        selectedOption: answer.selectedOption,
        isCorrect,
        pointsEarned
      });

      totalScore += pointsEarned;
    }

    // Calculate percentage and pass status
    const percentage = maxScore > 0 ? (totalScore / maxScore) * 100 : 0;
    const passed = percentage >= test.passingScore;

    // Calculate time taken
    const timeTaken = test.startTime 
      ? Math.round((Date.now() - test.startTime.getTime()) / 60000) 
      : 0;

    // Create test result
    const testResult = await TestResult.create({
      test: test._id,
      student: req.user._id,
      leaveRequest: test.leaveRequest._id,
      answers: evaluatedAnswers,
      totalScore: Math.round(totalScore * 100) / 100,
      maxScore,
      percentage: Math.round(percentage * 100) / 100,
      passed,
      submittedAt: Date.now(),
      timeTaken,
      autoSubmitted: autoSubmitted || false,
      violations: {
        tabSwitches: test.tabSwitchCount
      }
    });

    // Update test status
    test.status = 'completed';
    await test.save();

    // Update leave request
    await LeaveRequest.findByIdAndUpdate(test.leaveRequest._id, {
      status: 'test_completed',
      testResult: testResult._id,
      testScore: percentage,
      testPassed: passed
    });

    // If passed and Round 1, check if Round 2 needed
    if (passed && test.round === 1) {
      // Check if there are coding questions for Round 2
      const codingQuestions = await Question.find({
        subject: test.subject,
        type: 'coding',
        isActive: true
      }).limit(3);

      if (codingQuestions.length > 0) {
        // Create Round 2 test
        const round2Test = await Test.create({
          leaveRequest: test.leaveRequest._id,
          student: req.user._id,
          subject: test.subject,
          round: 2,
          questions: codingQuestions.map((q, index) => ({
            question: q._id,
            order: index + 1
          })),
          duration: 60, // 60 minutes for coding
          status: 'not_started'
        });

        await LeaveRequest.findByIdAndUpdate(test.leaveRequest._id, {
          test: round2Test._id,
          status: 'test_assigned'
        });

        return res.json({
          message: 'Test submitted successfully. Round 2 assigned.',
          testResult,
          nextRound: true
        });
      }
    }

    // Auto-approve if passed with high score
    if (passed && percentage >= 80) {
      await LeaveRequest.findByIdAndUpdate(test.leaveRequest._id, {
        status: 'approved',
        adminRemarks: 'Auto-approved based on excellent test performance'
      });
    }

    res.json({
      message: 'Test submitted successfully',
      testResult,
      nextRound: false
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

/**
 * Helper function to evaluate coding answers
 * (Simplified - In production, use a sandboxed code execution service)
 */
const evaluateCodingAnswer = (code, testCases) => {
  const results = [];
  
  for (const testCase of testCases) {
    try {
      // This is a simplified simulation
      // In production, use services like Judge0, Sphere Engine, or custom sandbox
      const passed = Math.random() > 0.3; // Simulated evaluation
      
      results.push({
        passed,
        input: testCase.input,
        expectedOutput: testCase.expectedOutput,
        actualOutput: passed ? testCase.expectedOutput : 'Different output',
        executionTime: Math.floor(Math.random() * 1000)
      });
    } catch (error) {
      results.push({
        passed: false,
        input: testCase.input,
        expectedOutput: testCase.expectedOutput,
        actualOutput: 'Runtime Error',
        executionTime: 0
      });
    }
  }
  
  return results;
};

/**
 * @desc    Report tab switch
 * @route   POST /api/test/:testId/violation
 * @access  Private (Student)
 */
const reportViolation = async (req, res) => {
  try {
    const { type } = req.body;
    const test = await Test.findById(req.params.testId);

    if (!test) {
      return res.status(404).json({ message: 'Test not found' });
    }

    if (type === 'tab_switch') {
      test.tabSwitchCount += 1;

      if (test.tabSwitchCount >= test.maxTabSwitches) {
        test.status = 'expired';
        await test.save();

        // Create failed test result
        await TestResult.create({
          test: test._id,
          student: req.user._id,
          leaveRequest: test.leaveRequest,
          answers: [],
          totalScore: 0,
          maxScore: 0,
          percentage: 0,
          passed: false,
          autoSubmitted: true,
          violations: {
            tabSwitches: test.tabSwitchCount
          }
        });

        await LeaveRequest.findByIdAndUpdate(test.leaveRequest, {
          status: 'rejected',
          adminRemarks: 'Test auto-failed due to multiple tab switches'
        });

        return res.status(400).json({
          message: 'Test terminated due to excessive violations',
          testEnded: true
        });
      }

      await test.save();
    }

    res.json({
      message: 'Violation recorded',
      tabSwitchCount: test.tabSwitchCount,
      remainingChances: test.maxTabSwitches - test.tabSwitchCount
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

/**
 * @desc    Get test result
 * @route   GET /api/test/result/:resultId
 * @access  Private
 */
const getTestResult = async (req, res) => {
  try {
    const result = await TestResult.findById(req.params.resultId)
      .populate('test')
      .populate('leaveRequest')
      .populate({
        path: 'answers.question',
        model: 'Question'
      });

    if (!result) {
      return res.status(404).json({ message: 'Test result not found' });
    }

    // Check authorization
    if (req.user.role === 'student' && result.student.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    res.json({ result });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  getTest,
  startTest,
  submitTest,
  reportViolation,
  getTestResult
};
