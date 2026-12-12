DROP TABLE IF EXISTS material_file;
DROP TABLE IF EXISTS material;
DROP TABLE IF EXISTS enrollment;
DROP TABLE IF EXISTS course_announcement;
DROP TABLE IF EXISTS course_doctor;
DROP TABLE IF EXISTS course;
DROP TABLE IF EXISTS student;
DROP TABLE IF EXISTS user_role;
DROP TABLE IF EXISTS role;
DROP TABLE IF EXISTS user;

CREATE TABLE user (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    name          VARCHAR(100) NOT NULL,
    email         VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE role (
    id        INT AUTO_INCREMENT PRIMARY KEY,
    role_name VARCHAR(20) NOT NULL UNIQUE
);

CREATE TABLE user_role (
    id      INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    role_id INT NOT NULL,
    UNIQUE (user_id, role_id),
    FOREIGN KEY (user_id) REFERENCES user (id) ON DELETE CASCADE,
    FOREIGN KEY (role_id) REFERENCES role (id) ON DELETE CASCADE
);

CREATE TABLE student (
    user_id INT PRIMARY KEY,
    level   ENUM('1', '2', '3','4','5','6') NOT NULL DEFAULT '1',
    school  VARCHAR(50),
    FOREIGN KEY (user_id) REFERENCES user (id) ON DELETE CASCADE
);

CREATE TABLE course (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    code        VARCHAR(20)  NOT NULL UNIQUE,
    level   ENUM('1', '2', '3','4','5','6') NOT NULL DEFAULT '1',
    title       VARCHAR(150) NOT NULL,
    description TEXT,
    is_active   BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE course_announcement (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    course_id  INT          NOT NULL,
    author_id  INT          NULL,
    title      VARCHAR(150) NOT NULL,
    body       TEXT,
    created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (course_id) REFERENCES course (id) ON DELETE CASCADE,
    FOREIGN KEY (author_id) REFERENCES user (id) ON DELETE SET NULL
);
CREATE TABLE course_doctor (
    id        INT AUTO_INCREMENT PRIMARY KEY,
    course_id INT NOT NULL,
    user_id   INT NOT NULL,
    UNIQUE (course_id, user_id),
    FOREIGN KEY (course_id) REFERENCES course (id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES user (id) ON DELETE CASCADE
);

CREATE TABLE enrollment (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    student_user_id INT NOT NULL,
    course_id       INT NOT NULL,
    status          ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
    requested_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    decided_at      TIMESTAMP NULL,
    UNIQUE (student_user_id, course_id),
    FOREIGN KEY (student_user_id) REFERENCES user (id) ON DELETE CASCADE,
    FOREIGN KEY (course_id) REFERENCES course (id) ON DELETE CASCADE
);

CREATE TABLE material (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    course_id     INT          NOT NULL,
    uploaded_by   INT          NULL,
    title         VARCHAR(150) NOT NULL,
    file_path     VARCHAR(500) NOT NULL,
    original_name VARCHAR(255) NOT NULL,
    uploaded_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (course_id) REFERENCES course (id) ON DELETE CASCADE,
    FOREIGN KEY (uploaded_by) REFERENCES user (id) ON DELETE SET NULL
);

CREATE TABLE material_file (
    material_id INT PRIMARY KEY,
    data        MEDIUMBLOB NOT NULL,
    FOREIGN KEY (material_id) REFERENCES material (id) ON DELETE CASCADE
);

INSERT INTO role (role_name) VALUES ('admin'), ('doctor'), ('student');


https://www.youtube.com/watch?v=-MTSQjw5DrM
https://www.youtube.com/watch?v=XvFmUE-36Kc