const express = require('express');
const { retrieveMyCourses } = require('../controllers/courseController');

const { verifyRole } = require('../middlewares/authMiddlewares');

const meRouter = express.Router();

// Courses of the logged-in doctor or student
meRouter.get('/courses', verifyRole('doctor', 'student'), retrieveMyCourses);

module.exports = meRouter;
