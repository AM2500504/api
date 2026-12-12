const express = require('express');
const {
  requestEnrollment,
  retrieveEnrollments,
  decideEnrollment
} = require('../controllers/enrollmentController');

const { verifyRole } = require('../middlewares/authMiddlewares');

const enrollmentRouter = express.Router();

// Students request a course, doctors review requests on their own courses
enrollmentRouter.post('/', verifyRole('student'), requestEnrollment);               // Request enrolment
enrollmentRouter.get('/', verifyRole('doctor', 'student'), retrieveEnrollments);    // List enrolments for a doctor or a student
enrollmentRouter.patch('/:id', verifyRole('doctor'), decideEnrollment);             // Approve or reject

module.exports = enrollmentRouter;
