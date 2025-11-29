// server.js (top -> ensure correct order)
require('dotenv').config();
const express = require('express');
const expressLayouts = require('express-ejs-layouts');
const session = require('express-session');
const flash = require('connect-flash');
const cookieParser = require('cookie-parser');
const path = require('path');

const app = express();
const port = process.env.PORT || 3000;

// view engine + layouts
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(expressLayouts);
app.set('layout', 'layouts/main');

// static + parsers
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());

// IMPORTANT: session MUST be set before route handlers
app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret',
  resave: false,
  saveUninitialized: false,
  // for production: add store and secure cookies
}));

app.use(flash());

// inject user into templates (must be after session)
app.use((req, res, next) => {
  res.locals.user = req.session?.user || null;
  res.locals.messages = req.flash();
  next();
});

// then mount routes (after session+locals)
const authRoutes = require('./routes/auth');
const pagesRoutes = require('./routes/pages');
const subjectRoutes = require('./routes/subjects');
const mockRoutes = require('./routes/mock');
const apiRoutes = require('./routes/api');

app.use('/', authRoutes);
app.use('/', pagesRoutes);        // pages includes dashboard/profile routes
app.use('/subjects', subjectRoutes);
app.use('/mock', mockRoutes);
app.use('/api', apiRoutes);

// fallback 404
app.use((req, res) => res.status(404).send('Not found'));

app.listen(port, () => console.log(`COREPREP running on http://localhost:${port}`));
