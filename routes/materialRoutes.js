const express = require('express');
const {
  downloadMaterial,
  deleteMaterial
} = require('../controllers/materialController');

const { verifyToken, verifyRole } = require('../middlewares/authMiddlewares');

const materialRouter = express.Router();

// Uploading and listing live under /courses/:courseId/materials
materialRouter.get('/:id/download', verifyToken, downloadMaterial);  // Download a file (access checked in controller)
materialRouter.delete('/:id', verifyRole('doctor'), deleteMaterial); // Delete a material and its file

module.exports = materialRouter;
