const express = require('express');
const {
    registerUser, 
    loginUser,
    getMe,
    logoutUser
} = require('../controllers/authController');

const { verifyToken } = require('../middlewares/authMiddlewares');

const authRouter = express.Router();

// Register a new user
authRouter.post('/register', registerUser);

// Login a user
authRouter.post('/login', loginUser);

// Get the logged in user
authRouter.get('/me', verifyToken, getMe);

// Logout a user
authRouter.post('/logout', logoutUser);

module.exports = authRouter;