const { db } = require('../db');
const {
    validateRequired,
    validateLevel,
    validateCourseCode
} = require('../utils/validators');

const isAdmin = (req) => req.user.roles.includes('admin');

// A course id must be a positive whole number
const isValidId = (value) => Number.isInteger(Number(value)) && Number(value) > 0;

// Retrieve all courses (optional ?level=1..6, admins can add ?include_inactive=true)
const retrieveAllCourses = async (req, res) => {
    const { level, include_inactive } = req.query;

    if (level !== undefined) {
        const levelError = validateLevel(level);
        if (levelError) {
            return res.status(400).json({ message: levelError });
        }
    }

    try {
        let query = `SELECT * FROM course WHERE 1 = 1`;
        const params = [];

        // Only admins can see inactive courses
        if (!(isAdmin(req) && include_inactive === 'true')) {
            query += ' AND is_active = TRUE';
        }

        if (level !== undefined) {
            query += ' AND level = ?';
            params.push(String(level));
        }

        query += ' ORDER BY code';

        const [courses] = await db.query(query, params);

        return res.status(200).json({
            results: courses.length,
            data: courses
        });
    } catch (error) {
        return res.status(500).json({ message: 'Database error' });
    }
};

// Retrieve one course with its doctors
const retrieveCourseById = async (req, res) => {
    const { courseId } = req.params;

    if (!isValidId(courseId)) {
        return res.status(400).json({ message: 'Invalid course ID' });
    }

    try {
        const [courses] = await db.query(
            `SELECT id, code, level, title, description, is_active, created_at FROM course WHERE id = ?`,
            [courseId]
        );

        // Inactive courses look missing to non-admins so students can't tell they exist
        if (courses.length === 0 || (!courses[0].is_active && !isAdmin(req))) {
            return res.status(404).json({ message: 'Course not found' });
        }

        // Never select password_hash here
        const [doctors] = await db.query(
            `SELECT u.id, u.name
             FROM course_doctor AS cd
             JOIN \`user\` AS u ON u.id = cd.user_id
             WHERE cd.course_id = ?`,
            [courseId]
        );

        return res.status(200).json({
            data: { ...courses[0], doctors }
        });
    } catch (error) {
        return res.status(500).json({ message: 'Database error' });
    }
};

// Create a course (admin)
const createCourse = async (req, res) => {
    const { code, title, level, description } = req.body || {};

    // Clean the input (code is upper case so cs101 and CS101 are the same course)
    const cleanCode = typeof code === 'string' ? code.trim().toUpperCase() : '';
    const cleanTitle = typeof title === 'string' ? title.trim() : '';
    const cleanDescription = typeof description === 'string' && description.trim()
        ? description.trim()
        : null;

    const requiredError = validateRequired(
        { code: cleanCode, title: cleanTitle },
        ['code', 'title']
    );
    if (requiredError) {
        return res.status(400).json({ message: requiredError });
    }

    const codeError = validateCourseCode(cleanCode);
    if (codeError) {
        return res.status(400).json({ message: codeError });
    }

    if (cleanTitle.length > 150) {
        return res.status(400).json({ message: 'title must be 150 characters or less' });
    }

    const levelError = validateLevel(level);
    if (levelError) {
        return res.status(400).json({ message: levelError });
    }

    try {
        // The level column is an ENUM of strings
        const [result] = await db.query(
            'INSERT INTO course (code, level, title, description) VALUES (?, ?, ?, ?)',
            [cleanCode, String(level), cleanTitle, cleanDescription]
        );

        return res.status(201).json({
            message: 'Course created successfully',
            data: {
                id: result.insertId,
                code: cleanCode,
                title: cleanTitle,
                level: String(level),
                description: cleanDescription,
                is_active: true
            }
        });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ message: 'Course code already exists' });
        }

        return res.status(500).json({ message: 'Database error' });
    }
};

// Update a course (admin). Deactivating is PATCH { "is_active": false }
// The code can't be changed, so it is not read from the body
const updateCourseById = async (req, res) => {
    const { courseId } = req.params;
    const { title, level, description, is_active } = req.body || {};

    if (!isValidId(courseId)) {
        return res.status(400).json({ message: 'Invalid course ID' });
    }

    // Each field that was sent is checked and added to the update
    const updates = [];
    const params = [];

    if (title !== undefined) {
        const cleanTitle = typeof title === 'string' ? title.trim() : '';

        if (!cleanTitle || cleanTitle.length > 150) {
            return res.status(400).json({ message: 'title is required and must be 150 characters or less' });
        }

        updates.push('title = ?');
        params.push(cleanTitle);
    }

    if (level !== undefined) {
        const levelError = validateLevel(level);
        if (levelError) {
            return res.status(400).json({ message: levelError });
        }

        updates.push('level = ?');
        params.push(String(level));
    }

    if (description !== undefined) {
        if (description !== null && typeof description !== 'string') {
            return res.status(400).json({ message: 'description must be a string' });
        }

        updates.push('description = ?');
        params.push(description && description.trim() ? description.trim() : null);
    }

    if (is_active !== undefined) {
        if (typeof is_active !== 'boolean') {
            return res.status(400).json({ message: 'is_active must be true or false' });
        }

        updates.push('is_active = ?');
        params.push(is_active);
    }

    if (updates.length === 0) {
        return res.status(400).json({ message: 'No valid fields to update' });
    }

    try {
        // The column names above are written by us, the values are always ? parameters
        const [result] = await db.query(
            `UPDATE course SET ${updates.join(', ')} WHERE id = ?`,
            [...params, courseId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Course not found' });
        }

        const [courses] = await db.query(
            `SELECT id, code, level, title, description, is_active, created_at FROM course WHERE id = ?`,
            [courseId]
        );

        return res.status(200).json({
            message: 'Course updated successfully',
            data: courses[0]
        });
    } catch (error) {
        return res.status(500).json({ message: 'Database error' });
    }
};

// Assign a doctor to a course (admin)
const assignDoctor = async (req, res) => {
    const { courseId } = req.params;
    const { user_id } = req.body || {};

    if (!isValidId(courseId)) {
        return res.status(400).json({ message: 'Invalid course ID' });
    }

    if (!isValidId(user_id)) {
        return res.status(400).json({ message: 'user_id must be a positive whole number' });
    }

    try {
        // Inactive courses are allowed, the admin may be setting it up first
        const [courses] = await db.query('SELECT id FROM course WHERE id = ?', [courseId]);
        if (courses.length === 0) {
            return res.status(404).json({ message: 'Course not found' });
        }

        // The user must have the doctor role (this also covers a user that doesn't exist)
        const [doctors] = await db.query(
            `SELECT ur.user_id
             FROM user_role AS ur
             JOIN role AS r ON r.id = ur.role_id
             WHERE ur.user_id = ? AND r.role_name = 'doctor'`,
            [user_id]
        );
        if (doctors.length === 0) {
            return res.status(400).json({ message: 'User is not a doctor' });
        }

        await db.query(
            'INSERT INTO course_doctor (course_id, user_id) VALUES (?, ?)',
            [courseId, user_id]
        );

        return res.status(201).json({
            message: 'Doctor assigned successfully',
            data: { course_id: Number(courseId), user_id: Number(user_id) }
        });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ message: 'Doctor already assigned to this course' });
        }

        return res.status(500).json({ message: 'Database error' });
    }
};

// Remove a doctor from a course (admin)
const unassignDoctor = async (req, res) => {
    const { courseId, userId } = req.params;

    if (!isValidId(courseId) || !isValidId(userId)) {
        return res.status(400).json({ message: 'Invalid course or user ID' });
    }

    try {
        const [result] = await db.query(
            'DELETE FROM course_doctor WHERE course_id = ? AND user_id = ?',
            [courseId, userId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Assignment not found' });
        }

        return res.status(204).send();
    } catch (error) {
        return res.status(500).json({ message: 'Database error' });
    }
};

// Courses of the logged-in user
// Doctors get the courses they teach and students get the courses they asked to join
const retrieveMyCourses = async (req, res) => {
    if (req.user.roles.includes('student')) {
        try {
            const [courses] = await db.query(
                `SELECT c.id, c.code, c.level, c.title, c.description,
                        e.id AS enrollment_id, e.status, e.requested_at, e.decided_at
                 FROM enrollment AS e
                 JOIN course AS c ON c.id = e.course_id
                 WHERE e.student_user_id = ? AND c.is_active = TRUE
                 ORDER BY c.code`,
                [req.user.id]
            );

            return res.status(200).json({
                results: courses.length,
                data: courses
            });
        } catch (error) {
            return res.status(500).json({ message: 'Database error' });
        }
    }

    if (req.user.roles.includes('doctor')) {
        try {
            // Deactivated courses are hidden from their doctors too
            const [courses] = await db.query(
                `SELECT c.id, c.code, c.level, c.title, c.description, c.is_active, c.created_at
                 FROM course_doctor AS cd
                 JOIN course AS c ON c.id = cd.course_id
                 WHERE cd.user_id = ? AND c.is_active = TRUE
                 ORDER BY c.code`,
                [req.user.id]
            );

            return res.status(200).json({
                results: courses.length,
                data: courses
            });
        } catch (error) {
            return res.status(500).json({ message: 'Database error' });
        }
    }

    // Admins and any other role have no courses of their own
    return res.status(403).json({ message: 'Only students and doctors have their own courses' });
};

module.exports = {
    retrieveMyCourses,
    retrieveAllCourses,
    retrieveCourseById,
    createCourse,
    updateCourseById,
    assignDoctor,
    unassignDoctor
};
