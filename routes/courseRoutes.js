const express = require('express');
const {
  retrieveAllCourses,
  retrieveCourseById,
  createCourse,
  updateCourseById,
  assignDoctor,
  unassignDoctor
} = require('../controllers/courseController');
const {
  createAnnouncement,
  retrieveAnnouncements
} = require('../controllers/announcementController');
const {
  addMaterial,
  retrieveMaterials
} = require('../controllers/materialController');
const { uploadMaterialFile } = require('../middlewares/uploadMiddleware');

const { verifyToken, verifyAdmin, verifyCourseDoctor } = require('../middlewares/authMiddlewares');

const courseRouter = express.Router();

// Any logged-in user can browse courses
courseRouter.get('/', verifyToken, retrieveAllCourses);          // Get all courses
courseRouter.get('/:courseId', verifyToken, retrieveCourseById); // Get a specific course

// Only admins can change courses
courseRouter.post('/', verifyAdmin, createCourse);               // Add new course
courseRouter.patch('/:courseId', verifyAdmin, updateCourseById); // Update or deactivate a course

// Only admins can assign doctors to courses
courseRouter.post('/:courseId/doctors', verifyAdmin, assignDoctor);             // Assign a doctor
courseRouter.delete('/:courseId/doctors/:userId', verifyAdmin, unassignDoctor); // Remove a doctor

// Announcements: doctors of the course post, the controller checks who can read
courseRouter.get('/:courseId/announcements', verifyToken, retrieveAnnouncements);         // List announcements
courseRouter.post('/:courseId/announcements', verifyCourseDoctor, createAnnouncement);    // Post an announcement

// Materials: the doctor check runs before the upload so files are only saved for allowed users
courseRouter.get('/:courseId/materials', verifyToken, retrieveMaterials);                        // List materials
courseRouter.post('/:courseId/materials', verifyCourseDoctor, uploadMaterialFile, addMaterial); // Upload a material

module.exports = courseRouter;
