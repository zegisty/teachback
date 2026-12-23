(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var notesEl = $('notes'), expEl = $('explanation');
  var lastReport = null, lastTopic = '';

  var SAMPLES = {
    photosynthesis: {
      topic: 'Photosynthesis',
      notes: [
        'Photosynthesis is the process by which green plants convert light energy into chemical energy stored in glucose.',
        'Chlorophyll is the green pigment in chloroplasts that absorbs mainly blue and red light.',
        'The light-dependent reactions take place in the thylakoid membranes and split water, releasing oxygen.',
        'ATP is the energy currency produced during the light-dependent reactions and used to power sugar building.',
        'NADPH is a carrier molecule that transports high-energy electrons to the Calvin cycle.',
        'The Calvin cycle is the set of reactions in the stroma that fixes carbon dioxide into organic molecules.',
        'Carbon fixation is the incorporation of carbon dioxide into a stable organic compound.',
        'Stomata are pores on the leaf surface that open and close to regulate gas exchange and water loss.',
        'Photorespiration is a wasteful process in which the enzyme Rubisco binds oxygen instead of carbon dioxide.',
        'Limiting factors are conditions such as light intensity, carbon dioxide concentration, and temperature that cap the rate of photosynthesis.'
      ].join('\n'),
      explanation: 'Okay so photosynthesis is how plants make their food. Chlorophyll is the green stuff in leaves and it catches sunlight. The plant takes in carbon dioxide and water and somehow turns them into glucose, and oxygen comes out as a waste product. The light-dependent reactions happen first and they make energy, and then the Calvin cycle uses that energy to build sugar. Stomata are little holes that let gases in and out. Basically plants always do this whenever there is light, and it is important because almost all life depends on the oxygen and food it makes.'
    },
    limits: {
      topic: 'Limits & continuity',
      notes: [
        'A limit is the value a function approaches as the input approaches a particular point.',
        'The epsilon-delta definition is the precise statement that for every epsilon greater than zero there is a delta greater than zero keeping outputs within epsilon of the limit.',
        'Continuity is the property that a function is defined at a point, its limit exists there, and the limit equals the function value.',
        'A removable discontinuity is a hole in the graph where the limit exists but the function value is missing or different.',
        'A jump discontinuity occurs when the left-hand limit and right-hand limit exist but are not equal.',
        'The squeeze theorem says a function trapped between two functions with the same limit must share that limit.',
        'An asymptote is a line that a graph approaches but does not necessarily touch.',
        'Infinite limits describe function values that grow without bound near a point.'
      ].join('\n'),
      explanation: 'A limit is what the function is heading towards as x gets close to some value, even if it never actually gets there. Continuity means you can draw the graph without lifting your pen. There are different kinds of discontinuity, like a hole in the graph or a jump where the two sides do not meet. The squeeze theorem is when a function is stuck between two others so its limit has to be the same. Asymptotes are lines the graph gets close to but does not touch.'
    },
    supply: {
      topic: 'Supply & demand',
      notes: [
        'Demand is the quantity of a good consumers are willing and able to buy at each price.',
        'Supply is the quantity of a good producers are willing and able to sell at each price.',
        'Equilibrium price is the price at which quantity demanded equals quantity supplied.',
        'A shortage occurs when quantity demanded exceeds quantity supplied at the current price.',
        'A surplus occurs when quantity supplied exceeds quantity demanded at the current price.',
        'Price elasticity of demand measures how strongly quantity demanded responds to a change in price.',
        'A substitute good is a product consumers can switch to when the price of the original rises.',
        'Ceteris paribus means holding all other factors constant while one variable changes.'
      ].join('\n'),
      explanation: 'Demand is how much people want to buy and supply is how much sellers want to sell. When the price goes up, demand goes down, and when price goes down, demand goes up. The equilibrium price is where the two curves cross. If the price is too low there is a shortage because everyone wants it, and if it is too high stuff just sits there. Elasticity is about how much people react to price changes.'
    }
  };

  function countWords(t) { return (t.trim().match(/\S+/g) || []).length; }
  function refreshCounts() {
    $('notesCount').textContent = countWords(notesEl.value) + ' words';
    $('expCount').textContent = countWords(expEl.value) + ' words';
  }
  notesEl.addEventListener('input', refreshCounts);
  expEl.addEventListener('input', refreshCounts);

  document.querySelectorAll('[data-sample]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var s = SAMPLES[btn.getAttribute('data-sample')];
      lastTopic = s.topic;
      notesEl.value = s.notes;
      expEl.value = s.explanation;
      refreshCounts();
      setStatus('Sample loaded: ' + s.topic + '. The explanation is a typical student attempt — with gaps. Hit “Find my gaps”.');
    });
  });

  $('notesFile').addEventListener('change', function (e) {
    var f = e.target.files[0];
    if (!f) return;
    f.text().then(function (t) { notesEl.value = t; refreshCounts(); setStatus('Loaded ' + f.name); });
  });

  function setStatus(msg) { $('status').textContent = msg; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function chips(el, items, cls, emptyText) {
    el.innerHTML = items.length
      ? items.map(function (c) { return '<span class="chip ' + cls + '">' + esc(c.term) + '</span>'; }).join('')
      : '<span class="chip chip-none">' + esc(emptyText) + '</span>';
  }

  function analyze() {
    if (countWords(notesEl.value) < 20) { setStatus('Add your source notes first (20+ words) — a sample above works too.'); return null; }
    if (countWords(expEl.value) < 15) { setStatus('Now teach it back: write your explanation (15+ words) before checking.'); return null; }
    var r = window.TeachBackEngine.analyze(notesEl.value, expEl.value);
    lastReport = r;
    $('report').hidden = false;
    $('scoreNum').textContent = r.score;
    $('scoreRing').style.borderColor = r.score >= 65 ? 'var(--teal)' : 'var(--coral)';
    $('verdict').textContent = r.verdict;
    $('reportMeta').textContent = 'Concept coverage ' + r.coverage + '% · ' + r.covered.length + ' of ' + r.concepts.length +
      ' key concepts covered · your explanation: ' + r.explanationWords + ' words · offline analysis, nothing left your browser.';
    chips($('coveredChips'), r.covered, 'chip-covered', 'Nothing covered yet');
    chips($('missingChips'), r.missing, 'chip-missing', 'Nothing skipped — full coverage');
    $('flagsList').innerHTML = r.flags.map(function (f) {
      return '<li><span class="flag-text">' + esc(f.text) + '</span><span class="flag-why">' + esc(f.why) + '</span></li>';
    }).join('');
    $('noFlags').hidden = r.flags.length > 0;
    $('questionsList').innerHTML = r.questions.map(function (q) {
      return '<li>' + esc(q.question) + (q.hint ? '<span class="hint">From your notes: ' + esc(q.hint) + '</span>' : '') + '</li>';
    }).join('');
    $('scaffoldList').innerHTML = (r.scaffold.length ? r.scaffold : ['No scaffold needed — you covered every key concept. Try teaching it faster, or to a younger student.'])
      .map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    $('aiBtn').disabled = false;
    setStatus('Gap report ready. Answer the questions, then teach it again and re-check.');
    saveAttempt(r);
    return r;
  }
  $('analyzeBtn').addEventListener('click', function () {
    if (analyze()) $('report').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  function saveAttempt(r) {
    try {
      var key = 'teachback-history';
      var hist = JSON.parse(localStorage.getItem(key) || '[]');
      hist.unshift({ when: new Date().toISOString(), topic: lastTopic || 'My notes', score: r.score, coverage: r.coverage });
      localStorage.setItem(key, JSON.stringify(hist.slice(0, 12)));
      renderHistory(hist);
    } catch (e) { /* private mode etc. — history is optional */ }
  }
  function renderHistory(hist) {
    if (!hist || !hist.length) return;
    $('historySection').hidden = false;
    $('historyList').innerHTML = hist.map(function (h) {
      return '<li><span>' + esc(h.topic) + ' · ' + esc(new Date(h.when).toLocaleString()) + '</span><strong>' + h.score + '/100 · ' + h.coverage + '% coverage</strong></li>';
    }).join('');
  }
  try { renderHistory(JSON.parse(localStorage.getItem('teachback-history') || '[]')); } catch (e) {}

  function reportMarkdown() {
    var r = lastReport; if (!r) return '';
    var lines = ['# TeachBack study report' + (lastTopic ? ' — ' + lastTopic : ''), '',
      '**Score: ' + r.score + '/100** — ' + r.verdict,
      'Concept coverage: ' + r.coverage + '% (' + r.covered.length + '/' + r.concepts.length + ')', '',
      '## Covered', r.covered.map(function (c) { return '- ' + c.term; }).join('\n') || '- (none)', '',
      '## Skipped — study list', r.missing.map(function (c) { return '- ' + c.term + (c.definition ? ' — ' + c.definition : ''); }).join('\n') || '- (none)', '',
      '## Flags', r.flags.map(function (f) { return '- ' + f.text + ' — ' + f.why; }).join('\n') || '- (none)', '',
      '## Questions to answer', r.questions.map(function (q, i) { return (i + 1) + '. ' + q.question; }).join('\n'), '',
      '## Rewrite scaffold', r.scaffold.map(function (s) { return '- ' + s; }).join('\n')];
    return lines.join('\n');
  }
  $('copyBtn').addEventListener('click', function () {
    navigator.clipboard.writeText(reportMarkdown()).then(function () { setStatus('Study report copied.'); });
  });
  $('downloadBtn').addEventListener('click', function () {
    var blob = new Blob([reportMarkdown()], { type: 'text/markdown' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'teachback-report.md'; a.click();
    URL.revokeObjectURL(a.href);
  });

  /* ---- Optional AI grading (Pollinations free tier or BYOK) ---- */
  var settings = {};
  try { settings = JSON.parse(localStorage.getItem('teachback-ai') || '{}'); } catch (e) {}
  $('settingsBtn').addEventListener('click', function () {
    $('aiBase').value = settings.base || ''; $('aiModel').value = settings.model || ''; $('aiKey').value = settings.key || '';
    $('settingsDialog').showModal();
  });
  $('settingsSave').addEventListener('click', function () {
    settings = { base: $('aiBase').value.trim(), model: $('aiModel').value.trim(), key: $('aiKey').value.trim() };
    try { localStorage.setItem('teachback-ai', JSON.stringify(settings)); } catch (e) {}
    setStatus(settings.key ? 'AI settings saved (your key stays in this browser).' : 'Using the free Pollinations tier.');
  });

  function aiPrompt() {
    return 'You are a strict but kind tutor using the Feynman technique. Compare the student explanation against the source notes. Reply in plain text with exactly these sections: GRADE (one line: score out of 100 and why), CORRECT (what the student got right), WRONG OR MISLEADING (quote the phrase, then the correction), MISSING (key ideas from the notes the student skipped), ONE QUESTION (the single best follow-up question). Be specific and brief.\n\nSOURCE NOTES:\n' +
      notesEl.value.slice(0, 4000) + '\n\nSTUDENT EXPLANATION:\n' + expEl.value.slice(0, 3000);
  }

  $('aiBtn').addEventListener('click', function () {
    var btn = $('aiBtn');
    btn.disabled = true;
    setStatus('Asking AI to grade…');
    var done = function (text, meta) {
      $('aiCard').hidden = false;
      $('aiMeta').textContent = meta;
      $('aiBody').textContent = text;
      $('aiCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
      btn.disabled = false;
    };
    var fail = function (msg) {
      setStatus(msg + ' The offline gap report above still stands.');
      btn.disabled = false;
    };
    if (settings.key && settings.base) {
      fetch(settings.base.replace(/\/$/, '') + '/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + settings.key },
        body: JSON.stringify({ model: settings.model || 'gpt-4o-mini', temperature: 0.3, messages: [{ role: 'user', content: aiPrompt() }] })
      }).then(function (res) { if (!res.ok) throw new Error('HTTP ' + res.status); return res.json(); })
        .then(function (j) { done(j.choices[0].message.content, 'Graded by your own API key (' + (settings.model || 'gpt-4o-mini') + ').'); })
        .catch(function (e) { fail('AI grading failed (' + e.message + ').'); });
    } else {
      fetch('https://text.pollinations.ai/' + encodeURIComponent(aiPrompt()) + '?model=openai')
        .then(function (res) {
          if (res.status === 402 || res.status === 429) throw new Error('free tier limit reached, try again later or add your own key in AI settings');
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.text();
        })
        .then(function (t) { done(t, 'Graded by the Pollinations free text API (no key). AI can be wrong — check it against your notes.'); })
        .catch(function (e) { fail('AI grading unavailable: ' + e.message + '.'); });
    }
  });

  /* Demo / screenshot hooks: ?demo=photosynthesis loads + analyzes;
     ?shot=<elementId> scrolls there after analysis. */
  var params = new URLSearchParams(location.search);
  if (params.get('demo') && SAMPLES[params.get('demo')]) {
    var s = SAMPLES[params.get('demo')];
    lastTopic = s.topic; notesEl.value = s.notes; expEl.value = s.explanation;
    refreshCounts(); analyze();
    var shot = params.get('shot');
    if (shot && $(shot)) setTimeout(function () { $(shot).scrollIntoView(); }, 60);
  }
  refreshCounts();
})();
