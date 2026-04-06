const mongoose = require('mongoose');

// Cache the connection across warm serverless invocations
let cachedConnection = null;

async function connectDB() {
  if (cachedConnection && mongoose.connection.readyState === 1) {
    return cachedConnection;
  }
  cachedConnection = await mongoose.connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
  });
  return cachedConnection;
}

const app = require('../server/app');

module.exports = async (req, res) => {
  await connectDB();
  return app(req, res);
};
