const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { ensureAuthenticated, ensureAdmin, jwtAuth } = require('../middleware/auth');

const authController = require('../controller/authcontroller');
const userController = require('../controller/usercontroller');
const blogController = require('../controller/blogcontroller');

router.get('/register', (req, res) => res.render('register',{ currentUser: req.user || null, messages: [] }));
router.post('/register', upload.single('profileImage'), authController.register);

router.get('/login', (req, res) => res.render('login',{ currentUser: req.user || null, messages: [] }));
router.post('/login', authController.login);

router.get('/logout', authController.logout);


router.get('/dashboard', ensureAuthenticated, async (req, res) => {

  res.render('dashboard', { user: req.session.user ,messages: []});
});


router.get('/users', ensureAuthenticated, ensureAdmin, userController.listUsers);
router.delete('/users/:id', ensureAuthenticated, ensureAdmin, userController.deleteUser);


router.get('/blogs', blogController.listBlogs);
router.get('/blogs/create', ensureAuthenticated, (req, res) => res.render('blogs/create'));
router.post('/blogs', ensureAuthenticated, upload.single('image'), blogController.createBlog);
router.get('/blogs/edit/:id', ensureAuthenticated, async (req, res) => {
  const Blog = require('../models/blog');
  const blog = await Blog.findById(req.params.id).lean();
  if (!blog) {
    req.flash('error', 'Blog not found');
    return res.redirect('/blogs');
  }
  
  const currentUserId = req.session.user.id;
  if (!(currentUserId === blog.author.toString() || req.session.user.role === 'admin')) {
    req.flash('error', 'Not authorized');
    return res.redirect('/blogs');
  }
  res.render('blogs/edit', { blog });
});
router.put('/blogs/:id', ensureAuthenticated, upload.single('image'), blogController.updateBlog);
router.get('/blogs/:id', blogController.viewBlog);
router.delete('/blogs/:id', ensureAuthenticated, blogController.deleteBlog);

module.exports = router;
