const mysql = require("mysql2/promise");
const dotenv = require("dotenv");
dotenv.config();

// configs
// Hosted databases need tls local mysql doesn't
const getSslOptions = () => {
    if (process.env.DB_CA_CERT) {
        return { ca: process.env.DB_CA_CERT.replace(/\\n/g, '\n') };
    }
    if (process.env.DB_SSL === 'true') {
        return { rejectUnauthorized: false };
    }
    return undefined;
};

const db = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: getSslOptions(),
    waitForConnections: true,
    connectionLimit: 5
}); 

// Create User Table
const createUserTable = `CREATE TABLE IF NOT EXISTS \`user\` (
        id            INT AUTO_INCREMENT PRIMARY KEY,
        name          VARCHAR(100) NOT NULL,
        email         VARCHAR(255) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
)`;

const createRoleTable = `CREATE TABLE IF NOT EXISTS role (
        id        INT AUTO_INCREMENT PRIMARY KEY,
        role_name VARCHAR(20) NOT NULL UNIQUE
)`;

const createUserRoleTable = `CREATE TABLE IF NOT EXISTS user_role (
        id      INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        role_id INT NOT NULL,
        UNIQUE (user_id, role_id),
        FOREIGN KEY (user_id) REFERENCES \`user\` (id) ON DELETE CASCADE,
        FOREIGN KEY (role_id) REFERENCES role (id) ON DELETE CASCADE
)`;

const createStudentTable = `CREATE TABLE IF NOT EXISTS student (
        user_id INT PRIMARY KEY,
        level   ENUM('1', '2', '3', '4', '5', '6') NOT NULL DEFAULT '1',
        school  VARCHAR(50),
        FOREIGN KEY (user_id) REFERENCES \`user\` (id) ON DELETE CASCADE
)`;

const createCourseTable = `CREATE TABLE IF NOT EXISTS course (
        id          INT AUTO_INCREMENT PRIMARY KEY,
        code        VARCHAR(20)  NOT NULL UNIQUE,
        level       ENUM('1', '2', '3', '4', '5', '6') NOT NULL DEFAULT '1',
        title       VARCHAR(150) NOT NULL,
        description TEXT,
        is_active   BOOLEAN      NOT NULL DEFAULT TRUE,
        created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
)`;

// author_id is kept as NULL if the doctor's account is deleted, so the post stays
const createCourseAnnouncementTable = `CREATE TABLE IF NOT EXISTS course_announcement (
        id         INT AUTO_INCREMENT PRIMARY KEY,
        course_id  INT          NOT NULL,
        author_id  INT          NULL,
        title      VARCHAR(150) NOT NULL,
        body       TEXT,
        created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (course_id) REFERENCES course (id) ON DELETE CASCADE,
        FOREIGN KEY (author_id) REFERENCES \`user\` (id) ON DELETE SET NULL
)`;

const createCourseDoctorTable = `CREATE TABLE IF NOT EXISTS course_doctor (
        id        INT AUTO_INCREMENT PRIMARY KEY,
        course_id INT NOT NULL,
        user_id   INT NOT NULL,
        UNIQUE (course_id, user_id),
        FOREIGN KEY (course_id) REFERENCES course (id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES \`user\` (id) ON DELETE CASCADE
)`;

const createEnrollmentTable = `CREATE TABLE IF NOT EXISTS enrollment (
        id              INT AUTO_INCREMENT PRIMARY KEY,
        student_user_id INT NOT NULL,
        course_id       INT NOT NULL,
        status          ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
        requested_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        decided_at      TIMESTAMP NULL,
        UNIQUE (student_user_id, course_id),
        FOREIGN KEY (student_user_id) REFERENCES \`user\` (id) ON DELETE CASCADE,
        FOREIGN KEY (course_id) REFERENCES course (id) ON DELETE CASCADE
)`;

// file_path is a random name for the file, the bytes are in material_file
// original_name is the name the doctor uploaded, used when downloading
const createMaterialTable = `CREATE TABLE IF NOT EXISTS material (
        id            INT AUTO_INCREMENT PRIMARY KEY,
        course_id     INT          NOT NULL,
        uploaded_by   INT          NULL,
        title         VARCHAR(150) NOT NULL,
        file_path     VARCHAR(500) NOT NULL,
        original_name VARCHAR(255) NOT NULL,
        uploaded_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (course_id) REFERENCES course (id) ON DELETE CASCADE,
        FOREIGN KEY (uploaded_by) REFERENCES \`user\` (id) ON DELETE SET NULL
)`;

// The file itself is kept in the database so every instance can reach it
// MEDIUMBLOB holds up to 16 MB and uploads are limited to 10 MB
const createMaterialFileTable = `CREATE TABLE IF NOT EXISTS material_file (
        material_id INT PRIMARY KEY,
        data        MEDIUMBLOB NOT NULL,
        FOREIGN KEY (material_id) REFERENCES material (id) ON DELETE CASCADE
)`;

// Default roles (IGNORE so it doesn't fail when they already exist)
const insertRoles = `INSERT IGNORE INTO role (role_name)
        VALUES ('admin'), ('doctor'), ('student')`;

module.exports = {
    db,
    createUserTable,
    createRoleTable,
    createUserRoleTable,
    createStudentTable,
    createCourseTable,
    createCourseAnnouncementTable,
    createCourseDoctorTable,
    createEnrollmentTable,
    createMaterialTable,
    createMaterialFileTable,
    insertRoles
}