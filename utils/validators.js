const sanitizeInput = (value) => {
    if (typeof value !== 'string') return '';
    return value.trim().toLowerCase();
};

const isValidEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return typeof email === 'string' && emailRegex.test(email);
};

const isStrongPassword = (password) => {
    if (typeof password !== 'string') return false;

    const passRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;
    return passRegex.test(password);
};

const validateRequired = (fields, requiredKeys) => {
    for (const key of requiredKeys) {
        if (typeof fields[key] !== 'string' ||
            !fields[key].trim()) {
            return `${key} is required`;
        }
    }
    return null;
};

const validateEmail = (email) => {
    if (!email) return 'Email is required';
    if (!isValidEmail(email)) return 'Invalid email format';
    return null;
};

const validatePassword = (password) => {
    if (!password) return 'Password is required';
    if (!isStrongPassword(password)) {
        return 'Password must have 8+ chars, upper, lower, number, and special char';
    }
    return null;
};

// Level can be the number or the string 1 to 6
const validateLevel = (level) => {
    if (level === undefined || level === null || level === '') return 'level is required';
    if (!(level >= 1 && level <= 6)) return 'level must be between 1 and 6';
    return null;
};

// 2 to 20 letters, digits or hyphens (checked after converting to upper case)
const validateCourseCode = (code) => {
    if (typeof code !== 'string') return 'code must be a string';
    if (code.length < 2 || code.length > 20) return 'code must be 2-20 characters';

    // Every character must be a letter, a digit or a hyphen
    const allowed = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-';
    for (const char of code.toUpperCase()) {
        if (!allowed.includes(char)) return 'code can only have letters, digits or hyphens';
    }
    return null;
};

module.exports = {
    sanitizeInput,
    isValidEmail,
    isStrongPassword,
    validateRequired,
    validateEmail,
    validatePassword,
    validateLevel,
    validateCourseCode
};