const User = require('../models/userblog');
const Blog = require('../models/blog');
const fs = require('fs');
const path = require('path');

function respond(req, res, data) {
  if (req.originalUrl.startsWith('/api/')) return res.json(data);
  if (data.error) req.flash('error', data.error); else if (data.message) req.flash('success', data.message);
  return res.redirect(data.redirect || '/users');
}

exports.listUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password').lean();
    if (!req.originalUrl.startsWith('/api/')) {
      return res.render('users', { users ,  messages: [],          
      currentUser: req.session.user || null});
    }
    return res.json({ users });
  } catch (err) {
    console.error(err);
    return respond(req, res, { error: err.message || 'Failed to get users' });
  }
};


exports.deleteUser = async (req, res) => {
  try {
    const currentUser = req.session.user;


    if (!currentUser || currentUser.role !== 'admin') {
      req.flash('error', 'Unauthorized');
      return res.redirect('/users');
    }

    
    if (currentUser.id === req.params.id) {
      req.flash('error', 'You cannot delete your own account');
      return res.redirect('/users');
    }

  
    await User.findByIdAndDelete(req.params.id);

    req.flash('success', 'User deleted successfully');
    res.redirect('/users');

  } catch (err) {
    console.error(err);
    req.flash('error', 'Failed to delete user');
    res.redirect('/users');
  }
};
;
