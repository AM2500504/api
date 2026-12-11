const express = require('express');
const { deleteAnnouncement } = require('../controllers/announcementController');

const { verifyRole } = require('../middlewares/authMiddlewares');

const announcementRouter = express.Router();

// Posting and listing live under /courses/:courseId/announcements
announcementRouter.delete('/:id', verifyRole('doctor'), deleteAnnouncement); // Delete an announcement

module.exports = announcementRouter;
