// routes/auth.js
const express = require('express');
const router = express.Router();
const db = require('../db');
const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');


router.get('/login', (req, res) => res.render('login'));
router.get('/signup', (req, res) => res.render('signup'));


router.post('/signup', async (req, res) => {
const { email, password, full_name } = req.body;
if (!email || !password) return req.flash('error', 'Missing fields'), res.redirect('/signup');
const hash = await bcrypt.hash(password, 10);
try {
const q = `INSERT INTO users(id,email,password_hash,full_name) VALUES($1,$2,$3,$4) RETURNING id,email,full_name`;
const values = [uuidv4(), email, hash, full_name || null];
const r = await db.query(q, values);
req.session.user = r.rows[0];
res.redirect('/dashboard');
} catch (err) {
console.error(err);
req.flash('error', 'Email already exists or server error');
res.redirect('/signup');
}
});


router.post('/login', async (req, res) => {
const { email, password } = req.body;
const q = `SELECT id, email, password_hash, full_name FROM users WHERE email=$1`;
const r = await db.query(q, [email]);
if (r.rowCount === 0) {
req.flash('error', 'Invalid credentials');
return res.redirect('/login');
}
const user = r.rows[0];
const ok = await bcrypt.compare(password, user.password_hash);
if (!ok) {
req.flash('error', 'Invalid credentials');
return res.redirect('/login');
}
// safe session object
req.session.user = { id: user.id, email: user.email, full_name: user.full_name };
res.redirect('/dashboard');
});


router.get('/logout', (req, res) => {
req.session.destroy(() => res.redirect('/'));
});


module.exports = router;