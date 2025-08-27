require('dotenv').config();
const jwt = require('jsonwebtoken');
const User = require('../models/userblog'); 
const { sendMail } = require('../emailsetup/mail');


function createToken(user) {
  const payload = { id: user._id, role: user.role };
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1h' });
}


function respond(req, res, data) {
  if (req.originalUrl.startsWith('/api/')) {
    return res.json(data);
  } else {
    if (data.error) req.flash('error', data.error);
    else if (data.message) req.flash('success', data.message);
    return res.redirect(data.redirect || '/dashboard');
  }
}


exports.register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body; 
    if (!name || !email || !password || !role)
      return respond(req, res, { error: 'All fields are required' });

    const existing = await User.findOne({ email });
    if (existing) return respond(req, res, { error: 'Email already registered' });

    const userData = { name, email, password, role };
    if (req.file && req.file.filename) {
      userData.profileImage = '/uploads/' + req.file.filename;
    }

    const user = new User(userData);
    await user.save();

    
    await sendMail({
      to: user.email,
      subject: 'Welcome to Our Platform 🎉',
      text: `Hi ${user.name}, welcome! Your role is: ${user.role}.`,
      html: `<p>Hi <strong>${user.name}</strong>,</p>
             <p>Welcome to our platform! 🎉</p>
             <p>Your assigned role is: <strong>${user.role}</strong>.</p>
             <p>We’re excited to have you on board 🚀</p>`
    });

    
    return res.redirect('/login');

  } catch (err) {
    console.error(err);
    return respond(req, res, { error: err.message || 'Registration failed' });
  }
};


exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return respond(req, res, { error: 'Provide email and password' });

    const user = await User.findOne({ email });
    if (!user) return respond(req, res, { error: 'Invalid credentials' });

    const match = await user.comparePassword(password);
    if (!match) return respond(req, res, { error: 'Invalid credentials' });

    const token = createToken(user);

    
    await sendMail({
      to: user.email,
      subject: 'Welcome Back 🎉',
      text: `Hi ${user.name}, you have successfully logged in! Your role is: ${user.role}.`,
      html: `<p>Hi <strong>${user.name}</strong>,</p>
             <p>You have successfully logged in ✅</p>
             <p>Your role is: <strong>${user.role}</strong>.</p>
             <p>Glad to see you again 🎊</p>`
    });

    
    if (!req.originalUrl.startsWith('/api/')) {
      req.session.user = {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profileImage: user.profileImage || null
      };
      res.cookie('token', token, { httpOnly: true, path: '/' });
      req.flash('success', 'Login successful');
      return res.redirect('/dashboard');
    }


    return respond(req, res, {
      message: 'Login successful',
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
      token
    });

  } catch (err) {
    console.error(err);
    return respond(req, res, { error: err.message || 'Login failed' });
  }
};



exports.logout = (req, res) => {
  if (req.session) {
    req.session.destroy(err => {
      if (err) {
        console.error(err);
        return res.redirect('/dashboard'); 
      }
      
      res.clearCookie('token', { path: '/' });      
      res.clearCookie('connect.sid', { path: '/' });

      
      req.flash('success', 'Logout successfully');

      
      return res.redirect('/login');
    });
  } else {

    res.clearCookie('token', { path: '/' });
    res.clearCookie('connect.sid', { path: '/' });

  
    req.flash('success', 'Logout successfully');

    return res.redirect('/login');
  }
};

