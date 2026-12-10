const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');
dotenv.config();

// sign the token (roles is an array, a user can have more than one)
const signToken = (id, roles) =>{
    return jwt.sign({id, roles}, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN
    })
}

module.exports = signToken