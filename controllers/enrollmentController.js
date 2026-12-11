const { db } = require('../db');
const { isCourseDoctor } = require('../utils/courseAccess');

const STATUSES = ['pending', 'approved', 'rejected'];

// An id must be a positive whole number
const isValidId = (value) => Number.isInteger(Number(value)) && Number(value) > 0;

// Enrolment requests on the courses this doctor teaches
// (optional ?status=pending|approved|rejected and ?course_id=)
const retrieveEnrollments = async (req, res) => {
    const { status, course_id } = req.query;

    if (status !== undefined && !STATUSES.includes(status)) {
        return res.status(400).json({ message: `status must be one of: ${STATUSES.join(', ')}` });
    }

    if (course_id !== undefined && !isValidId(course_id)) {
        return res.status(400).json({ message: 'Invalid course ID' });
    }

    try {
        // Joining course_doctor on this doctor's id keeps out other doctors' courses
        let query = `SELECT e.id, e.status, e.requested_at, e.decided_at,
                c.id AS course_id, c.code, c.title,
                u.id AS student_id, u.name AS student_name, u.email AS student_email, s.level
            FROM enrollment AS e
            JOIN course_doctor AS cd ON cd.course_id = e.course_id AND cd.user_id = ?
            JOIN course AS c ON c.id = e.course_id
            JOIN \`user\` AS u ON u.id = e.student_user_id
            LEFT JOIN student AS s ON s.user_id = u.id
            WHERE 1 = 1`;
        const params = [req.user.id];

        if (status !== undefined) {
            query += ' AND e.status = ?';
            params.push(status);
        }

        if (course_id !== undefined) {
            query += ' AND e.course_id = ?';
            params.push(course_id);
        }

        query += ' ORDER BY e.requested_at, e.id';

        const [enrollments] = await db.query(query, params);

        return res.status(200).json({
            results: enrollments.length,
            data: enrollments
        });
    } catch (error) {
        return res.status(500).json({ message: 'Database error' });
    }
};

// Approve or reject a pending enrolment (doctor of that course)
const decideEnrollment = async (req, res) => {
    const { id } = req.params;
    const { status } = req.body || {};

    if (!isValidId(id)) {
        return res.status(400).json({ message: 'Invalid enrolment ID' });
    }

    if (status !== 'approved' && status !== 'rejected') {
        return res.status(400).json({ message: 'status must be approved or rejected' });
    }

    try {
        const [rows] = await db.query(
            `SELECT e.course_id, e.status, c.is_active
             FROM enrollment AS e
             JOIN course AS c ON c.id = e.course_id
             WHERE e.id = ?`,
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({ message: 'Enrolment not found' });
        }

        if (!(await isCourseDoctor(req.user.id, rows[0].course_id))) {
            return res.status(403).json({ message: 'You do not teach this course' });
        }

        if (!rows[0].is_active) {
            return res.status(403).json({ message: 'Course is inactive' });
        }

        // A decision can't be changed once it's made
        if (rows[0].status !== 'pending') {
            return res.status(409).json({ message: 'Enrolment already decided' });
        }

        // "AND status = 'pending'" stops two doctors deciding the same request at once
        const [result] = await db.query(
            `UPDATE enrollment SET status = ?, decided_at = NOW()
             WHERE id = ? AND status = 'pending'`,
            [status, id]
        );

        if (result.affectedRows === 0) {
            return res.status(409).json({ message: 'Enrolment already decided' });
        }

        const [updated] = await db.query(
            `SELECT e.id, e.status, e.requested_at, e.decided_at,
                    c.id AS course_id, c.code, c.title,
                    u.id AS student_id, u.name AS student_name, u.email AS student_email, s.level
             FROM enrollment AS e
             JOIN course AS c ON c.id = e.course_id
             JOIN \`user\` AS u ON u.id = e.student_user_id
             LEFT JOIN student AS s ON s.user_id = u.id
             WHERE e.id = ?`,
            [id]
        );

        return res.status(200).json({
            message: `Enrolment ${status}`,
            data: updated[0]
        });
    } catch (error) {
        return res.status(500).json({ message: 'Database error' });
    }
};

module.exports = {
    retrieveEnrollments,
    decideEnrollment
};
