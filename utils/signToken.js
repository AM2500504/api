const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');
dotenv.config();

// sign the token (roles is an array, a user can have more than one)
// fp (fingerprint) is stored in the token so we can check it on later requests
const signToken = (id, roles, fp) =>{
    return jwt.sign({id, roles, fp}, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN
    })
}

module.exports = signToken