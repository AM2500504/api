const jwt = require('jsonwebtoken');
const { getFingerprint, fingerprintMatches, isTokenBindingEnabled } = require('../utils/fingerprint');

const verifyToken = (req, res, next) => {
    const token = req.cookies.jwt;

    if (!token){
        return res.status(401).json({
            message: "Authentication required: No token provided"
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // a stolen token fails here, because the thief's browser gives a different fingerprint
        if (isTokenBindingEnabled() && !fingerprintMatches(getFingerprint(req), decoded.fp)){
            res.clearCookie('jwt', { httpOnly: true, secure: false, sameSite: 'lax' });
            return res.status(401).json({
                message: "Token not valid from this browser or origin"
            });
        }

        req.user = {
            id: decoded.id,
            roles: decoded.roles || []
        }

        next();

    } catch (error){
        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }

}

// Allow the request if the user has at least one of the given roles
const verifyRole = (...roles) => (req, res, next) => {
    verifyToken(req, res, () => {
        if (!roles.some((role) => req.user.roles.includes(role))){
            return res.status(403).json({
                message: "Access denied"
            });
        }

        next();
    });
}

const verifyAdmin = verifyRole('admin');

module.exports = {
    verifyToken,
    verifyRole,
    verifyAdmin
}
