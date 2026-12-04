const jwt = require('jsonwebtoken');

const verifyToken = (req, res, next) => {
    const token = req.cookies.jwt;

    if (!token){
        return res.status(401).json({
            message: "Authentication required: No token provided"
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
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
