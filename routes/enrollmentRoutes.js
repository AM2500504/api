const express = require('express');
const {
  retrieveEnrollments,
  decideEnrollment
} = require('../controllers/enrollmentController');

const { verifyRole } = require('../middlewares/authMiddlewares');

const enrollmentRouter = express.Router();

// Doctors review requests on their own courses
// (students requesting and viewing their enrolments come later)
enrollmentRouter.get('/', verifyRole('doctor'), retrieveEnrollments);    // List requests
enrollmentRouter.patch('/:id', verifyRole('doctor'), decideEnrollment);  // Approve or reject

module.exports = enrollmentRouter;
