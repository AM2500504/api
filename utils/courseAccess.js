const { db } = require('../db');

// true if the user is assigned to teach the course
const isCourseDoctor = async (userId, courseId) => {
    const [rows] = await db.query(
        'SELECT id FROM course_doctor WHERE user_id = ? AND course_id = ?',
        [userId, courseId]
    );
    return rows.length > 0;
};

// true if the user can see the course announcements and materials
// That is admins, doctors of the course and students with an approved enrolment
const canViewCourse = async (user, courseId) => {
    if (user.roles.includes('admin')) return true;

    if (user.roles.includes('doctor') && await isCourseDoctor(user.id, courseId)) {
        return true;
    }

    if (user.roles.includes('student')) {
        const [rows] = await db.query(
            `SELECT id FROM enrollment
             WHERE student_user_id = ? AND course_id = ? AND status = 'approved'`,
            [user.id, courseId]
        );
        return rows.length > 0;
    }

    // Any other role can't see course content
    return false;
};

module.exports = {
    isCourseDoctor,
    canViewCourse
};
