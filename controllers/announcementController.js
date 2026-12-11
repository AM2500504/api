const { db } = require('../db');
const { isCourseDoctor, canViewCourse } = require('../utils/courseAccess');

const isAdmin = (req) => req.user.roles.includes('admin');

// An id must be a positive whole number
const isValidId = (value) => Number.isInteger(Number(value)) && Number(value) > 0;

// Post an announcement (course doctor, checked by verifyCourseDoctor)
const createAnnouncement = async (req, res) => {
    const { courseId } = req.params;
    const { title, body } = req.body || {};

    const cleanTitle = typeof title === 'string' ? title.trim() : '';

    if (!cleanTitle || cleanTitle.length > 150) {
        return res.status(400).json({ message: 'title is required and must be 150 characters or less' });
    }

    if (body !== undefined && body !== null && typeof body !== 'string') {
        return res.status(400).json({ message: 'body must be a string' });
    }

    const cleanBody = body && body.trim() ? body.trim() : null;

    try {
        const [result] = await db.query(
            'INSERT INTO course_announcement (course_id, author_id, title, body) VALUES (?, ?, ?, ?)',
            [courseId, req.user.id, cleanTitle, cleanBody]
        );

        const [rows] = await db.query(
            'SELECT id, course_id, author_id, title, body, created_at FROM course_announcement WHERE id = ?',
            [result.insertId]
        );

        return res.status(201).json({
            message: 'Announcement posted successfully',
            data: rows[0]
        });
    } catch (error) {
        return res.status(500).json({ message: 'Database error' });
    }
};

// List a course's announcements, newest first
// (admin, doctors of the course, students with an approved enrolment)
const retrieveAnnouncements = async (req, res) => {
    const { courseId } = req.params;

    if (!isValidId(courseId)) {
        return res.status(400).json({ message: 'Invalid course ID' });
    }

    try {
        const [courses] = await db.query('SELECT is_active FROM course WHERE id = ?', [courseId]);

        // Same as GET /courses/:id, inactive courses look missing to non-admins
        if (courses.length === 0 || (!courses[0].is_active && !isAdmin(req))) {
            return res.status(404).json({ message: 'Course not found' });
        }

        if (!(await canViewCourse(req.user, courseId))) {
            return res.status(403).json({ message: 'You need an approved enrolment to view this course' });
        }

        // LEFT JOIN so posts by a deleted doctor still show (author_name is null)
        const [announcements] = await db.query(
            `SELECT a.id, a.title, a.body, a.created_at, a.author_id, u.name AS author_name
             FROM course_announcement AS a
             LEFT JOIN \`user\` AS u ON u.id = a.author_id
             WHERE a.course_id = ?
             ORDER BY a.created_at DESC, a.id DESC`,
            [courseId]
        );

        return res.status(200).json({
            results: announcements.length,
            data: announcements
        });
    } catch (error) {
        return res.status(500).json({ message: 'Database error' });
    }
};

// Delete an announcement (any doctor of that course)
const deleteAnnouncement = async (req, res) => {
    const { id } = req.params;

    if (!isValidId(id)) {
        return res.status(400).json({ message: 'Invalid announcement ID' });
    }

    try {
        const [rows] = await db.query('SELECT course_id FROM course_announcement WHERE id = ?', [id]);

        if (rows.length === 0) {
            return res.status(404).json({ message: 'Announcement not found' });
        }

        if (!(await isCourseDoctor(req.user.id, rows[0].course_id))) {
            return res.status(403).json({ message: 'You do not teach this course' });
        }

        await db.query('DELETE FROM course_announcement WHERE id = ?', [id]);

        return res.status(204).send();
    } catch (error) {
        return res.status(500).json({ message: 'Database error' });
    }
};

module.exports = {
    createAnnouncement,
    retrieveAnnouncements,
    deleteAnnouncement
};
