require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Question = require('./models/Question');
const connectDB = require('./config/database');

const seedDatabase = async () => {
  try {
    await connectDB();

    console.log('🌱 Starting database seeding...');

    // Clear existing data
    console.log('🗑️  Clearing existing data...');
    await User.deleteMany({});
    await Question.deleteMany({});

    // Create admin user
    console.log('👤 Creating admin user...');
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'password123',
      role: 'admin'
    });
    console.log('✅ Admin created:', admin.email);

    // Create student users
    console.log('👥 Creating student users...');
    const student1 = await User.create({
      name: 'John Doe',
      email: 'student@example.com',
      password: 'password123',
      role: 'student',
      rollNumber: '2024001',
      department: 'Computer Science'
    });

    const student2 = await User.create({
      name: 'Jane Smith',
      email: 'jane@example.com',
      password: 'password123',
      role: 'student',
      rollNumber: '2024002',
      department: 'Information Technology'
    });
    console.log('✅ Students created:', student1.email, student2.email);

    // Create Mathematics MCQ questions
    console.log('📝 Creating Mathematics questions...');
    await Question.create([
      {
        type: 'mcq',
        subject: 'Mathematics',
        difficulty: 'easy',
        question: 'What is the value of π (pi) approximately?',
        options: [
          { text: '2.14', isCorrect: false },
          { text: '3.14', isCorrect: true },
          { text: '4.14', isCorrect: false },
          { text: '5.14', isCorrect: false }
        ],
        points: 1,
        explanation: 'Pi (π) is approximately equal to 3.14159...',
        createdBy: admin._id
      },
      {
        type: 'mcq',
        subject: 'Mathematics',
        difficulty: 'medium',
        question: 'What is the derivative of x²?',
        options: [
          { text: 'x', isCorrect: false },
          { text: '2x', isCorrect: true },
          { text: 'x²', isCorrect: false },
          { text: '2x²', isCorrect: false }
        ],
        points: 2,
        explanation: 'Using the power rule: d/dx(x²) = 2x',
        createdBy: admin._id
      },
      {
        type: 'mcq',
        subject: 'Mathematics',
        difficulty: 'hard',
        question: 'What is the integral of 1/x?',
        options: [
          { text: 'x²', isCorrect: false },
          { text: 'ln(x)', isCorrect: true },
          { text: '1/x²', isCorrect: false },
          { text: 'e^x', isCorrect: false }
        ],
        points: 3,
        explanation: 'The integral of 1/x is ln|x| + C',
        createdBy: admin._id
      }
    ]);

    // Create Programming MCQ questions
    console.log('📝 Creating Programming questions...');
    await Question.create([
      {
        type: 'mcq',
        subject: 'Programming',
        difficulty: 'easy',
        question: 'Which of the following is not a JavaScript data type?',
        options: [
          { text: 'String', isCorrect: false },
          { text: 'Number', isCorrect: false },
          { text: 'Character', isCorrect: true },
          { text: 'Boolean', isCorrect: false }
        ],
        points: 1,
        explanation: 'JavaScript has String, Number, Boolean, etc., but not Character as a separate type',
        createdBy: admin._id
      },
      {
        type: 'mcq',
        subject: 'Programming',
        difficulty: 'medium',
        question: 'What is the time complexity of binary search?',
        options: [
          { text: 'O(n)', isCorrect: false },
          { text: 'O(log n)', isCorrect: true },
          { text: 'O(n²)', isCorrect: false },
          { text: 'O(1)', isCorrect: false }
        ],
        points: 2,
        explanation: 'Binary search divides the search space in half each time, resulting in O(log n)',
        createdBy: admin._id
      },
      {
        type: 'mcq',
        subject: 'Programming',
        difficulty: 'hard',
        question: 'Which design pattern ensures a class has only one instance?',
        options: [
          { text: 'Factory Pattern', isCorrect: false },
          { text: 'Singleton Pattern', isCorrect: true },
          { text: 'Observer Pattern', isCorrect: false },
          { text: 'Strategy Pattern', isCorrect: false }
        ],
        points: 3,
        explanation: 'Singleton pattern restricts class instantiation to a single instance',
        createdBy: admin._id
      }
    ]);

    // Create Coding questions
    console.log('💻 Creating Coding questions...');
    await Question.create([
      {
        type: 'coding',
        subject: 'Programming',
        difficulty: 'easy',
        question: 'Write a function that returns the sum of two numbers.',
        codingDetails: {
          starterCode: 'function sum(a, b) {\n  // Write your code here\n}',
          testCases: [
            { input: '2, 3', expectedOutput: '5', isHidden: false },
            { input: '10, 20', expectedOutput: '30', isHidden: false },
            { input: '-5, 5', expectedOutput: '0', isHidden: true }
          ]
        },
        points: 2,
        explanation: 'Simply return a + b',
        createdBy: admin._id
      },
      {
        type: 'coding',
        subject: 'Programming',
        difficulty: 'medium',
        question: 'Write a function to check if a string is a palindrome.',
        codingDetails: {
          starterCode: 'function isPalindrome(str) {\n  // Write your code here\n}',
          testCases: [
            { input: 'racecar', expectedOutput: 'true', isHidden: false },
            { input: 'hello', expectedOutput: 'false', isHidden: false },
            { input: 'madam', expectedOutput: 'true', isHidden: true }
          ]
        },
        points: 3,
        explanation: 'Compare the string with its reverse',
        createdBy: admin._id
      },
      {
        type: 'coding',
        subject: 'Programming',
        difficulty: 'hard',
        question: 'Write a function to find the nth Fibonacci number.',
        codingDetails: {
          starterCode: 'function fibonacci(n) {\n  // Write your code here\n}',
          testCases: [
            { input: '5', expectedOutput: '5', isHidden: false },
            { input: '10', expectedOutput: '55', isHidden: false },
            { input: '15', expectedOutput: '610', isHidden: true }
          ]
        },
        points: 4,
        explanation: 'Use dynamic programming or recursion with memoization',
        createdBy: admin._id
      }
    ]);

    // Create Physics questions
    console.log('📝 Creating Physics questions...');
    await Question.create([
      {
        type: 'mcq',
        subject: 'Physics',
        difficulty: 'easy',
        question: 'What is the SI unit of force?',
        options: [
          { text: 'Joule', isCorrect: false },
          { text: 'Newton', isCorrect: true },
          { text: 'Watt', isCorrect: false },
          { text: 'Pascal', isCorrect: false }
        ],
        points: 1,
        explanation: 'Force is measured in Newtons (N) in the SI system',
        createdBy: admin._id
      },
      {
        type: 'mcq',
        subject: 'Physics',
        difficulty: 'medium',
        question: 'What is the speed of light in vacuum?',
        options: [
          { text: '3 × 10⁸ m/s', isCorrect: true },
          { text: '3 × 10⁶ m/s', isCorrect: false },
          { text: '3 × 10⁹ m/s', isCorrect: false },
          { text: '3 × 10⁷ m/s', isCorrect: false }
        ],
        points: 2,
        explanation: 'Speed of light (c) = 3 × 10⁸ meters per second',
        createdBy: admin._id
      }
    ]);

    // Create Chemistry questions
    console.log('📝 Creating Chemistry questions...');
    await Question.create([
      {
        type: 'mcq',
        subject: 'Chemistry',
        difficulty: 'easy',
        question: 'What is the chemical symbol for water?',
        options: [
          { text: 'H₂O', isCorrect: true },
          { text: 'O₂', isCorrect: false },
          { text: 'CO₂', isCorrect: false },
          { text: 'H₂', isCorrect: false }
        ],
        points: 1,
        explanation: 'Water is composed of 2 hydrogen atoms and 1 oxygen atom: H₂O',
        createdBy: admin._id
      },
      {
        type: 'mcq',
        subject: 'Chemistry',
        difficulty: 'medium',
        question: 'What is the atomic number of Carbon?',
        options: [
          { text: '4', isCorrect: false },
          { text: '6', isCorrect: true },
          { text: '8', isCorrect: false },
          { text: '12', isCorrect: false }
        ],
        points: 2,
        explanation: 'Carbon has 6 protons, giving it an atomic number of 6',
        createdBy: admin._id
      }
    ]);

    const questionCount = await Question.countDocuments();
    console.log(`\n✅ Successfully seeded ${questionCount} questions!`);
    console.log('\n📊 Summary:');
    console.log('   - Admin User: admin@example.com / password123');
    console.log('   - Student 1: student@example.com / password123');
    console.log('   - Student 2: jane@example.com / password123');
    console.log(`   - Total Questions: ${questionCount}`);
    console.log('\n🚀 You can now start using the application!');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  }
};

seedDatabase();
