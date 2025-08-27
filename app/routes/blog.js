const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { jwtAuth, jwtAdmin,ensureAuthenticated } = require('../middleware/auth');
const blogController = require('../controller/blogcontroller');


router.get('/',blogController.listBlogs);
router.get('/:id', blogController.viewBlog);


router.post('/', jwtAuth, upload.single('image'), blogController.createBlog);
router.put('/:id', jwtAuth, upload.single('image'), blogController.updateBlog);
router.delete('/:id', jwtAuth, blogController.deleteBlog); 

module.exports = router;
