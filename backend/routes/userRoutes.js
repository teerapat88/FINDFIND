const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const auth = require('../middleware/authMiddleware');


const multer = require('multer');
const path = require('path');

// Configure Multer for file upload
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/')
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + path.extname(file.originalname)) // Appending extension
    }
});
const upload = multer({ storage: storage });

// Profile Update Route (Self)
// Uses multermiddleware for file upload named 'profileImage'
router.put('/update', auth, upload.single('profileImage'), userController.updateProfile);

// Admin routes only
router.get('/pending-partners', auth, userController.getPendingPartners);
router.get('/', auth, userController.getAllUsers);
router.get('/:id', auth, userController.getUserById);
router.put('/:id', auth, userController.updateUser);
router.delete('/:id', auth, userController.deleteUser);


module.exports = router;







