const { db } = require('../db');
const bcrypt = require('bcrypt');
const {
    sanitizeInput,
    validateEmail,
    validatePassword
} = require('../utils/validators');
const { getUserRoles } = require('./authController');

const ROLES = ['admin', 'doctor', 'student'];

// Never select password_hash here
const userFields = 'u.id, u.name, u.email, u.created_at';

// Retrieve all users (optional ?role=student|doctor|admin)
const retrieveAllUsers = async (req, res) => {
    const { role } = req.query;

    if (role && !ROLES.includes(role)) {
        return res.status(400).json({
            message: `role must be one of: ${ROLES.join(', ')}`
        });
    }

    try {
        let query = `
            SELECT ${userFields}, GROUP_CONCAT(r.role_name) AS roles
            FROM \`user\` AS u
            LEFT JOIN user_role AS ur ON ur.user_id = u.id
            LEFT JOIN role AS r ON r.id = ur.role_id
        `;
        const params = [];

        if (role) {
            query += `
            WHERE u.id IN (
                SELECT ur2.user_id FROM user_role AS ur2
                INNER JOIN role AS r2 ON r2.id = ur2.role_id
                WHERE r2.role_name = ?
            )`;
            params.push(role);
        }

        query += ' GROUP BY u.id ORDER BY u.id';

        const [users] = await db.query(query, params);

        const data = users.map((user) => ({
            ...user,
            roles: user.roles ? user.roles.split(',') : []
        }));

        return res.status(200).json({
            status: "success",
            results: data.length,
            data
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error",
        });
    }
};

// Create a user with any role (admin)
const createUser = async (req, res) => {
    const { name, email, password, role, level, school } = req.body || {};

    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanEmail = sanitizeInput(email);

    if (!cleanName || !cleanEmail || !password || !role) {
        return res.status(400).json({
            message: "Please provide all required fields"
        });
    }

    if (!ROLES.includes(role)) {
        return res.status(400).json({
            message: `role must be one of: ${ROLES.join(', ')}`
        });
    }

    const emailError = validateEmail(cleanEmail);
    if (emailError) {
        return res.status(400).json({
            message: emailError
        });
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
        return res.status(400).json({
            message: passwordError
        });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const [result] = await connection.query(
            'INSERT INTO `user` (name, email, password_hash) VALUES (?, ?, ?)',
            [cleanName, cleanEmail, hashedPassword]
        );
        const userId = result.insertId;

        await connection.query(
            `INSERT INTO user_role (user_id, role_id)
             SELECT ?, id FROM role WHERE role_name = ?`,
            [userId, role]
        );

        // Students also get a student profile row
        if (role === 'student') {
            await connection.query(
                'INSERT INTO student (user_id, level, school) VALUES (?, ?, ?)',
                [userId, level ? String(level) : '1', school || null]
            );
        }

        await connection.commit();

        return res.status(201).json({
            message: "User created successfully",
            data: {
                id: userId,
                name: cleanName,
                email: cleanEmail,
                roles: [role]
            }
        });
    } catch (error) {
        await connection.rollback();

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: 'Email already exists'
            });
        }

        return res.status(500).json({
            message: "Database error"
        });
    } finally {
        connection.release();
    }
};

// Retrieve a specific user by ID
const retrieveUserById = async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid user ID"
        });
    }

    const query = `
        SELECT ${userFields}, s.level, s.school
        FROM \`user\` AS u
        LEFT JOIN student AS s ON s.user_id = u.id
        WHERE u.id = ?
    `;

    try {
        const [users] = await db.query(query, [id]);

        if (users.length === 0) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        const roles = await getUserRoles(id);

        return res.status(200).json({
            status: "success",
            data: { ...users[0], roles }
        });

    } catch (error) {
        return res.status(500).json({
            message: "Database error",
        });
    }
};

// Update a specific user by ID partial update
const updateUserById = async (req, res) => {
    const id = Number(req.params.id);
    const { name, email, password } = req.body || {};

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid user ID"
        });
    }

    if (!name && !email && !password) {
        return res.status(400).json({
            message: "Please provide at least one field to update."
        });
    }

    const fields = [];
    const params = [];

    if (name) {
        fields.push('name = ?');
        params.push(String(name).trim());
    }

    if (email) {
        const cleanEmail = sanitizeInput(email);
        const emailError = validateEmail(cleanEmail);
        if (emailError) {
            return res.status(400).json({
                message: emailError
            });
        }
        fields.push('email = ?');
        params.push(cleanEmail);
    }

    if (password) {
        const passwordError = validatePassword(password);
        if (passwordError) {
            return res.status(400).json({
                message: passwordError
            });
        }
        fields.push('password_hash = ?');
        params.push(await bcrypt.hash(password, 12));
    }

    params.push(id);

    try {
        const query = `UPDATE \`user\` SET ${fields.join(', ')} WHERE id = ?`;
        const [result] = await db.query(query, params);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        const [updatedUser] = await db.query(
            `SELECT ${userFields} FROM \`user\` AS u WHERE u.id = ?`,
            [id]
        );

        return res.status(200).json({
            message: "User updated successfully",
            data: updatedUser[0]
        });

    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: 'Email already exists'
            });
        }

        return res.status(500).json({
            message: "Database error",
        });
    }
};

// Delete a specific user by ID
const deleteUserById = async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid user ID"
        });
    }

    try {
        const [result] = await db.query('DELETE FROM `user` WHERE id = ?', [id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        return res.status(200).json({
            message: "User deleted successfully"
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error",
        });
    }
};

module.exports = {
    retrieveAllUsers,
    createUser,
    retrieveUserById,
    updateUserById,
    deleteUserById
};