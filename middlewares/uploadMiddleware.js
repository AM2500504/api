const path = require('path');
const express = require('express');

// Files are kept outside any public folder and are only sent by the download route,
// so nobody can get a file without passing the enrolment check
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');

const ALLOWED_EXTENSIONS = ['.pdf', '.docx', '.pptx', '.xlsx', '.zip', '.png', '.jpg', '.jpeg', '.txt'];

const MAX_SIZE_MB = 10;

// The file is sent as the whole request body (not form-data).
// express.raw reads it into req.body as a Buffer, whatever the Content-Type is
const readBody = express.raw({ type: () => true, limit: `${MAX_SIZE_MB}mb` });

// Read the uploaded file into req.body. Errors are returned as 400
const uploadMaterialFile = (req, res, next) => {
    readBody(req, res, (error) => {
        if (!error) return next();

        if (error.type === 'entity.too.large') {
            return res.status(400).json({ message: `File must be ${MAX_SIZE_MB} MB or less` });
        }

        return res.status(400).json({ message: 'Could not read the uploaded file' });
    });
};

module.exports = {
    UPLOAD_DIR,
    ALLOWED_EXTENSIONS,
    uploadMaterialFile
};
