const express = require('express');
const { retrieveMyCourses } = require('../controllers/courseController');

const { verifyRole } = require('../middlewares/authMiddlewares');

const meRouter = express.Router();

// Courses the logged-in doctor teaches (students come later)
meRouter.get('/courses', verifyRole('doctor', 'student'), retrieveMyCourses);

module.exports = meRouter;
