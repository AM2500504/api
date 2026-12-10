const bcrypt = require('bcrypt');
const { db } = require('../db');
const dotenv = require('dotenv');
const {
    sanitizeInput,
    validateRequired,
    validateEmail,
    validatePassword
} = require('../utils/validators');
const signToken = require('../utils/signToken')
const { getFingerprint, isTokenBindingEnabled } = require('../utils/fingerprint');

dotenv.config();

// Get the role names of a user
const getUserRoles = async (userId) => {
    const query = `
        SELECT r.role_name
        FROM user_role AS ur
        INNER JOIN role AS r ON ur.role_id = r.id
        WHERE ur.user_id = ?
    `;
    const [rows] = await db.query(query, [userId]);
    return rows.map((row) => row.role_name);
};

const registerUser = async (req, res) => {
    const { name, email, password, level, school } = req.body || {};

    // 1. Clean input
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanEmail = sanitizeInput(email);

    // Do NOT trim or lowercase passwords
    const cleanPassword = password;

    // 2. Check required fields
    const requiredError = validateRequired(
        {
            name: cleanName,
            email: cleanEmail,
            password: cleanPassword
        },
        ['name', 'email', 'password']
    );

    if (requiredError) {
        return res.status(400).json({
            message: requiredError
        });
    }

    // 3. Validate email
    const emailError = validateEmail(cleanEmail);

    if (emailError) {
        return res.status(400).json({
            message: emailError
        });
    }

    // 4. Validate password
    const passwordError = validatePassword(cleanPassword);

    if (passwordError) {
        return res.status(400).json({
            message: passwordError
        });
    }

    // fp is a hash of who is asking (browser + ip + website), it gets saved inside the token
    const fp = getFingerprint(req);
    if (isTokenBindingEnabled() && !fp) {
        return res.status(403).json({ message: 'Login not allowed from this origin' });
    }

    // 5. Hash password using bcrypt
    const hashedPassword = await bcrypt.hash(cleanPassword, 12);

    // 6. Insert user + student role + student row together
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
             SELECT ?, id FROM role WHERE role_name = 'student'`,
            [userId]
        );

        await connection.query(
            'INSERT INTO student (user_id, level, school) VALUES (?, ?, ?)',
            [userId, level ? String(level) : '1', school || null]
        );

        await connection.commit();

        // create token
        const roles = ['student'];
        const token = signToken(userId, roles, fp);

        // set token in cookie
        res.cookie('jwt', token, {
            httpOnly: true,
            secure: false, // Set to true in production
            sameSite: 'lax', // Adjust based on your needs
            maxAge: 60 * 60 * 1000 // 1 hour
        });

        return res.status(201).json({
            message: 'User registered successfully',
            user: {
                id: userId,
                name: cleanName,
                email: cleanEmail,
                roles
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
            message: 'Registration error'
        });
    } finally {
        connection.release();
    }
};

const loginUser = async (req, res) => {
    const { email, password } = req.body || {};

    const cleanEmail = sanitizeInput(email);

    if (!cleanEmail || !password) {
        return res.status(400).json({
            message: 'Please provide both email and password.'
        });
    }

    // fp is a hash of who is asking (browser + ip + website), it gets saved inside the token
    const fp = getFingerprint(req);
    if (isTokenBindingEnabled() && !fp) {
        return res.status(403).json({ message: 'Login not allowed from this origin' });
    }

    // Parameterized query prevents SQL injection
    const query = `
        SELECT id, name, email, password_hash FROM \`user\` WHERE email = ?
    `;

    try {
        const [users] = await db.query(query, [
            cleanEmail
        ]);

        if (users.length === 0) {
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        const user = users[0];

        // Compare entered password with stored hash
        const isMatch = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!isMatch) {
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        const roles = await getUserRoles(user.id);

        // create token
        const token = signToken(user.id, roles, fp);

        // Set token in cookie
        res.cookie('jwt', token, {
            httpOnly: true,
            secure: false, // Set to true in production
            sameSite: 'lax',
            maxAge: 60 * 60 * 1000 // 1 hour
        });

        return res.status(200).json({
            message: 'User logged in successfully',
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                roles
            }
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Login error'
        });
    }
};

// Get the logged in user
const getMe = async (req, res) => {
    try {
        const query = `
            SELECT u.id, u.name, u.email, u.created_at, s.level, s.school
            FROM \`user\` AS u
            LEFT JOIN student AS s ON s.user_id = u.id
            WHERE u.id = ?
        `;
        const [users] = await db.query(query, [req.user.id]);

        if (users.length === 0) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        const roles = await getUserRoles(req.user.id);

        return res.status(200).json({
            data: { ...users[0], roles }
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Database error'
        });
    }
};

const logoutUser = (req, res) => {
    res.clearCookie('jwt', {
        httpOnly: true,
        secure: false, // Set to true in production
        sameSite: 'lax'
    });

    return res.status(200).json({
        message: 'User logged out successfully'
    });
}

module.exports = {
    registerUser,
    loginUser,
    getMe,
    logoutUser,
    getUserRoles
};