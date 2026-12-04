const { app } = require('./index.js');
const {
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
  insertRoles } = require('./db.js');
const dotenv = require('dotenv');
dotenv.config();

async function startServer() {
  try {
    // order matters because of the foreign keys
    await db.query(createUserTable);
    console.log('User table created or already exists.');

    await db.query(createRoleTable);
    console.log('Role table created or already exists.');

    await db.query(createUserRoleTable);
    console.log('User_role table created or already exists.');

    await db.query(createStudentTable);
    console.log('Student table created or already exists.');

    await db.query(createCourseTable);
    console.log('Course table created or already exists.');

    await db.query(createCourseAnnouncementTable);
    console.log('Course_announcments table created or already exists.');

    await db.query(createCourseDoctorTable);
    console.log('Course_doctor table created or already exists.');

    await db.query(createEnrollmentTable);
    console.log('Enrollment table created or already exists.');

    await db.query(createMaterialTable);
    console.log('Material table created or already exists.');

    await db.query(insertRoles);
    console.log('Roles inserted or already exist.');

    app.listen(process.env.PORT, process.env.HOSTNAME, () => {
      console.log(`Server is running at http://${process.env.HOSTNAME}:${process.env.PORT}`);
    });
  } catch (error) {
    console.error('Error initializing the database:', error);
    process.exitCode = 1;
    await db.end();
  }
}

startServer();