require('dotenv').config();
const express = require('express');
const path = require('path');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const flash = require('connect-flash');
const methodOverride = require('method-override');
const morgan = require('morgan');

const dbConnect = require('./app/config/dbcon');

const app = express();
const PORT = process.env.PORT || 3000;


dbConnect();


app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));


app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride('_method'));
app.use(morgan('dev'));
app.use("/uploads", express.static("uploads"));
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
  secret: process.env.SESSION_SECRET || 'secret',
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({ mongoUrl: process.env.MONGO_URI }),
  cookie: { maxAge: 1000 * 60 * 60 * 24 } 
}));


app.use(flash());


app.use((req, res, next) => {
  res.locals.success = req.flash('success');
  res.locals.error = req.flash('error');
  res.locals.currentUser = req.session.user || null;
  next();
});


const webRoutes = require('./app/routes/web');
const apiAuth = require('./app/routes/auth');
const apiUsers = require('./app/routes/user');
const apiBlogs = require('./app/routes/blog');

app.use('/', webRoutes);
app.use('/api/auth', apiAuth);
app.use('/api/users', apiUsers);
app.use('/api/blogs', apiBlogs);


app.use((req, res) => {
  if (req.originalUrl.startsWith('/api')) {
    return res.status(404).json({ message: 'API route not found' });
  }
  res.status(404).render('404', { title: 'Not Found' });
});

app.listen(PORT, () => console.log(`Server running on ${PORT}`));
