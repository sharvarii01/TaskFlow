const connectDB = require('../backend/src/config/db');
const app = require('../backend/src/app');

module.exports = async (req, res) => {
  try {
    await connectDB();
    return app(req, res);
  } catch (error) {
    console.error('Serverless initialization error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Database connection failed. Please check server environment variables.',
    });
  }
};
