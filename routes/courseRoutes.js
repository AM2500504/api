const express = require('express');
const {
  retrieveAllCourses,
  retrieveCourseById,
  createCourse,
  updateCourseById
} = require('../controllers/courseController');

const { verifyToken, verifyAdmin } = require('../middlewares/authMiddlewares');

const courseRouter = express.Router();

// Any logged-in user can browse courses
courseRouter.get('/', verifyToken, retrieveAllCourses);          // Get all courses
courseRouter.get('/:courseId', verifyToken, retrieveCourseById); // Get a specific course

// Only admins can change courses
courseRouter.post('/', verifyAdmin, createCourse);               // Add new course
courseRouter.patch('/:courseId', verifyAdmin, updateCourseById); // Update or deactivate a course

module.exports = courseRouter;
