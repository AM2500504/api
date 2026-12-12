const os = require('os');
const express = require('express');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const cors = require('cors');
const { getAllowedOrigins } = require('./utils/fingerprint');
const { db } = require('./db');

const userRouter = require('./routes/userRoutes');
const authRouter = require('./routes/authRoutes');
const courseRouter = require('./routes/courseRoutes');
const meRouter = require('./routes/meRoutes');
const announcementRouter = require('./routes/announcementRoutes');
const enrollmentRouter = require('./routes/enrollmentRoutes');
const materialRouter = require('./routes/materialRoutes');

// Create an instance of the Express application
const app = express(); 

// behind a hosting proxy, this makes req.ip the user's ip instead of the proxy's
app.set('trust proxy', 1);

// health check for the host, placed before the rate limiter so it is never blocked
app.get('/health', async (req, res) => {
  const instance = process.env.INSTANCE_NAME || os.hostname();

  try {
    await db.query({ sql: 'SELECT 1', timeout: 5000 });
    return res.status(200).json({ status: 'ok', db: 'ok', instance, uptime: process.uptime() });
  } catch (error) {
    return res.status(503).json({ status: 'error', db: 'down', instance });
  }
});

// Rate limiting middleware to prevent abuse
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});

// stricter limit on login so nobody can guess passwords quickly
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit each IP to 5 login attempts per windowMs
  message: 'Too many login attempts from this IP, please try again later.'
});
 
// Use middleware to parse JSON data from request bodies
app.use(express.json());
app.use(cors({
  origin: getAllowedOrigins(),
  credentials: true
}));
app.use(cookieParser());
// rate limiting only runs when FEATURE_RATE_LIMIT=true in .env
if (process.env.FEATURE_RATE_LIMIT === 'true') {
  app.use(limiter); // Apply rate limiting to all requests
  app.use('/auth/login', loginLimiter); // Stricter limit on login
}

app.use('/users', userRouter);
app.use('/auth', authRouter);
app.use('/courses', courseRouter);
app.use('/me', meRouter);
app.use('/announcements', announcementRouter);
app.use('/enrollments', enrollmentRouter);
app.use('/materials', materialRouter);

module.exports = {
  app,
};