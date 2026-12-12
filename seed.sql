-- -- add one user
-- -- the password is stored as a bcrypt hash never as plain text
-- INSERT INTO `user` (name, email, password_hash) VALUES
--     ('Salma Hesham', 'salma.hesham@noodle.test', '$2a$10$RmAdBIBZUtBEovOWPUo9OOXQz9EUVpI8DcgrXTQkjG2oAgymsASzC');

-- -- give the user a role
-- -- find the user id by email and the role id by name then save the pair
-- INSERT INTO user_role (user_id, role_id)
-- SELECT u.id, r.id
-- FROM (SELECT 'salma.hesham@noodle.test' AS email, 'student' AS role_name) AS m
-- JOIN `user` u ON u.email     = m.email
-- JOIN role   r ON r.role_name = m.role_name;

-- -- add the student profile
-- -- one profile per user linked by the user id
-- INSERT INTO student (user_id, level, school)
-- SELECT u.id, m.level, m.school
-- FROM (SELECT 'salma.hesham@noodle.test' AS email, '1' AS level, 'Computing' AS school) AS m
-- JOIN `user` u ON u.email = m.email;

-- -- add a course
-- -- the code must be unique and inactive courses are hidden from students
-- INSERT INTO course (code, level, title, description, is_active) VALUES
--     ('CS101', '1', 'Introduction to Programming', 'Variables, loops and functions.', TRUE);

-- -- assign a doctor to a course
-- -- find the course by code and the doctor by email then save the pair
-- INSERT INTO course_doctor (course_id, user_id)
-- SELECT c.id, u.id
-- FROM (SELECT 'CS101' AS code, 'nour.awny@noodle.test' AS email) AS m
-- JOIN course c ON c.code  = m.code
-- JOIN `user` u ON u.email = m.email;

-- -- add an enrolment
-- -- pending has no decision date and approved or rejected gets the current time
-- INSERT INTO enrollment (student_user_id, course_id, status, decided_at)
-- SELECT u.id, c.id, m.status, IF(m.status = 'pending', NULL, NOW())
-- FROM (SELECT 'salma.hesham@noodle.test' AS email, 'CS101' AS code, 'approved' AS status) AS m
-- JOIN `user` u ON u.email = m.email
-- JOIN course c ON c.code  = m.code;

-- -- check every user with their role
-- -- left join keeps users who have no student profile
-- SELECT u.id, u.name, u.email,
--        GROUP_CONCAT(r.role_name ORDER BY r.role_name) AS roles,
--        s.level, s.school
-- FROM `user` u
-- LEFT JOIN user_role ur ON ur.user_id = u.id
-- LEFT JOIN role r       ON r.id = ur.role_id
-- LEFT JOIN student s    ON s.user_id = u.id
-- GROUP BY u.id, u.name, u.email, s.level, s.school
-- ORDER BY u.id;

-- -- check every enrolment
-- -- the joins turn ids into names and course codes
-- SELECT e.id, u.name AS student, c.code, c.is_active, e.status, e.decided_at
-- FROM enrollment e
-- JOIN `user` u ON u.id = e.student_user_id
-- JOIN course c ON c.id = e.course_id
-- ORDER BY c.code, u.name;


-- Noodle seed data (password for all accounts is Password123!)

START TRANSACTION;

-- users
INSERT INTO `user` (name, email, password_hash) VALUES
    ('Ali Mostafa',            'ali.mostafa@noodle.test',       '$2a$10$RmAdBIBZUtBEovOWPUo9OOXQz9EUVpI8DcgrXTQkjG2oAgymsASzC'),
    ('Dr. Haitham Ghalwash',   'haitham.ghalwash@noodle.test',  '$2a$10$RmAdBIBZUtBEovOWPUo9OOXQz9EUVpI8DcgrXTQkjG2oAgymsASzC'),
    ('Dr. Nour Awny',          'nour.awny@noodle.test',         '$2a$10$RmAdBIBZUtBEovOWPUo9OOXQz9EUVpI8DcgrXTQkjG2oAgymsASzC'),
    ('Dr. Amir Tarek',         'amir.tarek@noodle.test',        '$2a$10$RmAdBIBZUtBEovOWPUo9OOXQz9EUVpI8DcgrXTQkjG2oAgymsASzC'),
    ('Dr. Omar Bastawisy',     'omar.bastawisy@noodle.test',    '$2a$10$RmAdBIBZUtBEovOWPUo9OOXQz9EUVpI8DcgrXTQkjG2oAgymsASzC'),
    ('Salma Hesham',           'salma.hesham@noodle.test',      '$2a$10$RmAdBIBZUtBEovOWPUo9OOXQz9EUVpI8DcgrXTQkjG2oAgymsASzC'),
    ('Farida Adel',            'farida.adel@noodle.test',       '$2a$10$RmAdBIBZUtBEovOWPUo9OOXQz9EUVpI8DcgrXTQkjG2oAgymsASzC'),
    ('Hassan Ibrahim',         'hassan.ibrahim@noodle.test',    '$2a$10$RmAdBIBZUtBEovOWPUo9OOXQz9EUVpI8DcgrXTQkjG2oAgymsASzC'),
    ('Malak Sherif',           'malak.sherif@noodle.test',      '$2a$10$RmAdBIBZUtBEovOWPUo9OOXQz9EUVpI8DcgrXTQkjG2oAgymsASzC'),
    ('Ziad Hamdy',             'ziad.hamdy@noodle.test',        '$2a$10$RmAdBIBZUtBEovOWPUo9OOXQz9EUVpI8DcgrXTQkjG2oAgymsASzC'),
    ('Dr. Mariam Abdelaati',   'mariam.abdelaati@noodle.test',  '$2a$10$RmAdBIBZUtBEovOWPUo9OOXQz9EUVpI8DcgrXTQkjG2oAgymsASzC'),
    ('Dr. Kareem El-Debeisy',  'kareem.eldebeisy@noodle.test',  '$2a$10$RmAdBIBZUtBEovOWPUo9OOXQz9EUVpI8DcgrXTQkjG2oAgymsASzC');

-- one role per user
INSERT INTO user_role (user_id, role_id)
SELECT u.id, r.id
FROM (
              SELECT 'ali.mostafa@noodle.test'      AS email, 'admin'   AS role_name
    UNION ALL SELECT 'haitham.ghalwash@noodle.test',          'doctor'
    UNION ALL SELECT 'nour.awny@noodle.test',                 'doctor'
    UNION ALL SELECT 'amir.tarek@noodle.test',                'doctor'
    UNION ALL SELECT 'mariam.abdelaati@noodle.test',          'doctor'
    UNION ALL SELECT 'omar.bastawisy@noodle.test',            'doctor'
    UNION ALL SELECT 'kareem.eldebeisy@noodle.test',          'doctor'
    UNION ALL SELECT 'salma.hesham@noodle.test',              'student'
    UNION ALL SELECT 'farida.adel@noodle.test',               'student'
    UNION ALL SELECT 'hassan.ibrahim@noodle.test',            'student'
    UNION ALL SELECT 'malak.sherif@noodle.test',              'student'
    UNION ALL SELECT 'ziad.hamdy@noodle.test',                'student'
) AS m
JOIN `user` u ON u.email     = m.email
JOIN role   r ON r.role_name = m.role_name;

-- student profiles
INSERT INTO student (user_id, level, school)
SELECT u.id, m.level, m.school
FROM (
              SELECT 'salma.hesham@noodle.test'   AS email, '1' AS level, 'Computing'   AS school
    UNION ALL SELECT 'farida.adel@noodle.test',             '2',          'Computing'
    UNION ALL SELECT 'hassan.ibrahim@noodle.test',          '3',          'Business'
    UNION ALL SELECT 'malak.sherif@noodle.test',            '4',          'Computing'
    UNION ALL SELECT 'ziad.hamdy@noodle.test',              '5',          'Engineering'
) AS m
JOIN `user` u ON u.email = m.email;

-- courses
INSERT INTO course (code, level, title, description, is_active) VALUES
    ('CS101',  '1', 'Introduction to Programming',         'Variables, loops and functions.',                                                     TRUE),
    ('WEB201', '2', 'Front-End Web Development',           'HTML, CSS and JavaScript in the browser.',                                            TRUE),
    ('CS301',  '3', 'Advanced Programming',                'Object-oriented design, recursion and testing.',                                      TRUE),
    ('CS401',  '4', 'Legacy Systems',                      'No longer taught.',                                                                   FALSE),
    ('CYB601', '6', 'Digital Forensics',                   'Evidence acquisition, analysis and reporting.',                                       TRUE),
    ('CYB101', '1', 'Introduction to Cybersecurity',       'Threats, the CIA triad and basic defences.',                                          TRUE),
    ('CS501',  '5', 'Advanced Algorithms and Complexity',  'Graph algorithms, dynamic programming, NP-completeness and approximation.',            TRUE),
    ('CS601',  '6', 'Compiler Construction',               'Lexing, parsing, type checking, intermediate code and optimisation.',                 TRUE),
    ('CS602',  '6', 'Distributed Systems and Concurrency', 'Threads, locks, consensus (Raft), replication and fault tolerance.',                   TRUE),
    ('DEV401', '4', 'DevOps, Kubernetes and Deployment',   'Docker, CI/CD pipelines, Kubernetes pods, services and rolling deployments.',         TRUE),
    ('CS402',  '4', 'Advanced Systems Programming',        'Memory management, concurrency in Go, performance profiling and building CLI tools.', TRUE);

-- doctor course assignments
INSERT INTO course_doctor (course_id, user_id)
SELECT c.id, u.id
FROM (
              SELECT 'CS101'  AS code, 'nour.awny@noodle.test' AS email
    UNION ALL SELECT 'WEB201',         'nour.awny@noodle.test'
    UNION ALL SELECT 'CS401',          'nour.awny@noodle.test'
    UNION ALL SELECT 'WEB201',         'amir.tarek@noodle.test'
    UNION ALL SELECT 'CS301',          'amir.tarek@noodle.test'
    UNION ALL SELECT 'CS501',          'amir.tarek@noodle.test'
    UNION ALL SELECT 'CS601',          'amir.tarek@noodle.test'
    UNION ALL SELECT 'CS602',          'amir.tarek@noodle.test'
    UNION ALL SELECT 'DEV401',         'omar.bastawisy@noodle.test'
    UNION ALL SELECT 'CS402',          'omar.bastawisy@noodle.test'
    UNION ALL SELECT 'CYB601',         'haitham.ghalwash@noodle.test'
    UNION ALL SELECT 'CYB101',         'mariam.abdelaati@noodle.test'
) AS m
JOIN course c ON c.code  = m.code
JOIN `user` u ON u.email = m.email;

-- enrolments
INSERT INTO enrollment (student_user_id, course_id, status, decided_at)
SELECT u.id, c.id, m.status, IF(m.status = 'pending', NULL, NOW())
FROM (
              SELECT 'salma.hesham@noodle.test'   AS email, 'CS101'  AS code, 'approved' AS status
    UNION ALL SELECT 'salma.hesham@noodle.test',            'WEB201',         'pending'
    UNION ALL SELECT 'farida.adel@noodle.test',             'WEB201',         'approved'
    UNION ALL SELECT 'farida.adel@noodle.test',             'CS101',          'rejected'
    UNION ALL SELECT 'hassan.ibrahim@noodle.test',          'CS301',          'pending'
    UNION ALL SELECT 'hassan.ibrahim@noodle.test',          'CS101',          'pending'
    UNION ALL SELECT 'malak.sherif@noodle.test',            'CS401',          'approved'
    UNION ALL SELECT 'ziad.hamdy@noodle.test',              'CYB601',         'pending'
) AS m
JOIN `user` u ON u.email = m.email
JOIN course c ON c.code  = m.code;

COMMIT;

-- check users and roles
SELECT u.id, u.name, u.email,
       GROUP_CONCAT(r.role_name ORDER BY r.role_name) AS roles,
       s.level, s.school
FROM `user` u
LEFT JOIN user_role ur ON ur.user_id = u.id
LEFT JOIN role r       ON r.id = ur.role_id
LEFT JOIN student s    ON s.user_id = u.id
GROUP BY u.id, u.name, u.email, s.level, s.school
ORDER BY u.id;

-- check enrolments
SELECT e.id, u.name AS student, c.code, c.is_active, e.status, e.decided_at
FROM enrollment e
JOIN `user` u ON u.id = e.student_user_id
JOIN course c ON c.id = e.course_id
ORDER BY c.code, u.name;
