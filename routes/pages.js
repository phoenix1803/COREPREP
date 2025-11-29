// routes/pages.js
const express = require('express');
const db = require('../db');
const router = express.Router();

// Home / Landing
router.get('/', (req, res) => {
  res.render('index');
});

// About / Contact (contact POST is basic)
router.get('/about', (req, res) => res.render('about'));
router.get('/contact', (req, res) => res.render('contact'));
router.post('/contact', async (req, res) => {
  // basic stub: you can save to DB or send email later
  req.flash('info', 'Message received. We will reach out.');
  res.redirect('/contact');
});

// Dashboard
router.get('/dashboard', async (req, res) => {
  if (!req.session?.user) return res.redirect('/login');
  // sample fetch progress (optional)
  let progress = [];
  try {
    const r = await db.query('SELECT subject_id, total_answered, correct, streak FROM progress WHERE user_id=$1', [req.session.user.id]);
    progress = r.rows;
  } catch (e) {
    // ignore if table missing
    progress = [];
  }
  res.render('dashboard', { user: req.session.user, progress });
});

// Leaderboard - HTML page
router.get('/leaderboard', async (req, res) => {
  try {
    // fetch all users + points (0 if null)
    const r = await db.query(`
      SELECT u.id, u.full_name, u.email, COALESCE(l.points, 0) as points
      FROM users u
      LEFT JOIN leaderboard l ON l.user_id = u.id
      ORDER BY COALESCE(l.points, 0) DESC, u.full_name ASC
      LIMIT 500
    `);
    const rows = r.rows;
    res.render('leaderboard', { rows });
  } catch (err) {
    console.error('pages.leaderboard error', err);
    res.render('leaderboard', { rows: [] });
  }
});


// pages.js snippet: buddies page render
router.get('/buddies', async (req, res) => {
  try {
    const user = req.session?.user;
    if (!user) return res.render('buddies', { buddies: [], updates: [] });

    // fetch buddies list with points
    const bl = await db.query(`
      SELECT b.buddy_id AS id, u.full_name, u.email, COALESCE(l.points,0) as points
      FROM buddies b
      LEFT JOIN users u ON u.id = b.buddy_id
      LEFT JOIN leaderboard l ON l.user_id = b.buddy_id
      WHERE b.user_id=$1 AND b.status='accepted'
      ORDER BY COALESCE(l.points,0) DESC
    `, [user.id]);
    const buddies = bl.rows || [];

    // fetch updates (attempts + mocks)
    const bIds = buddies.map(x=>x.id);
    let updates = [];
    if (bIds.length) {
      const idsParam = bIds.map((_,i)=>'$'+(i+1)).join(',');
      const attemptQ = await db.query(
        `SELECT a.user_id, u.full_name, a.question_id, a.is_correct, a.created_at, q.topic
         FROM attempts a
         LEFT JOIN users u ON u.id = a.user_id
         LEFT JOIN questions q ON q.id = a.question_id
         WHERE a.user_id IN (${idsParam})
         ORDER BY a.created_at DESC
         LIMIT 40`,
        bIds
      );
      const mockQ = await db.query(
        `SELECT m.user_id, u.full_name, m.score, m.created_at
         FROM mocks m
         LEFT JOIN users u ON u.id = m.user_id
         WHERE m.user_id IN (${idsParam})
         ORDER BY m.created_at DESC
         LIMIT 20`,
        bIds
      );
      updates = [
        ...attemptQ.rows.map(r=>({type:'attempt', user_id:r.user_id, name:r.full_name, topic:r.topic, is_correct:r.is_correct, created_at:r.created_at})),
        ...mockQ.rows.map(r=>({type:'mock', user_id:r.user_id, name:r.full_name, score:r.score, created_at:r.created_at}))
      ].sort((a,b)=> new Date(b.created_at) - new Date(a.created_at)).slice(0,50);
    }

    res.render('buddies', { buddies, updates });
  } catch (err) {
    console.error('pages.buddies', err);
    res.render('buddies', { buddies: [], updates: [] });
  }
});

// Profile
router.get('/profile', async (req, res) => {
  if (!req.session?.user) return res.redirect('/login');
  // fetch more user info if needed
  try {
    const r = await db.query('SELECT id, email, full_name, created_at FROM users WHERE id=$1', [req.session.user.id]);
    const user = r.rows[0] || req.session.user;
    res.render('profile', { user });
  } catch (err) {
    res.render('profile', { user: req.session.user });
  }
});

// Generic route safe fallback for question (if someone navigates directly)
router.get('/q/:id', async (req, res) => {
  const id = req.params.id;
  try {
    const q = await db.query('SELECT * FROM questions WHERE id=$1', [id]);
    if (q.rowCount === 0) return res.status(404).send('Question not found');
    return res.render('question', { question: q.rows[0] });
  } catch (err) {
    return res.status(500).send('Server error while fetching question');
  }
});

module.exports = router;
