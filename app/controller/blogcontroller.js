const Blog = require('../models/blog');
const fs = require('fs');
const path = require('path');

function isAdmin(user) {
  return user && user.role === 'admin';
}

function respond(req, res, data) {
  if (req.originalUrl.startsWith('/api/')) return res.json(data);
  if (data.error) req.flash('error', data.error); else if (data.message) req.flash('success', data.message);
  return res.redirect(data.redirect || '/blogs');
}


exports.createBlog = async (req, res) => {
  try {
    const { title, content } = req.body;
    if (!title || !content) return respond(req, res, { error: 'Title and content required' });

    const blogData = { title, content, author: (req.user ? req.user._id : (req.session && req.session.user && req.session.user.id)) };

    if (req.file && req.file.filename) blogData.image = '/uploads/' + req.file.filename;

    const blog = new Blog(blogData);
    await blog.save();

    return respond(req, res, { message: 'Blog created', redirect: '/blogs' });
  } catch (err) {
    console.error(err);
    return respond(req, res, { error: err.message || 'Create failed' });
  }
};


exports.listBlogs = async (req, res) => {
  try {
    const blogs = await Blog.find({ isDeleted: false }).populate('author', 'name email profileImage role').sort({ createdAt: -1 }).lean();
    if (req.originalUrl.startsWith('/api/')) return res.json({ blogs });
    return res.render('blogs/index', { blogs ,currentUser: req.session.user});
  } catch (err) {
    console.error(err);
    if (req.originalUrl.startsWith('/api/')) return res.status(500).json({ error: err.message });
    req.flash('error', 'Failed to list blogs'); return res.redirect('/');
  }
};

exports.viewBlog = async (req, res) => {
  try {
    const id = req.params.id;
    const blog = await Blog.findById(id).populate('author', 'name email profileImage role').lean();
    if (!blog || blog.isDeleted) {
      if (req.originalUrl.startsWith('/api/')) return res.status(404).json({ error: 'Blog not found' });
      req.flash('error', 'Blog not found'); return res.redirect('/blogs');
    }
    if (req.originalUrl.startsWith('/api/')) return res.json({ blog });
    return res.render('blogs/view', { blog });
  } catch (err) {
    console.error(err);
    if (req.originalUrl.startsWith('/api/')) return res.status(500).json({ error: err.message });
    req.flash('error', 'Failed to view blog'); return res.redirect('/blogs');
  }
};


exports.updateBlog = async (req, res) => {
  try {
    const id = req.params.id;
    const blog = await Blog.findById(id);
    if (!blog) return respond(req, res, { error: 'Blog not found' });

    
    const currentUserId = (req.user ? req.user._id.toString() : (req.session && req.session.user && req.session.user.id));
    if (!(currentUserId === blog.author.toString() || (req.user && isAdmin(req.user)) || (req.session.user && req.session.user.role === 'admin'))) {
      return respond(req, res, { error: 'Not authorized' });
    }

    blog.title = req.body.title || blog.title;
    blog.content = req.body.content || blog.content;

    
    if (req.file && req.file.filename) {
      if (blog.image) {
        const oldPath = path.join(__dirname, '..', 'public', blog.image);
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      }
      blog.image = '/uploads/' + req.file.filename;
    }

    await blog.save();
    return respond(req, res, { message: 'Blog updated', redirect: '/blogs' });
  } catch (err) {
    console.error(err);
    return respond(req, res, { error: err.message || 'Update failed' });
  }
};


exports.deleteBlog = async (req, res) => {
  try {
    const id = req.params.id;
    const blog = await Blog.findById(id);
    if (!blog) return respond(req, res, { error: 'Blog not found' });

    const currentUserId = (req.user ? req.user._id.toString() : (req.session && req.session.user && req.session.user.id));
    const currentRole = (req.user ? req.user.role : (req.session && req.session.user && req.session.user.role));

    
    if (currentRole === 'admin') {
      if (blog.image) {
        const file = path.join(__dirname, '..', 'public', blog.image);
        if (fs.existsSync(file)) fs.unlinkSync(file);
      }
      await blog.remove();
      return respond(req, res, { message: 'Blog permanently deleted' });
    }

    
    if (currentUserId === blog.author.toString()) {
      blog.isDeleted = true;
      await blog.save();
      return respond(req, res, { message: 'Blog deleted (soft)' });
    }

    return respond(req, res, { error: 'Not authorized to delete' });
  } catch (err) {
    console.error(err);
    return respond(req, res, { error: err.message || 'Delete failed' });
  }
};
