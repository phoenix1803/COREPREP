// routes/dashboard.js
const express = require('express');
const router = express.Router();
const db = require('../db');


function requireAuth(req, res, next) {
if (!req.session.user) return res.redirect('/login');
next();
}


router.get('/', requireAuth, async (req, res) => {
const user = req.session.user;
// sample: get progress summary
const q = `SELECT subject_id, total_answered, correct, streak FROM progress WHERE user_id=$1`;
const r = await db.query(q, [user.id]);
res.render('dashboard', { user, progress: r.rows });
});


module.exports = router;