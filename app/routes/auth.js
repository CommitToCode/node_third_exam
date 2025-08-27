const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const authController = require('../controller/authcontroller');
const { jwtAuth } = require('../middleware/auth');

router.post('/register', upload.single('profileImage'), authController.register);
router.post('/login', authController.login);
router.get('/logout', jwtAuth, authController.logout);


module.exports = router;
