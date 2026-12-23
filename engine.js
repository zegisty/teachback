/* TeachBack engine — pure, dependency-free analysis.
   Compares a student's own explanation against their source notes:
   which key concepts were covered, which were skipped, where the wording
   is vague or possibly wrong, and what to ask next (Socratic prompts).
   Runs in the browser and in Node tests (UMD-ish export at the bottom). */
(function (root) {
  'use strict';

  var STOP = {};
  ('a an the and or but if then else when while of at by for with about into through after over between out against during without before under around among is are was were be been being have has had do does did will would shall should can could may might must i you he she it we they this that these those as to from in on not no so than too very just also more most other some such only own same s t don should now what which who whom how all any both each few many much because until per via etc e.g i.e one two first second used use using make made get gets like way ways thing things part parts example examples')
    .split(' ').forEach(function (w) { STOP[w] = true; });

  var VAGUE = ['stuff', 'things', 'thing', 'somehow', 'basically', 'kind of', 'sort of', 'a lot', 'lots', 'many things', 'whatever', 'etc', 'some way', 'in some way', 'it helps', 'important', 'good', 'bad'];
  var ABSOLUTES = ['always', 'never', 'all', 'none', 'every', 'impossible', 'exactly', 'only'];
  var NEGATORS = ['not', 'never', 'no', "n't", 'without', 'cannot', "can't", 'doesnt', "doesn't", 'isnt', "isn't", 'arent', "aren't"];

  function stem(w) {
    w = w.toLowerCase().replace(/[^a-z0-9-]/g, '');
    if (w.length > 5 && /ies$/.test(w)) w = w.slice(0, -3) + 'y';
    else if (w.length > 4 && /(ses|xes|zes|ches|shes)$/.test(w)) w = w.slice(0, -2);
    else if (w.length > 3 && /s$/.test(w) && !/ss$/.test(w)) w = w.slice(0, -1);
    if (w.length > 6 && /ing$/.test(w)) w = w.slice(0, -3);
    else if (w.length > 5 && /ed$/.test(w)) w = w.slice(0, -2);
    if (w.length > 5 && /e$/.test(w)) w = w.slice(0, -1);
    return w;
  }

  function words(text) {
    return (String(text || '').toLowerCase().match(/[a-z][a-z0-9'-]*/g) || []);
  }

  function sentences(text) {
    return String(text || '')
      .replace(/\s+/g, ' ')
      .split(/(?<=[.!?])\s+/)
      .map(function (s) { return s.trim(); })
      .filter(function (s) { return s.length > 12; });
  }

  /* Concepts the notes say matter: defined terms first ("X is …",
     "X refers to …", "X: …"), then repeated content bigrams/unigrams. */
  function extractConcepts(notes, limit) {
    limit = limit || 14;
    var found = {}; // stemKey -> {term, definition, weight}
    function add(term, definition, weight) {
      term = term.trim().replace(/\s+/g, ' ').replace(/^(?:The|A|An)\s+/i, '');
      if (term.length < 3 || term.length > 48) return;
      var key = term.toLowerCase().split(' ').map(stem).join(' ');
      if (!key || STOP[term.toLowerCase()]) return;
      if (!found[key] || found[key].weight < weight) {
        found[key] = { term: term, definition: definition || (found[key] && found[key].definition) || '', weight: weight };
      } else if (definition && !found[key].definition) {
        found[key].definition = definition;
      }
    }

    sentences(notes).forEach(function (s) {
      var m = s.match(/^([A-Z][A-Za-z0-9' -]{2,44}?)\s+(?:is|are|refers to|means|describes|occurs when|happens when)\s+(.+)$/);
      if (m && m[1].split(' ').length <= 5) add(m[1], s, 5);
      var m2 = s.match(/^([A-Z][A-Za-z0-9' -]{2,44}?):\s+(.+)$/);
      if (m2 && m2[1].split(' ').length <= 5) add(m2[1], s, 5);
      var m3 = s.match(/\bcalled\s+(?:the\s+)?([a-z][a-z0-9' -]{2,40}?)(?:[.,;]|$)/i);
      if (m3 && m3[1].split(' ').length <= 4) add(m3[1], s, 4);
    });

    // Repeated bigrams (both content words) and strong unigrams.
    var ws = words(notes);
    var uni = {}, bi = {};
    ws.forEach(function (w, i) {
      if (STOP[w] || w.length < 4) return;
      uni[stem(w)] = uni[stem(w)] || { term: w, n: 0 };
      uni[stem(w)].n++;
      var next = ws[i + 1];
      if (next && !STOP[next] && next.length >= 3) {
        var k = stem(w) + ' ' + stem(next);
        bi[k] = bi[k] || { term: w + ' ' + next, n: 0 };
        bi[k].n++;
      }
    });
    Object.keys(bi).forEach(function (k) { if (bi[k].n >= 2) add(bi[k].term, '', 2 + Math.min(2, bi[k].n - 1)); });
    Object.keys(uni).forEach(function (k) { if (uni[k].n >= 3) add(uni[k].term, '', 1 + Math.min(2, uni[k].n - 2)); });

    // Drop unigrams already inside a heavier multi-word concept.
    var list = Object.keys(found).map(function (k) { return found[k]; });
    list = list.filter(function (c) {
      if (c.term.indexOf(' ') > -1) return true;
      return !list.some(function (o) {
        return o !== c && o.weight >= c.weight && (' ' + o.term.toLowerCase().replace(/-/g, ' ') + ' ').indexOf(' ' + c.term.toLowerCase() + ' ') > -1;
      });
    });
    list.sort(function (a, b) { return b.weight - a.weight || a.term.localeCompare(b.term); });
    return list.slice(0, limit);
  }

  function conceptMentioned(term, explanationStems, explanationText) {
    var parts = term.toLowerCase().split(' ').map(stem).filter(function (p) { return !STOP[p]; });
    if (!parts.length) return false;
    if (parts.length === 1) return !!explanationStems[parts[0]];
    // Multi-word: all parts present counts (students paraphrase word order).
    return parts.every(function (p) { return !!explanationStems[p]; });
  }

  function findFlags(explanation, concepts) {
    var flags = [];
    var lower = ' ' + String(explanation || '').toLowerCase() + ' ';
    VAGUE.forEach(function (v) {
      if (lower.indexOf(' ' + v + ' ') > -1 || lower.indexOf(' ' + v + ',') > -1) {
        flags.push({ type: 'vague', text: '"' + v + '"', why: 'Vague wording hides whether you actually know the mechanism. Name the specific thing instead.' });
      }
    });
    sentences(explanation).forEach(function (s) {
      var sw = words(s);
      ABSOLUTES.forEach(function (a) {
        if (sw.indexOf(a) > -1) {
          flags.push({ type: 'absolute', text: s, why: 'Absolute claim ("' + a + '") — check the notes for exceptions or conditions before you trust this sentence.' });
        }
      });
      // Negation close to a key concept: possible misconception, verify.
      concepts.forEach(function (c) {
        var head = stem(c.term.toLowerCase().split(' ')[0]);
        sw.forEach(function (w, i) {
          if (stem(w) === head) {
            var window_ = sw.slice(Math.max(0, i - 4), i + 5);
            if (window_.some(function (x) { return NEGATORS.indexOf(x) > -1; })) {
              flags.push({ type: 'check', text: s, why: 'You negate something near "' + c.term + '". Compare this sentence with the notes — negations are where misconceptions hide.' });
            }
          }
        });
      });
    });
    // De-dupe by type+text, cap at 6.
    var seen = {}, out = [];
    flags.forEach(function (f) {
      var k = f.type + '|' + f.text;
      if (!seen[k]) { seen[k] = true; out.push(f); }
    });
    return out.slice(0, 6);
  }

  var QUESTION_TEMPLATES = [
    function (c) { return 'You never mentioned "' + c.term + '". In one sentence, what is it and why does it matter here?'; },
    function (c) { return 'Where does "' + c.term + '" fit in the chain — what causes it, and what does it cause?'; },
    function (c) { return 'Give a concrete example of "' + c.term + '" that is not copied from the notes.'; },
    function (c) { return 'If "' + c.term + '" were removed or reversed, what would break?'; },
    function (c) { return 'How would you explain "' + c.term + '" to a 12-year-old without using the word itself?'; }
  ];

  function analyze(notes, explanation) {
    var concepts = extractConcepts(notes);
    var expStems = {};
    words(explanation).forEach(function (w) { expStems[stem(w)] = true; });

    var covered = [], missing = [];
    concepts.forEach(function (c) {
      (conceptMentioned(c.term, expStems) ? covered : missing).push(c);
    });

    var totalWeight = concepts.reduce(function (a, c) { return a + c.weight; }, 0) || 1;
    var coveredWeight = covered.reduce(function (a, c) { return a + c.weight; }, 0);
    var coverage = Math.round(100 * coveredWeight / totalWeight);

    var expWords = words(explanation).length;
    var flags = findFlags(explanation, concepts);
    // Score: coverage dominates; very short explanations and many flags cost a little.
    var lengthFactor = expWords >= 60 ? 1 : (0.55 + 0.45 * (expWords / 60));
    var score = Math.max(0, Math.min(100, Math.round(coverage * lengthFactor - flags.length * 2)));

    var verdict = score >= 85 ? 'Exam-ready. You can teach this.'
      : score >= 65 ? 'Solid, with real gaps. Close them and re-teach.'
      : score >= 40 ? 'Half-known. The missing concepts below are the study list.'
      : 'Not yet. Re-read the notes, then teach it back again.';

    var questions = missing.slice(0, 5).map(function (c, i) {
      return { concept: c.term, question: QUESTION_TEMPLATES[i % QUESTION_TEMPLATES.length](c), hint: c.definition || '' };
    });
    if (!questions.length && covered.length) {
      questions.push({ concept: covered[0].term, question: 'You covered everything. Now the hard one: what is the most common way students get "' + covered[0].term + '" wrong?', hint: covered[0].definition || '' });
    }

    // Rewrite scaffold: sentence starters for each missing concept.
    var scaffold = missing.slice(0, 5).map(function (c) {
      return c.term + ' is … / It matters because … / For example, …';
    });

    return {
      concepts: concepts, covered: covered, missing: missing,
      coverage: coverage, score: score, verdict: verdict,
      flags: flags, questions: questions, scaffold: scaffold,
      explanationWords: expWords
    };
  }

  var api = { analyze: analyze, extractConcepts: extractConcepts, stem: stem, sentences: sentences };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.TeachBackEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
