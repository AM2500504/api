const jwt = require('jsonwebtoken');
const { getFingerprint, fingerprintMatches, isTokenBindingEnabled } = require('../utils/fingerprint');
const { db } = require('../db');
const { isCourseDoctor } = require('../utils/courseAccess');
const getCookieOptions = require('../utils/cookieOptions');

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
            res.clearCookie('jwt', getCookieOptions());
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

// Allow the request only if the user is a doctor assigned to :courseId
// and the course is active
const verifyCourseDoctor = (req, res, next) => {
    verifyRole('doctor')(req, res, async () => {
        const { courseId } = req.params;

        if (!(Number.isInteger(Number(courseId)) && Number(courseId) > 0)) {
            return res.status(400).json({ message: 'Invalid course ID' });
        }

        try {
            const [courses] = await db.query('SELECT is_active FROM course WHERE id = ?', [courseId]);

            if (courses.length === 0) {
                return res.status(404).json({ message: 'Course not found' });
            }

            if (!courses[0].is_active) {
                return res.status(403).json({ message: 'Course is inactive' });
            }

            if (!(await isCourseDoctor(req.user.id, courseId))) {
                return res.status(403).json({ message: 'You do not teach this course' });
            }

            next();
        } catch (error) {
            return res.status(500).json({ message: 'Database error' });
        }
    });
}

module.exports = {
    verifyToken,
    verifyRole,
    verifyAdmin,
    verifyCourseDoctor
}
