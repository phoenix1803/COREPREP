// public/js/mock.js
document.addEventListener('DOMContentLoaded', () => {
  // Diagnostic logging to help us find issues quickly
  console.log('mock.js loaded. window.CANNED_QUESTIONS:', window.CANNED_QUESTIONS);

  // element lookups
  const qListEl = document.getElementById('questionList');
  const currentQText = document.getElementById('currentQuestionText');
  const qIndexEl = document.getElementById('qIndex');
  const transcriptEl = document.getElementById('transcript');
  const manualEl = document.getElementById('manualTranscript');
  const savedAnswersEl = document.getElementById('savedAnswers');

  const startBtn = document.getElementById('startBtn');
  const stopBtn = document.getElementById('stopBtn');
  const saveAnswerBtn = document.getElementById('saveAnswer');
  const prevBtn = document.getElementById('prevQ');
  const nextBtn = document.getElementById('nextQ');
  const submitBtn = document.getElementById('submitBtn');
  const resultCard = document.getElementById('result');
  const scoreEl = document.getElementById('score');
  const weakEl = document.getElementById('weak');
  const summaryEl = document.getElementById('summary');

  // Quick guard: if critical elements missing, show error on-screen and stop
  if (!qListEl || !currentQText || !transcriptEl || !manualEl || !startBtn || !submitBtn) {
    console.error('mock.js: missing DOM elements', { qListEl, currentQText, transcriptEl, manualEl, startBtn, submitBtn });
    if (document.body) {
      const errDiv = document.createElement('div');
      errDiv.className = 'max-w-4xl mx-auto p-4 mt-4 bg-red-50 border border-red-200 text-red-700';
      errDiv.innerHTML = '<strong>Mock UI failed to initialize.</strong> Check console for details.';
      document.body.prepend(errDiv);
    }
    return;
  }

  // Hardcoded default questions (always available)
  const DEFAULT_QUESTIONS = [
    { id: 'q1', text: 'Tell me about yourself. (60–90 words)' },
    { id: 'q2', text: 'Explain ACID properties in databases.' },
    { id: 'q3', text: 'What is a context switch in operating systems?' },
    { id: 'q4', text: 'Explain TCP vs UDP.' },
    { id: 'q5', text: 'Describe a recent project and your role.' }
  ];

  // Use server-provided questions if available, otherwise fall back to defaults
  const QUESTIONS = (Array.isArray(window.CANNED_QUESTIONS) && window.CANNED_QUESTIONS.length > 0)
    ? window.CANNED_QUESTIONS
    : DEFAULT_QUESTIONS;

  if (!QUESTIONS.length) {
    // show helpful message on-page
    qListEl.innerHTML = '<li class="text-sm text-gray-500">No questions available.</li>';
    currentQText.innerText = 'No questions';
    transcriptEl.innerText = 'No questions loaded — cannot record.';
    return;
  }

  // state
  let currentIndex = 0;
  const answers = {}; // id -> { transcript, typed, qText }
  let recognition = null;
  let finalTranscript = '';

  // render question list
  function renderQuestionList() {
    qListEl.innerHTML = '';
    QUESTIONS.forEach((q, i) => {
      const li = document.createElement('li');
      li.className = 'cursor-pointer';
      li.innerText = q.text;
      li.onclick = () => goToQuestion(i);
      qListEl.appendChild(li);
    });
  }

  function renderSavedAnswers() {
    const keys = Object.keys(answers);
    if (!keys.length) {
      savedAnswersEl.innerHTML = 'No answers saved yet.';
      return;
    }
    savedAnswersEl.innerHTML = '';
    keys.forEach(id => {
      const a = answers[id];
      const wrap = document.createElement('div');
      wrap.className = 'p-2 border rounded mb-2';
      wrap.innerHTML = `<div class="font-medium">${(a.qText || '')}</div>
                        <div class="text-xs text-gray-600 mt-1">Transcript: ${a.transcript ? a.transcript.substring(0, 120) : '<i>none</i>'}</div>
                        <div class="text-xs text-gray-600 mt-1">Typed: ${a.typed ? a.typed.substring(0, 120) : '<i>none</i>'}</div>`;
      savedAnswersEl.appendChild(wrap);
    });
  }

  function goToQuestion(i) {
    if (i < 0 || i >= QUESTIONS.length) return;
    currentIndex = i;
    const q = QUESTIONS[i];
    currentQText.innerText = q.text;
    qIndexEl.innerText = `Question ${i + 1} of ${QUESTIONS.length}`;
    const saved = answers[q.id] || {};
    finalTranscript = saved.transcript || '';
    transcriptEl.innerText = finalTranscript || 'Ready to record...';
    manualEl.value = saved.typed || '';
  }

  // Speech recognition init (defensive)
  if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
    transcriptEl.innerText = 'Speech Recognition not supported; please type your answers in the box below.';
    console.info('mock.js: SpeechRecognition not available; using manual input only.');
  } else {
    try {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognition = new SpeechRecognition();
      recognition.lang = 'en-IN';
      recognition.interimResults = true;
      recognition.continuous = true;

      recognition.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) finalTranscript += event.results[i][0].transcript + '\n';
          else interim += event.results[i][0].transcript;
        }
        transcriptEl.innerText = finalTranscript + interim;
      };

      recognition.onerror = (e) => {
        console.warn('Speech error', e);
      };
    } catch (e) {
      console.warn('Speech init failed', e);
      transcriptEl.innerText = 'Speech init failed; please type answers.';
    }
  }

  // button handlers
  startBtn.onclick = () => {
    finalTranscript = '';
    transcriptEl.innerText = '';
    if (recognition) {
      try { recognition.start(); } catch (e) { console.warn(e); }
      startBtn.disabled = true;
      stopBtn.disabled = false;
    } else {
      manualEl.focus();
    }
  };

  stopBtn.onclick = () => {
    if (recognition) {
      try { recognition.stop(); } catch (e) { }
      startBtn.disabled = false;
      stopBtn.disabled = true;
    }
  };

  saveAnswerBtn.onclick = () => {
    const q = QUESTIONS[currentIndex];
    const typed = manualEl.value.trim();
    const transcript = transcriptEl.innerText.trim();
    answers[q.id] = { qText: q.text, transcript, typed };
    renderSavedAnswers();
    // small visual feedback
    saveAnswerBtn.innerText = 'Saved';
    setTimeout(() => saveAnswerBtn.innerText = 'Save Answer', 900);
  };

  prevBtn.onclick = () => goToQuestion(currentIndex - 1);
  nextBtn.onclick = () => goToQuestion(currentIndex + 1);

  submitBtn.onclick = async () => {
    const qa_pairs = QUESTIONS.map(q => {
      const a = answers[q.id] || {};
      const combined = ((a.transcript || '') + '\n' + (a.typed || '')).trim();
      return { q: q.text, a: combined };
    });

    const combinedTranscript = qa_pairs.map(p => `Q: ${p.q}\nA: ${p.a}`).join('\n\n');

    submitBtn.disabled = true;
    submitBtn.innerText = 'Submitting...';

    try {
      const res = await fetch('/mock/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript: combinedTranscript, qa_pairs })
      });
      const data = await res.json();
      if (!data.ok) {
        alert('Evaluation failed: ' + (data.error || 'unknown'));
        console.error('mock result error', data);
      } else {
        resultCard.classList.add('show');
        scoreEl.innerText = data.score ?? '—';
        weakEl.innerHTML = '<strong>Weak areas:</strong> ' + (data.weak_areas?.join(', ') || '—') + '<br/><strong>Suggestions:</strong> ' + (data.suggestions?.join('; ') || '—');
        summaryEl.innerText = data.summary || '';

        // Generate and show report immediately
        await generateAndShowReport();
      }
    } catch (err) {
      console.error('submit error', err);
      alert('Submission failed, check console.');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerText = 'Submit Mock';
    }
  };

  async function generateAndShowReport() {
    try {
      // Build query parameters with mock data
      const mockScore = scoreEl.innerText;
      const weakAreas = weakEl.innerText.includes('Weak areas:')
        ? weakEl.innerText.split('Weak areas:')[1].split('Suggestions:')[0].trim()
        : 'General areas to improve';
      const suggestions = weakEl.innerText.includes('Suggestions:')
        ? weakEl.innerText.split('Suggestions:')[1].trim()
        : 'Continue practicing';
      const summary = summaryEl.innerText || 'Mock interview completed';
      const transcript = document.getElementById('transcript').innerText || '';

      const params = new URLSearchParams({
        mockScore,
        weakAreas,
        suggestions,
        summary,
        transcript: transcript.substring(0, 500),
        format: 'json' // Request JSON format
      });

      const response = await fetch(`/api/report/generate?${params}`);
      if (!response.ok) {
        const error = await response.json();
        console.error('Report generation failed:', error);
        alert('Could not generate report');
        return;
      }

      const reportData = await response.json();
      const analysis = reportData.analysis || 'No analysis available';

      // Create modal for text display
      const modal = document.createElement('div');
      modal.id = 'reportModal';
      modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.7);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 9999;
      `;

      const container = document.createElement('div');
      container.style.cssText = `
        background: white;
        border-radius: 20px;
        width: 90%;
        max-width: 1000px;
        height: 90%;
        display: flex;
        flex-direction: column;
        box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
      `;

      const header = document.createElement('div');
      header.style.cssText = `
        padding: 24px 32px;
        border-bottom: 2px solid #3B5BDB;
        display: flex;
        justify-content: space-between;
        align-items: center;
        background: linear-gradient(135deg, #EBF0FF 0%, #f8faff 100%);
      `;

      const title = document.createElement('h2');
      title.textContent = '📊 Your Performance Report';
      title.style.cssText = 'margin: 0; font-size: 28px; font-weight: 700; color: #1e3a5f;';

      const closeBtn = document.createElement('button');
      closeBtn.innerHTML = '✕';
      closeBtn.style.cssText = `
        background: none;
        border: none;
        font-size: 28px;
        color: #6b7280;
        cursor: pointer;
        padding: 0;
        width: 40px;
        height: 40px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s ease;
      `;
      closeBtn.onmouseover = () => closeBtn.style.color = '#1e3a5f';
      closeBtn.onmouseout = () => closeBtn.style.color = '#6b7280';
      closeBtn.onclick = () => document.body.removeChild(modal);

      header.appendChild(title);
      header.appendChild(closeBtn);

      const contentContainer = document.createElement('div');
      contentContainer.style.cssText = `
        flex: 1;
        overflow-y: auto;
        padding: 32px;
        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        line-height: 1.8;
        color: #1a1f2e;
        background: #fafbff;
      `;

      // Convert markdown to formatted HTML
      const htmlContent = markdownToHtml(analysis);
      contentContainer.innerHTML = htmlContent;

      const footer = document.createElement('div');
      footer.style.cssText = `
        padding: 20px 32px;
        border-top: 1px solid #e5e7eb;
        display: flex;
        gap: 12px;
        justify-content: flex-end;
        background: white;
      `;

      const downloadPdfBtn = document.createElement('button');
      downloadPdfBtn.textContent = '📥 Download as PDF';
      downloadPdfBtn.style.cssText = `
        padding: 12px 24px;
        background: linear-gradient(135deg, #3B5BDB, #5B7FFF);
        color: white;
        border: none;
        border-radius: 8px;
        cursor: pointer;
        font-weight: 600;
        font-size: 14px;
        transition: all 0.3s ease;
      `;
      downloadPdfBtn.onmouseover = () => downloadPdfBtn.style.transform = 'translateY(-2px)';
      downloadPdfBtn.onmouseout = () => downloadPdfBtn.style.transform = 'translateY(0)';
      downloadPdfBtn.onclick = async () => {
        // Download PDF version
        const pdfParams = new URLSearchParams({
          mockScore,
          weakAreas,
          suggestions,
          summary,
          transcript: transcript.substring(0, 500),
          format: 'pdf'
        });
        window.location.href = `/api/report/generate?${pdfParams}`;
      };

      const closeModalBtn = document.createElement('button');
      closeModalBtn.textContent = 'Close';
      closeModalBtn.style.cssText = `
        padding: 12px 24px;
        background: white;
        color: #3B5BDB;
        border: 2px solid #3B5BDB;
        border-radius: 8px;
        cursor: pointer;
        font-weight: 600;
        font-size: 14px;
        transition: all 0.3s ease;
      `;
      closeModalBtn.onmouseover = () => closeModalBtn.style.background = '#3B5BDB33';
      closeModalBtn.onmouseout = () => closeModalBtn.style.background = 'white';
      closeModalBtn.onclick = () => document.body.removeChild(modal);

      footer.appendChild(downloadPdfBtn);
      footer.appendChild(closeModalBtn);

      container.appendChild(header);
      container.appendChild(contentContainer);
      container.appendChild(footer);
      modal.appendChild(container);
      document.body.appendChild(modal);

      // Helper function to convert markdown to HTML
      function markdownToHtml(markdown) {
        let html = markdown
          // Headers
          .replace(/^### (.*?)$/gm, '<h3 style="margin: 24px 0 12px 0; font-size: 1.2em; font-weight: 700; color: #3B5BDB; border-left: 4px solid #5B7FFF; padding-left: 12px;">$1</h3>')
          .replace(/^## (.*?)$/gm, '<h2 style="margin: 32px 0 16px 0; font-size: 1.4em; font-weight: 800; color: #1e3a5f; border-bottom: 2px solid #3B5BDB; padding-bottom: 8px;">$1</h2>')
          .replace(/^# (.*?)$/gm, '<h1 style="margin: 0 0 24px 0; font-size: 1.8em; font-weight: 900; color: #1e3a5f;">$1</h1>')
          // Bold and italic
          .replace(/\*\*(.*?)\*\*/g, '<strong style="color: #3B5BDB; font-weight: 700;">$1</strong>')
          .replace(/\*(.*?)\*/g, '<em style="color: #5B7FFF; font-style: italic;">$1</em>')
          // Code blocks (backticks)
          .replace(/`([^`]+)`/g, '<code style="background: #f0f4ff; padding: 2px 6px; border-radius: 4px; font-family: monospace; color: #d63384;">$1</code>')
          // Bullet lists
          .replace(/^\s*[-•]\s+(.*?)$/gm, '<li style="margin: 6px 0 6px 20px; list-style-type: disc;">$1</li>')
          .replace(/(<li.*?<\/li>)/gs, '<ul style="margin: 12px 0; padding-left: 20px;">$1</ul>')
          // Line breaks and paragraphs
          .split('\n\n')
          .map(para => {
            if (para.match(/<h[1-3]|<ul|<\/ul>/)) return para;
            if (para.trim()) return `<p style="margin: 12px 0; line-height: 1.8;">` + para.trim() + `</p>`;
            return '';
          })
          .join('');

        return html;
      }
    } catch (error) {
      console.error('Error showing report:', error);
      alert('Error displaying report');
    }
  }

  // initialize UI
  renderQuestionList();
  goToQuestion(0);
  renderSavedAnswers();
});
