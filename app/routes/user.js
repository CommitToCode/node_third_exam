const express = require('express');
const router = express.Router();
const { jwtAuth, jwtAdmin } = require('../middleware/auth');
const userController = require('../controller/usercontroller');

router.get('/', jwtAuth, jwtAdmin, userController.listUsers);
router.delete('/:id', jwtAuth, jwtAdmin, userController.deleteUser);

module.exports = router;
