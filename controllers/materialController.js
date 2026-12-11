const path = require('path');
const fs = require('fs/promises');
const crypto = require('crypto');
const { db } = require('../db');
const { isCourseDoctor, canViewCourse } = require('../utils/courseAccess');
const { UPLOAD_DIR, ALLOWED_EXTENSIONS } = require('../middlewares/uploadMiddleware');

const isAdmin = (req) => req.user.roles.includes('admin');

// An id must be a positive whole number
const isValidId = (value) => Number.isInteger(Number(value)) && Number(value) > 0;

// Delete a stored file, it's fine if it's already gone
const removeFile = async (fileName) => {
    try {
        await fs.unlink(path.join(UPLOAD_DIR, fileName));
    } catch (error) {
        if (error.code !== 'ENOENT') console.error('Could not delete file:', error.message);
    }
};

// Upload a material (course doctor, checked by verifyCourseDoctor before the upload)
// POST /courses/:courseId/materials?title=Week 1&filename=lecture1.pdf
// with the file itself as the request body
const addMaterial = async (req, res) => {
    const { courseId } = req.params;
    const title = typeof req.query.title === 'string' ? req.query.title.trim() : '';

    // basename removes any folder part, e.g. "../../x.pdf" becomes "x.pdf"
    const originalName = typeof req.query.filename === 'string'
        ? path.basename(req.query.filename.trim())
        : '';

    if (!title || title.length > 150) {
        return res.status(400).json({ message: 'title is required and must be 150 characters or less' });
    }

    if (!originalName || originalName.length > 255) {
        return res.status(400).json({ message: 'filename is required and must be 255 characters or less' });
    }

    const ext = path.extname(originalName).toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
        return res.status(400).json({ message: `File type not allowed. Allowed: ${ALLOWED_EXTENSIONS.join(', ')}` });
    }

    if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        return res.status(400).json({ message: 'file is required (send it as the request body)' });
    }

    // We pick a random name, so a user can't choose where the file is saved
    const storedName = crypto.randomBytes(16).toString('hex');

    try {
        await fs.mkdir(UPLOAD_DIR, { recursive: true });
        await fs.writeFile(path.join(UPLOAD_DIR, storedName), req.body);
    } catch (error) {
        return res.status(500).json({ message: 'Could not save the file' });
    }

    try {
        // Only the random stored name goes in file_path, never a full path
        const [result] = await db.query(
            `INSERT INTO material (course_id, uploaded_by, title, file_path, original_name)
             VALUES (?, ?, ?, ?, ?)`,
            [courseId, req.user.id, title, storedName, originalName]
        );

        return res.status(201).json({
            message: 'Material uploaded successfully',
            data: {
                id: result.insertId,
                course_id: Number(courseId),
                title,
                original_name: originalName
            }
        });
    } catch (error) {
        // The file was saved but the row wasn't, so don't leave the file behind
        await removeFile(storedName);
        return res.status(500).json({ message: 'Database error' });
    }
};

// Look up the course and check the user can see it. Sends the error and returns false if not
const checkCourseAccess = async (req, res, courseId) => {
    const [courses] = await db.query('SELECT is_active FROM course WHERE id = ?', [courseId]);

    // Inactive courses look missing to non-admins
    if (courses.length === 0 || (!courses[0].is_active && !isAdmin(req))) {
        res.status(404).json({ message: 'Course not found' });
        return false;
    }

    if (!(await canViewCourse(req.user, courseId))) {
        res.status(403).json({ message: 'You need an approved enrolment to view this course' });
        return false;
    }

    return true;
};

// List a course's materials (never shows file_path)
const retrieveMaterials = async (req, res) => {
    const { courseId } = req.params;

    if (!isValidId(courseId)) {
        return res.status(400).json({ message: 'Invalid course ID' });
    }

    try {
        if (!(await checkCourseAccess(req, res, courseId))) return;

        const [materials] = await db.query(
            `SELECT m.id, m.title, m.original_name, m.uploaded_at, u.name AS uploaded_by_name
             FROM material AS m
             LEFT JOIN \`user\` AS u ON u.id = m.uploaded_by
             WHERE m.course_id = ?
             ORDER BY m.uploaded_at DESC, m.id DESC`,
            [courseId]
        );

        return res.status(200).json({
            results: materials.length,
            data: materials
        });
    } catch (error) {
        return res.status(500).json({ message: 'Database error' });
    }
};

// Download a material file after the access check
const downloadMaterial = async (req, res) => {
    const { id } = req.params;

    if (!isValidId(id)) {
        return res.status(400).json({ message: 'Invalid material ID' });
    }

    try {
        const [rows] = await db.query(
            'SELECT course_id, file_path, original_name FROM material WHERE id = ?',
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({ message: 'Material not found' });
        }

        if (!(await checkCourseAccess(req, res, rows[0].course_id))) return;

        // basename makes sure we only ever read from the uploads folder
        const filePath = path.join(UPLOAD_DIR, path.basename(rows[0].file_path));

        res.download(filePath, rows[0].original_name, (error) => {
            if (error && !res.headersSent) {
                res.status(404).json({ message: 'File not found' });
            }
        });
    } catch (error) {
        return res.status(500).json({ message: 'Database error' });
    }
};

// Delete a material and its file (any doctor of that course)
const deleteMaterial = async (req, res) => {
    const { id } = req.params;

    if (!isValidId(id)) {
        return res.status(400).json({ message: 'Invalid material ID' });
    }

    try {
        const [rows] = await db.query('SELECT course_id, file_path FROM material WHERE id = ?', [id]);

        if (rows.length === 0) {
            return res.status(404).json({ message: 'Material not found' });
        }

        if (!(await isCourseDoctor(req.user.id, rows[0].course_id))) {
            return res.status(403).json({ message: 'You do not teach this course' });
        }

        await db.query('DELETE FROM material WHERE id = ?', [id]);
        await removeFile(path.basename(rows[0].file_path));

        return res.status(204).send();
    } catch (error) {
        return res.status(500).json({ message: 'Database error' });
    }
};

module.exports = {
    addMaterial,
    retrieveMaterials,
    downloadMaterial,
    deleteMaterial
};
