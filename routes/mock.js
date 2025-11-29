// routes/mock.js
const express = require('express');
const router = express.Router();
const db = require('../db');
const axios = require('axios');
const { v4: uuidv4 } = require('uuid');

function requireAuth(req, res, next) {
  if (!req.session || !req.session.user) return res.status(401).json({ error: 'not_authenticated' });
  next();
}

// Smart evaluation algorithm with role awareness and threshold-based scoring
function evaluateTranscriptSmart(transcript, qa_pairs = [], userProfile = {}) {
  const wordMatches = transcript.match(/\b\w+\b/g) || [];
  const totalWords = wordMatches.length;

  // Filler words (um, uh, like, you know, basically, actually)
  const fillerMatches = transcript.match(/\b(um+|uh+|like|you know|basically|actually)\b/gi) || [];
  const fillerCount = fillerMatches.length;
  const fillerRatio = totalWords > 0 ? fillerCount / totalWords : 0;

  // Calculate component scores (0-100)

  // 1. Accuracy/Completeness (40% weight) - based on word count and structure
  let accuracyScore = 50; // baseline
  if (totalWords < 30) accuracyScore = 35;
  else if (totalWords < 80) accuracyScore = 50;
  else if (totalWords < 150) accuracyScore = 70;
  else if (totalWords < 250) accuracyScore = 85;
  else accuracyScore = 95;

  // 2. Communication Quality (30% weight) - based on filler words and structure
  let communicationScore = 85;
  if (fillerRatio > 0.1) communicationScore = 60;
  else if (fillerRatio > 0.05) communicationScore = 75;
  else if (fillerRatio > 0.02) communicationScore = 85;

  // Check for sentence variety and complexity
  const sentences = transcript.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const avgSentenceLength = sentences.length > 0 ? totalWords / sentences.length : 0;
  if (avgSentenceLength < 5) communicationScore -= 10;
  if (avgSentenceLength > 30) communicationScore -= 5;

  // 3. Technical Depth (20% weight) - keyword matching
  let technicalScore = 60; // baseline
  const technicalKeywords = {
    database: ['transaction', 'acid', 'normalization', 'index', 'query', 'schema', 'constraint'],
    os: ['process', 'thread', 'context switch', 'scheduling', 'memory', 'cache', 'deadlock'],
    networking: ['tcp', 'udp', 'packet', 'routing', 'ip', 'socket', 'latency', 'bandwidth'],
    ds: ['tree', 'graph', 'hash', 'list', 'stack', 'queue', 'complexity', 'balance'],
    algorithms: ['sort', 'search', 'dynamic', 'greedy', 'recursion', 'divide', 'conquer'],
    frontend: ['dom', 'react', 'component', 'state', 'props', 'event', 'render', 'css'],
    backend: ['api', 'rest', 'database', 'server', 'authentication', 'middleware', 'endpoint'],
    devops: ['docker', 'kubernetes', 'jenkins', 'deploy', 'infrastructure', 'cicd', 'monitoring']
  };

  const answerText = (transcript + ' ' + qa_pairs.map(p => (p.a || '')).join(' ')).toLowerCase();
  let keywordMatches = 0;
  Object.keys(technicalKeywords).forEach(category => {
    technicalKeywords[category].forEach(keyword => {
      if (answerText.includes(keyword)) keywordMatches++;
    });
  });

  technicalScore = Math.min(95, 60 + keywordMatches * 5);

  // 4. Role Relevance (10% weight) - if user has target roles
  let roleScore = 80;
  const userRoles = userProfile.target_roles || [];
  if (userRoles.length > 0) {
    const roleKeywords = {
      'Frontend Developer': ['dom', 'react', 'vue', 'angular', 'javascript', 'css', 'responsive'],
      'Backend Developer': ['api', 'database', 'server', 'rest', 'microservices', 'authentication'],
      'Full Stack Developer': ['react', 'node', 'database', 'api', 'deploy'],
      'DevOps Engineer': ['docker', 'kubernetes', 'cicd', 'jenkins', 'infrastructure', 'monitoring'],
      'Data Scientist': ['python', 'ml', 'model', 'data', 'analysis', 'pandas', 'numpy'],
      'QA Engineer': ['test', 'automation', 'qa', 'bug', 'selenium', 'regression']
    };

    let roleMatches = 0;
    userRoles.forEach(role => {
      if (roleKeywords[role]) {
        roleKeywords[role].forEach(keyword => {
          if (answerText.includes(keyword)) roleMatches++;
        });
      }
    });

    roleScore = Math.min(95, 70 + roleMatches * 3);
  }

  // Weighted final score
  const score = Math.round(
    (accuracyScore * 0.40) +
    (communicationScore * 0.30) +
    (technicalScore * 0.20) +
    (roleScore * 0.10)
  );

  // Clamp score
  const finalScore = Math.max(20, Math.min(95, score));

  // Determine performance tier
  let tier = '';
  if (finalScore >= 85) tier = 'Excellent';
  else if (finalScore >= 70) tier = 'Good';
  else if (finalScore >= 55) tier = 'Average';
  else tier = 'Needs Improvement';

  // Identify weak areas
  const weak_areas = [];
  if (accuracyScore < 60) weak_areas.push('Answer Completeness');
  if (communicationScore < 60) weak_areas.push('Communication Clarity');
  if (technicalScore < 60) weak_areas.push('Technical Depth');
  if (fillerRatio > 0.05) weak_areas.push('Filler Word Usage');

  // Generate suggestions based on weaknesses
  const suggestions = [];
  if (weak_areas.includes('Answer Completeness')) {
    suggestions.push('Provide more detailed answers with concrete examples.');
  }
  if (weak_areas.includes('Communication Clarity')) {
    suggestions.push('Reduce filler words; practice speaking more clearly and concisely.');
  }
  if (weak_areas.includes('Technical Depth')) {
    suggestions.push('Deepen your technical knowledge; include relevant keywords and concepts.');
  }
  if (weak_areas.includes('Filler Word Usage')) {
    suggestions.push('Practice pausing instead of using filler words like "um" or "like".');
  }
  if (suggestions.length === 0) {
    suggestions.push('Excellent performance! Continue practicing to maintain this level.');
  }

  // Performance breakdown
  const breakdown = {
    accuracy: accuracyScore,
    communication: communicationScore,
    technical_depth: technicalScore,
    role_relevance: roleScore
  };

  return {
    score: finalScore,
    tier,
    breakdown,
    weak_areas: Array.from(new Set(weak_areas)).slice(0, 3),
    suggestions: suggestions.slice(0, 3),
    summary: `${tier} interview performance. ${totalWords} words spoken, ${keywordMatches} technical keywords used.`
  };
}

// Simple local evaluator fallback when AI unavailable (legacy)
function evaluateTranscriptFallback(transcript, qa_pairs = []) {
  // Count filler words like 'um', 'uh', 'like', 'you know'
  const fillerMatches = transcript.match(/\b(um+|uh+|like|you know)\b/gi) || [];
  const filler = fillerMatches.length;
  const wordMatches = transcript.match(/\b\w+\b/g) || [];
  const totalWords = wordMatches.length;

  // Base score derived from length, penalize filler
  let score = Math.round((totalWords / 100) * 80) + 20 - filler * 5;
  // clamp
  if (score < 0) score = 0;
  if (score > 100) score = 100;
  if (score < 20) score = 20;
  if (score > 95) score = 95;

  const weak_areas = [];
  const suggestions = [];

  // Inspect qa_pairs for keywords and heuristics
  qa_pairs.forEach((pair) => {
    const q = (pair.q || '').toLowerCase();
    const a = (pair.a || '').toLowerCase();

    if (q.includes('normaliz') || q.includes('transaction') || q.includes('acid') || q.includes('db')) {
      if (!(/transaction|atomic|consistency|isolation|durability|normaliz|normalization/.test(a))) {
        if (!weak_areas.includes('DBMS fundamentals')) weak_areas.push('DBMS fundamentals');
        suggestions.push('Revise ACID properties and normalization; practice concise definitions.');
      }
    }

    if (q.includes('process') || q.includes('scheduling') || q.includes('context switch') || q.includes('os')) {
      if (!(/process|thread|scheduling|context switch|cpu/.test(a))) {
        if (!weak_areas.includes('OS concepts')) weak_areas.push('OS concepts');
        suggestions.push('Brush up process/thread lifecycle and scheduling algorithms.');
      }
    }

    if (q.includes('tcp') || q.includes('udp') || q.includes('network') || q.includes('routing')) {
      if (!(/tcp|udp|packet|routing|ip|socket/.test(a))) {
        if (!weak_areas.includes('Networking')) weak_areas.push('Networking');
        suggestions.push('Revisit TCP vs UDP and routing basics.');
      }
    }
  });

  if (weak_areas.length === 0) {
    weak_areas.push('Answer clarity');
    suggestions.push('Speak more concisely; include examples and keywords when possible.');
  }

  const summary = `Local evaluator: ${qa_pairs.length} Qs, ${totalWords} words, filler ${filler}`;

  return {
    score,
    weak_areas: Array.from(new Set(weak_areas)).slice(0, 3),
    suggestions: suggestions.slice(0, 3),
    summary
  };
}

// GET /mock - render mock UI with canned questions (so UI has questions to show)
router.get('/', requireAuth, (req, res) => {
  const cannedQuestions = [
    { id: 'q1', text: 'Tell me about yourself. (60–90 words)' },
    { id: 'q2', text: 'Explain ACID properties in databases.' },
    { id: 'q3', text: 'What is a context switch in operating systems?' },
    { id: 'q4', text: 'Explain TCP vs UDP.' },
    { id: 'q5', text: 'Describe a recent project and your role.' }
  ];
  console.log('Mock route: passing cannedQuestions:', cannedQuestions);
  res.locals.cannedQuestions = cannedQuestions;
  res.render('mock', { cannedQuestions, layout: 'layouts/main' });
});

// POST /mock/submit -> evaluate transcript + qa_pairs with smart algorithm
router.post('/submit', requireAuth, async (req, res) => {
  try {
    const user = req.session.user;
    const { transcript = '', qa_pairs = [] } = req.body;

    // If nothing provided, reject
    const combinedAnswers = qa_pairs.map(p => (p.a || '')).join(' ').trim();
    if ((!transcript || !transcript.trim()) && !combinedAnswers) {
      return res.status(400).json({ error: 'empty_transcript' });
    }

    // Fetch user profile to get target roles for smart evaluation
    let userProfile = { target_roles: [] };
    try {
      const userRes = await db.query(
        'SELECT target_roles, experience_level FROM users WHERE id=$1',
        [user.id]
      );
      if (userRes.rowCount > 0) {
        userProfile = {
          target_roles: userRes.rows[0].target_roles || [],
          experience_level: userRes.rows[0].experience_level || 'junior'
        };
      }
    } catch (err) {
      console.error('Error fetching user profile for evaluation:', err);
    }

    // Try smart local evaluation first (fast, role-aware, no API calls)
    let result = evaluateTranscriptSmart(transcript, qa_pairs || [], userProfile);
    let evaluationMethod = 'smart_local';

    // Optionally enhance with AI if available (Gemini only, OpenAI is deprecated)
    const geminiKey = process.env.GEMINI_API_KEY;
    let aiResult = null;

    if (geminiKey) {
      const prompt = `
You are an expert technical interviewer. Evaluate this interview response and return JSON:
{
  "score": <integer 0-100 for overall quality>,
  "tier": "<Excellent|Good|Average|Needs Improvement>",
  "weak_areas": ["area1", "area2"],
  "suggestions": ["tip1", "tip2"],
  "summary": "one-line assessment"
}
Transcript: "${transcript}"
QA Pairs: ${JSON.stringify(qa_pairs)}
Target roles: ${userProfile.target_roles?.join(', ') || 'Not specified'}
Experience: ${userProfile.experience_level || 'Not specified'}
Return only valid JSON.`;

      // Use Gemini 2.5 Flash for evaluation
      try {
        const response = await axios.post(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`, {
          contents: [
            {
              role: 'user',
              parts: [{ text: prompt }]
            }
          ]
        }, {
          timeout: 30000
        });

        const candidates = response.data?.candidates;
        if (candidates && candidates.length > 0) {
          const geminiText = candidates[0]?.content?.parts?.[0]?.text || '';
          if (geminiText) {
            try {
              aiResult = JSON.parse(geminiText.trim());
            } catch (e) {
              const codeBlockMatch = geminiText.match(/```(?:json)?\s*([\s\S]*?)```/);
              const jsonStr = codeBlockMatch ? codeBlockMatch[1].trim() : (geminiText.match(/\{[\s\S]*\}$/) || [geminiText])[0];
              aiResult = JSON.parse(jsonStr);
            }
          }
        }
      } catch (err) {
        console.warn('Gemini evaluation failed. Using local evaluation:', err?.response?.status || err.message);
        // Fall back to smart local evaluation (already computed)
      }

      // If AI succeeded, use its result but preserve smart score if significantly different
      if (aiResult && typeof aiResult === 'object' && aiResult.score !== undefined) {
        result = {
          score: aiResult.score,
          tier: aiResult.tier || result.tier,
          breakdown: result.breakdown,
          weak_areas: aiResult.weak_areas || result.weak_areas,
          suggestions: aiResult.suggestions || result.suggestions,
          summary: aiResult.summary || result.summary
        };
        evaluationMethod = 'ai_enhanced';
      }
    }

    // Save mock result with metadata
    const id = uuidv4();
    const details = {
      raw: { transcript, qa_pairs, user_profile: userProfile },
      eval: result,
      method: evaluationMethod
    };
    await db.query(
      'INSERT INTO mocks(id,user_id,duration_seconds,score,details,created_at) VALUES($1,$2,$3,$4,$5, now())',
      [id, user.id, 0, result.score, details]
    );

    return res.json({ ok: true, ...result, mockId: id });
  } catch (err) {
    console.error('Mock submit error', err);
    return res.status(500).json({ ok: false, error: 'server_error', details: String(err?.message || err) });
  }
});

module.exports = router;
