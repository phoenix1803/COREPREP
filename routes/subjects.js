// routes/subjects.js
const express = require('express');
const db = require('../db');
const router = express.Router();

// safe async wrapper for routes
function asyncHandler(fn) {
  return function (req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

// GET /subjects - list with optional progressMap for logged in user
router.get('/', asyncHandler(async (req, res) => {
  const sres = await db.query('SELECT id, name, slug, icon FROM subjects ORDER BY id');
  const subjects = (sres.rows || []).map(s => ({
    ...s,
    icon: s.icon || '📚' // default icon if not set
  }));

  // prepare progressMap if logged in
  let progressMap = {};
  if (req.session?.user) {
    const userId = req.session.user.id;
    // total questions per subject
    const totalQ = await db.query('SELECT subject_id, COUNT(*) as total FROM questions GROUP BY subject_id');
    const totals = {};
    totalQ.rows.forEach(r => totals[r.subject_id] = parseInt(r.total, 10));

    // user's progress rows
    const p = await db.query('SELECT subject_id, total_answered, correct FROM progress WHERE user_id=$1', [userId]);
    p.rows.forEach(r => {
      const subjId = r.subject_id;
      const total = totals[subjId] || 0;
      const percent = total ? Math.round((r.total_answered / total) * 100) : (r.total_answered ? 100 : 0);
      progressMap[subjId] = { total_answered: r.total_answered, correct: r.correct, percent };
    });
  }

  res.render('subjects', { subjects, progressMap });
}));

// GET /subjects/:slug - questions list for subject, and progress for that subject if logged in
router.get('/:slug', asyncHandler(async (req, res) => {
  const { slug } = req.params;
  const s = await db.query('SELECT id, name, slug FROM subjects WHERE slug=$1', [slug]);
  if (s.rowCount === 0) return res.status(404).send('Subject not found');
  const subject = s.rows[0];

  const qs = await db.query(
    `SELECT id, topic, difficulty, type, created_at
     FROM questions
     WHERE subject_id=$1
     ORDER BY created_at DESC
     LIMIT 200`, [subject.id]
  );

  // add default difficulty if missing
  const questions = (qs.rows || []).map(q => ({
    ...q,
    difficulty: q.difficulty || 'medium'
  }));
  let progressForSubject;
  if (req.session?.user) {
    const p = await db.query('SELECT total_answered, correct FROM progress WHERE user_id=$1 AND subject_id=$2', [req.session.user.id, subject.id]);
    if (p.rowCount) {
      const totalQ = await db.query('SELECT COUNT(*) as total FROM questions WHERE subject_id=$1', [subject.id]);
      const total = parseInt(totalQ.rows[0].total || 0, 10);
      const totalAnswered = parseInt(p.rows[0].total_answered || 0, 10);
      const correct = parseInt(p.rows[0].correct || 0, 10);
      const percent = total ? Math.round((totalAnswered / total) * 100) : (totalAnswered ? 100 : 0);
      progressForSubject = { percent, total_answered: totalAnswered, correct };
    } else {
      progressForSubject = { percent: 0, total_answered: 0, correct: 0 };
    }
  }

  res.render('question_list', { subject, questions, progressForSubject });
}));

// GET /subjects/:slug/question/:id
router.get('/:slug/question/:id', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const q = await db.query('SELECT * FROM questions WHERE id=$1', [id]);
  if (q.rowCount === 0) return res.status(404).send('Question not found');
  const question = q.rows[0];
  res.render('question', { question });
}));

module.exports = router;
