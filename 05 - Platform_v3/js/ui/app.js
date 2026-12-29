import { SUBJECTS, SUBJECT_MAP } from '../data/subjects.js';
import { EXAM_PAPERS } from '../data/papers.js';
import { getAllQuestions, generateExam } from '../engine/exam-generator.js';
import { gradeExam } from '../engine/grader.js';
import {
  getSettings, saveSettings, getAttempts, saveAttempt,
  recordSeenIds, getActiveExam, saveActiveExam, clearActiveExam,
  exportAllData, resetAllUserData
} from '../engine/storage.js';
import { esc, renderQuestionBody, bindDrawingCanvas } from './components.js';

const APP = {
  route: 'examni',
  settings: getSettings(),
  cfg: {
    subjectId: 'islamic_arabic',
    mode: 'wzr', // tmh | wzr | comprehensive | by_chapter | by_topic | smart_random
    paperId: '',
    chapters: [],
    topic: '',
    originFilter: 'all',
    count: 10,
    timed: true,
    durationMin: 45,
  },
  activeExam: getActiveExam(),
  examTimer: null,
  lastResult: null,
  selfScores: {},
  bankFilter: { subjectId: 'all', origin: 'all', query: '' },
};

// -------------------- التهيئة والمظهر --------------------
function applySettings() {
  document.documentElement.classList.toggle('dark', APP.settings.theme === 'dark');
  document.documentElement.style.setProperty('--exam-font-scale', String(APP.settings.examFontScale || 1));
  const tBtn = document.getElementById('theme-toggle');
  if (tBtn) tBtn.textContent = APP.settings.theme === 'dark' ? '☀️' : '🌙';
}

function showToast(msg, type = 'info') {
  const box = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type} fade-in`;
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

function navigate(route) {
  APP.route = route;
  document.body.classList.toggle('exam-focus-mode', route === 'examni' && !!APP.activeExam);
  document.querySelectorAll('[data-route]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.route === route);
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
  render();
}

function formatSec(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function startExamClockIfNeeded() {
  if (APP.examTimer) clearInterval(APP.examTimer);
  if (!APP.activeExam || !APP.activeExam.exam.timed) return;
  APP.examTimer = setInterval(() => {
    if (!APP.activeExam) { clearInterval(APP.examTimer); return; }
    if (APP.activeExam.secondsLeft > 0) {
      APP.activeExam.secondsLeft--;
      saveActiveExam(APP.activeExam);
      const pill = document.getElementById('exam-timer-pill');
      if (pill) {
        pill.textContent = formatSec(APP.activeExam.secondsLeft);
        pill.classList.toggle('urgent', APP.activeExam.secondsLeft < 180);
      }
    } else {
      clearInterval(APP.examTimer);
      finishExam(true);
    }
  }, 1000);
}

// -------------------- الموجه الرئيسي للعرض --------------------
function render() {
  const main = document.getElementById('app-main');
  document.body.classList.toggle('exam-focus-mode', APP.route === 'examni' && !!APP.activeExam);

  if (APP.route === 'examni') return renderExamni(main);
  if (APP.route === 'home') return renderHome(main);
  if (APP.route === 'subjects') return renderSubjectsAndPapers(main);
  if (APP.route === 'bank') return renderBank(main);
  if (APP.route === 'stats') return renderStats(main);
  if (APP.route === 'settings') return renderSettings(main);
}

// -------------------- 1. قسم امتحني (85% من المنصة) --------------------
function renderExamni(root) {
  if (APP.activeExam) return renderExamRunner(root);
  if (APP.lastResult) return renderExamResult(root);

  const c = APP.cfg;
  const isMerged = c.subjectId === 'islamic_arabic';
  const subj = isMerged ? null : SUBJECT_MAP[c.subjectId];
  const papersForSubj = isMerged
    ? EXAM_PAPERS.filter(p => p.subjectId === 'islamic' || p.subjectId === 'arabic')
    : EXAM_PAPERS.filter(p => p.subjectId === c.subjectId);

  const allSubjQs = getAllQuestions().filter(q =>
    isMerged ? (q.subjectId === 'islamic' || q.subjectId === 'arabic') : q.subjectId === c.subjectId
  );
  const topics = Array.from(new Set(allSubjQs.map(q => q.topic).filter(Boolean)));
  const selectedPaper = c.paperId ? EXAM_PAPERS.find(p => p.id === c.paperId) : null;

  const modes = [
    ['wzr', 'امتحان وزاري', 'محاكاة الدور الأول الوزاري'],
    ['tmh', 'امتحان تمهيدي', 'محاكاة التمهيدي للخارجي'],
    ['comprehensive', 'امتحان شامل', 'أسئلة متنوعة من كل المادة'],
    ['by_chapter', 'حسب الفصل', 'تحديد فصول/وحدات معينة'],
    ['by_topic', 'حسب الموضوع', 'التدريب على موضوع محدد'],
    ['smart_random', 'عشوائي ذكي', 'توزيع مدروس دون تكرار'],
  ];

  root.innerHTML = `
    <div class="grid fade-in" style="gap:18px;">
      <section class="card" style="background:linear-gradient(135deg, var(--primary-soft), var(--accent-soft));">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">
          <div>
            <span class="badge badge-official">المحور الرئيسي — 85% من المنصة</span>
            <h1 style="margin:6px 0 4px;font-size:1.45rem;font-weight:900;">قسم امتحني — النظام العراقي التخصصي</h1>
            <p class="muted" style="margin:0;">لكل مادة نظامها الخاص في عرض الأسئلة (الآيات، الإنشاء، المعادلات، المسائل، الرسم، الخرائط، الإنجليزي LTR) وسلّم تصحيحها.</p>
          </div>
          <div class="badge badge-neutral">${getAllQuestions().length} سؤالاً • 24 ورقة موثقة</div>
        </div>
      </section>

      <div class="grid" style="grid-template-columns:1fr;gap:16px;">
        <section class="card">
          <h2 style="margin:0 0 12px;font-size:1.05rem;font-weight:800;">1. اختر المادة الامتحانية</h2>
          <div class="grid grid-3" style="gap:10px;">
            <button type="button" class="option-btn ${isMerged ? 'selected' : ''}" data-pick-subj="islamic_arabic">
              <span><strong>الإسلامية + العربية (مدمج)</strong><br/><small class="muted">25 إسلامية + 75 عربية = 100</small></span>
              <span class="badge badge-official">مشترك</span>
            </button>
            ${SUBJECTS.map(s => `
              <button type="button" class="option-btn ${c.subjectId === s.id ? 'selected' : ''}" data-pick-subj="${s.id}">
                <span><strong>${esc(s.name)}</strong><br/><small class="muted">${s.chapters.length} فصول/وحدات</small></span>
                <span style="width:10px;height:10px;border-radius:999px;background:${s.color};flex-shrink:0;"></span>
              </button>
            `).join('')}
          </div>

          <div class="divider"></div>

          <h2 style="margin:0 0 12px;font-size:1.05rem;font-weight:800;">2. اختر نوع الامتحان</h2>
          <div class="grid grid-3" style="gap:10px;">
            ${modes.map(([k, title, sub]) => `
              <button type="button" class="option-btn ${c.mode === k ? 'selected' : ''}" data-pick-mode="${k}">
                <span><strong>${title}</strong><br/><small class="muted">${sub}</small></span>
              </button>
            `).join('')}
          </div>

          ${c.mode === 'by_chapter' && subj ? `
            <div class="divider"></div>
            <h3 style="margin:0 0 10px;font-size:0.95rem;font-weight:800;">اختر الفصول المطلوبة:</h3>
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              ${subj.chapters.map((ch, idx) => {
                const num = idx + 1;
                const on = c.chapters.includes(num);
                return `<button type="button" class="btn btn-sm ${on ? 'btn-primary' : 'btn-outline'}" data-toggle-ch="${num}">ف${num}: ${esc(ch)}</button>`;
              }).join('')}
            </div>
          ` : ''}

          ${c.mode === 'by_topic' ? `
            <div class="divider"></div>
            <label style="display:block;font-weight:700;font-size:0.9rem;margin-bottom:6px;">اختر الموضوع:</label>
            <select id="cfg-topic" class="input">
              <option value="">-- جميع الموضوعات --</option>
              ${topics.map(t => `<option value="${esc(t)}" ${c.topic === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}
            </select>
          ` : ''}

          <div class="divider"></div>

          <div class="grid grid-3" style="gap:12px;">
            <div>
              <label style="display:block;font-weight:700;font-size:0.84rem;margin-bottom:6px;">ورقة امتحانية محددة (اختياري)</label>
              <select id="cfg-paper" class="input">
                <option value="">توليد ذكي من أوراق المادة</option>
                ${papersForSubj.map(p => `<option value="${p.id}" ${c.paperId === p.id ? 'selected' : ''}>${p.year} — ${esc(p.round)} (${p.coverageStatus === 'official' || p.coverageStatus === 'verified_excerpt' ? 'مقتطف موثق' : 'نمط قياسي'})</option>`).join('')}
              </select>
            </div>
            <div>
              <label style="display:block;font-weight:700;font-size:0.84rem;margin-bottom:6px;">مصدر الأسئلة</label>
              <select id="cfg-origin" class="input">
                <option value="all" ${c.originFilter === 'all' ? 'selected' : ''}>الكل (رسمي موثق + تدريبي مشتق)</option>
                <option value="official" ${c.originFilter === 'official' ? 'selected' : ''}>الأسئلة الرسمية الموثقة فقط</option>
                <option value="derivative" ${c.originFilter === 'derivative' ? 'selected' : ''}>الأسئلة التدريبية المشتقة فقط</option>
              </select>
            </div>
            <div>
              <label style="display:block;font-weight:700;font-size:0.84rem;margin-bottom:6px;">عدد الأسئلة (${c.count})</label>
              <input id="cfg-count" type="range" min="3" max="20" value="${c.count}" style="width:100%;accent-color:var(--primary);" />
            </div>
          </div>

          ${selectedPaper ? `
            <div class="card" style="margin-top:12px;background:var(--surface-alt);padding:12px;">
              <div style="display:flex;gap:8px;align-items:center;margin-bottom:4px;">
                <span class="badge ${selectedPaper.coverageStatus === 'verified_excerpt' ? 'badge-official' : 'badge-gap'}">
                  ${selectedPaper.coverageStatus === 'verified_excerpt' ? 'مصدر موثق' : 'توضيح الأرشيف المصوّر'}
                </span>
                <strong style="font-size:0.86rem;">${esc(selectedPaper.source)}</strong>
              </div>
              <p class="muted" style="margin:0;font-size:0.8rem;">${esc(selectedPaper.coverageNote)}</p>
            </div>
          ` : ''}

          <div class="divider"></div>

          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">
            <label style="display:flex;align-items:center;gap:8px;font-weight:700;font-size:0.88rem;">
              <input id="cfg-timed" type="checkbox" ${c.timed ? 'checked' : ''} />
              <span>تفعيل مؤقت الامتحان (${c.durationMin} دقيقة)</span>
            </label>
            <button id="btn-start-exam" class="btn btn-primary" style="padding:12px 26px;font-size:0.96rem;">بدء الامتحان الآن</button>
          </div>
        </section>

        <!-- بطاقة طبيعة المادة المختارة -->
        <section class="card" style="background:var(--paper);">
          <h3 style="margin:0 0 8px;font-size:0.98rem;font-weight:800;">
            ${isMerged ? 'طبيعة الورقة المدمجة (الإسلامية + العربية)' : `طبيعة امتحان ${esc(subj.name)} وتوزيع الدرجات`}
          </h3>
          <p class="muted" style="margin:0 0 10px;">
            ${isMerged ? 'تُمتحن التربية الإسلامية واللغة العربية في ورقة واحدة: 25 درجة للإسلامية (آيات + حديث + معاني + دروس) و75 درجة للعربية (قواعد + أدب + إملاء + إنشاء)، ويُحسب لكل جزء درجته المستقلة.' : esc(subj.examNature)}
          </p>
          ${!isMerged && subj.pattern?.[c.mode === 'tmh' ? 'tmh' : 'wzr'] ? `
            <div class="grid grid-2" style="gap:8px;">
              ${subj.pattern[c.mode === 'tmh' ? 'tmh' : 'wzr'].sections.map(sec => `
                <div style="display:flex;justify-content:space-between;padding:8px 12px;border-radius:10px;background:var(--surface);border:1px solid var(--border);font-size:0.84rem;">
                  <span>${esc(sec.name)}</span>
                  <strong style="color:var(--primary);">${sec.marks} درجة</strong>
                </div>
              `).join('')}
            </div>
          ` : ''}
        </section>
      </div>
    </div>
  `;

  root.querySelectorAll('[data-pick-subj]').forEach(btn => {
    btn.addEventListener('click', () => {
      APP.cfg.subjectId = btn.dataset.pickSubj;
      APP.cfg.paperId = '';
      APP.cfg.chapters = [];
      APP.cfg.topic = '';
      render();
    });
  });

  root.querySelectorAll('[data-pick-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      APP.cfg.mode = btn.dataset.pickMode;
      render();
    });
  });

  root.querySelectorAll('[data-toggle-ch]').forEach(btn => {
    btn.addEventListener('click', () => {
      const n = Number(btn.dataset.toggleCh);
      const idx = APP.cfg.chapters.indexOf(n);
      if (idx >= 0) APP.cfg.chapters.splice(idx, 1);
      else APP.cfg.chapters.push(n);
      render();
    });
  });

  document.getElementById('cfg-topic')?.addEventListener('change', e => { APP.cfg.topic = e.target.value; });
  document.getElementById('cfg-paper')?.addEventListener('change', e => { APP.cfg.paperId = e.target.value; render(); });
  document.getElementById('cfg-origin')?.addEventListener('change', e => { APP.cfg.originFilter = e.target.value; });
  document.getElementById('cfg-count')?.addEventListener('input', e => {
    APP.cfg.count = Number(e.target.value);
    e.target.previousElementSibling.textContent = `عدد الأسئلة (${APP.cfg.count})`;
  });
  document.getElementById('cfg-timed')?.addEventListener('change', e => { APP.cfg.timed = e.target.checked; });

  document.getElementById('btn-start-exam')?.addEventListener('click', () => {
    try {
      const exam = generateExam(APP.cfg);
      APP.activeExam = {
        exam,
        idx: 0,
        answers: {},
        flagged: {},
        secondsLeft: exam.timed ? exam.durationMin * 60 : 0,
      };
      APP.lastResult = null;
      APP.selfScores = {};
      saveActiveExam(APP.activeExam);
      startExamClockIfNeeded();
      render();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

// -------------------- واجهة أداء الامتحان المستقلة (خالية من المشتتات) --------------------
function renderExamRunner(root) {
  const st = APP.activeExam;
  const qs = st.exam.questions;
  const q = qs[st.idx];
  const resp = st.answers[q.id];

  root.innerHTML = `
    <div class="fade-in">
      <div class="exam-topbar">
        <div>
          <strong style="font-size:0.95rem;">${esc(st.exam.subjectName)}</strong>
          <div class="muted" style="font-size:0.78rem;">السؤال ${st.idx + 1} من ${qs.length} • يتم حفظ إجاباتك تلقائياً</div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          ${st.exam.timed ? `<div id="exam-timer-pill" class="timer-pill ${st.secondsLeft < 180 ? 'urgent' : ''}">${formatSec(st.secondsLeft)}</div>` : ''}
          <button id="btn-exit-exam" class="btn btn-outline btn-sm">خروج مؤقت</button>
          <button id="btn-submit-exam" class="btn btn-primary btn-sm">تسليم الامتحان</button>
        </div>
      </div>

      <div class="q-nav-grid">
        ${qs.map((item, i) => {
          const r = st.answers[item.id];
          const answered = typeof r === 'string' ? r.trim().length > 0 : !!(r && (r.finalAnswer?.trim() || r.steps?.trim() || r.hasDrawing || r.checkedLabels?.length || r.text?.trim()));
          const cls = i === st.idx ? 'current' : st.flagged[item.id] ? 'flagged' : answered ? 'answered' : '';
          return `<button type="button" class="q-pill ${cls}" data-jump-q="${i}">${i + 1}</button>`;
        }).join('')}
      </div>

      <div class="card-paper">
        ${renderQuestionBody(q, resp)}
        <div class="divider"></div>
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">
          <button id="btn-flag-q" class="btn btn-outline btn-sm">${st.flagged[q.id] ? '★ محدد للمراجعة' : '☆ تحديد للمراجعة'}</button>
          <div style="display:flex;gap:8px;">
            <button id="btn-prev-q" class="btn btn-outline" ${st.idx === 0 ? 'disabled' : ''}>السابق</button>
            ${st.idx < qs.length - 1
              ? `<button id="btn-next-q" class="btn btn-primary">التالي</button>`
              : `<button id="btn-finish-bottom" class="btn btn-primary">إنهاء وتسليم الامتحان</button>`
            }
          </div>
        </div>
      </div>
    </div>
  `;

  // ربط أحداث الإجابة وحفظها فوراً
  root.querySelectorAll('[data-opt-idx]').forEach(btn => {
    btn.addEventListener('click', () => {
      st.answers[q.id] = q.options[Number(btn.dataset.optIdx)];
      saveActiveExam(st);
      render();
    });
  });

  document.getElementById('q-text-input')?.addEventListener('input', e => {
    st.answers[q.id] = e.target.value;
    saveActiveExam(st);
  });
  document.getElementById('q-essay-input')?.addEventListener('input', e => {
    st.answers[q.id] = e.target.value;
    saveActiveExam(st);
  });

  const saveProblem = () => {
    st.answers[q.id] = {
      steps: document.getElementById('q-steps-input')?.value || '',
      finalAnswer: document.getElementById('q-final-input')?.value || '',
    };
    saveActiveExam(st);
  };
  document.getElementById('q-steps-input')?.addEventListener('input', saveProblem);
  document.getElementById('q-final-input')?.addEventListener('input', saveProblem);

  if (q.qType === 'drawing') {
    const saveDraw = (patch = {}) => {
      const prev = (typeof st.answers[q.id] === 'object' && st.answers[q.id]) || {};
      const checkedLabels = Array.from(root.querySelectorAll('.draw-lbl-chk:checked')).map(c => c.value);
      const text = document.getElementById('q-draw-note')?.value || '';
      st.answers[q.id] = { ...prev, ...patch, checkedLabels, text };
      saveActiveExam(st);
    };
    bindDrawingCanvas(st.answers[q.id], saveDraw);
    root.querySelectorAll('.draw-lbl-chk').forEach(el => el.addEventListener('change', () => saveDraw()));
    document.getElementById('q-draw-note')?.addEventListener('input', () => saveDraw());
  }

  if (q.qType === 'map') {
    const saveMap = () => {
      const checkedLabels = Array.from(root.querySelectorAll('.map-lbl-chk:checked')).map(c => c.value);
      const text = document.getElementById('q-map-text')?.value || '';
      st.answers[q.id] = { checkedLabels, text };
      saveActiveExam(st);
    };
    root.querySelectorAll('.map-lbl-chk').forEach(el => el.addEventListener('change', saveMap));
    document.getElementById('q-map-text')?.addEventListener('input', saveMap);
  }

  root.querySelectorAll('[data-jump-q]').forEach(btn => {
    btn.addEventListener('click', () => { st.idx = Number(btn.dataset.jumpQ); saveActiveExam(st); render(); });
  });
  document.getElementById('btn-flag-q')?.addEventListener('click', () => {
    st.flagged[q.id] = !st.flagged[q.id];
    saveActiveExam(st);
    render();
  });
  document.getElementById('btn-prev-q')?.addEventListener('click', () => { if (st.idx > 0) { st.idx--; saveActiveExam(st); render(); } });
  document.getElementById('btn-next-q')?.addEventListener('click', () => { if (st.idx < qs.length - 1) { st.idx++; saveActiveExam(st); render(); } });
  document.getElementById('btn-exit-exam')?.addEventListener('click', () => {
    if (confirm('هل تريد إيقاف الامتحان مؤقتاً والعودة لاحقاً؟ ستبقى إجاباتك محفوظة.')) {
      navigate('home');
    }
  });
  document.getElementById('btn-submit-exam')?.addEventListener('click', () => finishExam(false));
  document.getElementById('btn-finish-bottom')?.addEventListener('click', () => finishExam(false));
}

function finishExam(autoTimeout) {
  const st = APP.activeExam;
  if (!st) return;
  if (!autoTimeout && !confirm('هل أنت متأكد من تسليم الامتحان وإنهائه؟')) return;
  if (APP.examTimer) clearInterval(APP.examTimer);

  const result = gradeExam(st.exam, st.answers, APP.selfScores);
  recordSeenIds(st.exam.questions.map(q => q.id));
  saveAttempt({
    id: result.id,
    subjectId: result.subjectId,
    subjectName: result.subjectName,
    mode: result.mode,
    isMerged: result.isMerged,
    totalEarned: result.totalEarned,
    totalMax: result.totalMax,
    percentage: result.percentage,
    islamicScore: result.islamicScore,
    arabicScore: result.arabicScore,
    weakTopics: result.weakTopics,
    submittedAt: result.submittedAt,
  });

  APP.lastResult = { exam: st.exam, answers: st.answers, result };
  APP.activeExam = null;
  clearActiveExam();
  render();
  showToast('تم تسليم الامتحان وتصحيح الأسئلة الموضوعية', 'success');
}

function renderExamResult(root) {
  const { exam, answers, result } = APP.lastResult;

  root.innerHTML = `
    <div class="grid fade-in" style="gap:16px;">
      <section class="card" style="text-align:center;">
        <div style="font-size:2.4rem;">${result.percentage >= 50 ? '🎓' : '📘'}</div>
        <h1 style="margin:6px 0;font-size:1.6rem;font-weight:900;">النتيجة: ${result.totalEarned} / ${result.totalMax} (${result.percentage}%)</h1>
        <p class="muted" style="margin:0 0 12px;">${esc(result.subjectName)}</p>

        ${result.isMerged ? `
          <div class="grid grid-2" style="max-width:460px;margin:0 auto 14px;">
            <div class="card" style="background:var(--primary-soft);padding:12px;">
              <div class="muted">التربية الإسلامية</div>
              <strong style="font-size:1.2rem;color:var(--primary);">${result.islamicScore.earned} / ${result.islamicScore.max}</strong>
            </div>
            <div class="card" style="background:var(--warning-soft);padding:12px;">
              <div class="muted">اللغة العربية</div>
              <strong style="font-size:1.2rem;color:var(--warning);">${result.arabicScore.earned} / ${result.arabicScore.max}</strong>
            </div>
          </div>
        ` : ''}

        <div class="grid grid-4" style="max-width:600px;margin:0 auto 14px;">
          <div class="card" style="padding:10px;"><strong style="color:var(--success);">${result.correctCount}</strong><div class="muted">صحيحة</div></div>
          <div class="card" style="padding:10px;"><strong style="color:var(--danger);">${result.wrongCount}</strong><div class="muted">خاطئة/ناقصة</div></div>
          <div class="card" style="padding:10px;"><strong style="color:var(--muted);">${result.skippedCount}</strong><div class="muted">متروكة</div></div>
          <div class="card" style="padding:10px;"><strong style="color:var(--accent);">${result.pendingReviewCount}</strong><div class="muted">بانتظار التقييم</div></div>
        </div>

        ${result.weakTopics.length ? `
          <div style="margin-bottom:14px;">
            <span class="badge badge-gap">موضوعات تحتاج إلى مراجعة: ${result.weakTopics.map(esc).join(' • ')}</span>
          </div>
        ` : ''}

        <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
          <button id="btn-retake-exam" class="btn btn-primary">إعادة امتحان جديد</button>
          <button id="btn-back-setup" class="btn btn-outline">العودة لقسم امتحني</button>
        </div>
      </section>

      <section class="grid" style="gap:12px;">
        <h2 style="margin:0;font-size:1.05rem;font-weight:800;">التصحيح التفصيلي ونموذج الإجابة</h2>
        ${result.breakdown.map((b, i) => {
          const q = b.question;
          const uDisplay = typeof b.userResponse === 'object' && b.userResponse !== null
            ? (b.userResponse.finalAnswer || b.userResponse.text || (b.userResponse.hasDrawing ? 'تم الرسم على اللوحة' : '—'))
            : (b.userResponse || 'لم تُجب');

          return `
            <div class="card" style="border-right:4px solid ${b.status === 'correct' || b.status === 'reviewed' ? 'var(--success)' : b.needsHumanReview ? 'var(--accent)' : 'var(--danger)'};">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
                <strong>س${i + 1}: ${esc(q.prompt)}</strong>
                <span class="badge ${b.status === 'correct' ? 'badge-official' : b.needsHumanReview ? 'badge-derivative' : 'badge-gap'}">${b.earned} / ${b.max}</span>
              </div>
              <div style="font-size:0.86rem;margin-bottom:4px;"><span class="muted">إجابتك:</span> <strong>${esc(uDisplay)}</strong></div>
              <div style="font-size:0.86rem;color:var(--success);margin-bottom:6px;"><strong>نموذج الإجابة:</strong> <span style="white-space:pre-line;">${esc(q.answer)}</span></div>
              ${q.solutionSteps?.length ? `
                <div style="background:var(--surface-alt);padding:10px;border-radius:10px;font-size:0.83rem;margin-bottom:6px;">
                  <strong>خطوات الحل النموذجية:</strong>
                  <ol style="margin:4px 0 0;padding-inline-start:20px;">${q.solutionSteps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
                </div>
              ` : ''}
              ${q.explanation ? `<div class="muted" style="font-size:0.82rem;">💡 ${esc(q.explanation)}</div>` : ''}
              ${b.needsHumanReview ? `
                <div style="margin-top:10px;padding:10px;border-radius:10px;background:var(--accent-soft);font-size:0.82rem;">
                  <strong>تقييم بشري/ذاتي:</strong> أسئلة الإنشاء والرسم والخريطة لا تُصحح آلياً بدقة مطلقة؛ قارن إجابتك بالمعايير وأدخل درجتك التقديرية (0 إلى ${b.max}):
                  <div style="display:flex;align-items:center;gap:8px;margin-top:6px;">
                    <input type="number" min="0" max="${b.max}" value="${APP.selfScores[q.id] ?? b.earned}" class="input self-score-inp" data-qid="${q.id}" style="width:90px;" />
                    <button type="button" class="btn btn-primary btn-sm apply-self-btn" data-qid="${q.id}">اعتماد الدرجة</button>
                  </div>
                </div>
              ` : ''}
            </div>
          `;
        }).join('')}
      </section>
    </div>
  `;

  root.querySelectorAll('.apply-self-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const qid = btn.dataset.qid;
      const inp = root.querySelector(`.self-score-inp[data-qid="${qid}"]`);
      APP.selfScores[qid] = Number(inp.value || 0);
      APP.lastResult.result = gradeExam(exam, answers, APP.selfScores);
      render();
      showToast('تم تحديث الدرجة وفق تقييمك الذاتي', 'success');
    });
  });

  document.getElementById('btn-retake-exam')?.addEventListener('click', () => {
    APP.lastResult = null;
    document.getElementById('btn-start-exam')?.click();
    render();
  });
  document.getElementById('btn-back-setup')?.addEventListener('click', () => {
    APP.lastResult = null;
    render();
  });
}

// -------------------- 2. الرئيسية --------------------
function renderHome(root) {
  const attempts = getAttempts();
  const target = new Date(APP.settings.examDate || '2027-02-10T08:00:00+03:00').getTime();
  const diff = Math.max(0, target - Date.now());
  const days = Math.floor(diff / 86400000);

  root.innerHTML = `
    <div class="grid fade-in" style="gap:16px;">
      <section class="card" style="background:linear-gradient(135deg, #0f172a, #0f766e);color:#fff;">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:14px;">
          <div style="max-width:600px;">
            <span class="badge" style="background:rgba(255,255,255,0.16);color:#5eead4;">الثالث المتوسط الخارجي — العراق</span>
            <h1 style="margin:8px 0;font-size:1.6rem;font-weight:900;">استعد للتمهيدي والوزاري بنظام يحاكي الورقة الحقيقية</h1>
            <p style="margin:0 0 14px;opacity:0.88;font-size:0.9rem;">منصة مركزة على الامتحانات الفعلية للمواد الثماني، مع التمييز الصريح بين الأسئلة الرسمية الموثقة والأسئلة التدريبية المشتقة.</p>
            <div style="display:flex;flex-wrap:wrap;gap:10px;">
              <button class="btn btn-primary" data-go="examni" style="background:#14b8a6;">ابدأ امتحاناً الآن</button>
              <button class="btn btn-outline" data-go="subjects" style="background:rgba(255,255,255,0.1);color:#fff;border-color:rgba(255,255,255,0.25);">تصفح الـ 24 ورقة والمواد</button>
            </div>
          </div>
          <div style="background:rgba(255,255,255,0.1);padding:16px 22px;border-radius:16px;text-align:center;">
            <div style="font-size:2.1rem;font-weight:900;color:#5eead4;">${days}</div>
            <div style="font-size:0.8rem;">يوماً على 10 فبراير 2027</div>
          </div>
        </div>
      </section>

      ${APP.activeExam ? `
        <section class="card" style="border-color:var(--warning);background:var(--warning-soft);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <div><strong>لديك امتحان قيد التقدم:</strong> ${esc(APP.activeExam.exam.subjectName)}</div>
          <button class="btn btn-primary btn-sm" data-go="examni">متابعة الامتحان</button>
        </section>
      ` : ''}

      <section class="grid grid-3">
        <div class="card">
          <div class="muted">رصيد البنك الفعلي</div>
          <strong style="font-size:1.5rem;">${getAllQuestions().length} سؤالاً</strong>
          <div class="muted">موزعة على 8 مواد و24 ورقة</div>
        </div>
        <div class="card">
          <div class="muted">امتحاناتك المنجزة</div>
          <strong style="font-size:1.5rem;">${attempts.length}</strong>
          <div class="muted">${attempts.length ? `آخر نتيجة: ${attempts[0].percentage}%` : 'لم تخض أي امتحان بعد'}</div>
        </div>
        <div class="card">
          <div class="muted">الامتحان المدمج</div>
          <strong style="font-size:1.15rem;">الإسلامية + العربية</strong>
          <div class="muted">بدرجات مستقلة + المجموع الكلي</div>
        </div>
      </section>
    </div>
  `;

  root.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => navigate(b.dataset.go)));
}

// -------------------- 3. المواد الدراسية والـ 24 ورقة --------------------
function renderSubjectsAndPapers(root) {
  root.innerHTML = `
    <div class="grid fade-in" style="gap:16px;">
      <div>
        <h1 style="margin:0 0 4px;font-size:1.4rem;font-weight:900;">المواد الدراسية الثماني وسجل الـ 24 ورقة</h1>
        <p class="muted" style="margin:0;">توزيع الدرجات الحقيقي، الكتب الرسمية، وحالة التغطية الموثقة لكل ورقة من آخر ثلاث سنوات (2023–2025).</p>
      </div>
      <div class="grid grid-2">
        ${SUBJECTS.map(s => {
          const papers = EXAM_PAPERS.filter(p => p.subjectId === s.id);
          return `
            <div class="card">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <strong style="font-size:1.05rem;">${esc(s.name)}</strong>
                <div style="display:flex;gap:6px;">
                  <a href="${esc(s.bookUrl)}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">الكتاب PDF</a>
                  <button class="btn btn-primary btn-sm" data-quick-exam="${s.id}">امتحان</button>
                </div>
              </div>
              <p class="muted" style="margin:0 0 10px;font-size:0.82rem;">${esc(s.examNature)}</p>
              <div class="grid" style="gap:6px;">
                ${papers.map(p => `
                  <div style="padding:8px 10px;border-radius:10px;background:var(--surface-alt);font-size:0.78rem;">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                      <strong>${p.year} — ${esc(p.round)}</strong>
                      <span class="badge ${p.coverageStatus === 'verified_excerpt' ? 'badge-official' : 'badge-gap'}">${p.coverageStatus === 'verified_excerpt' ? 'مقتطف موثق' : 'أرشيف مصوّر (نقص نصي)'}</span>
                    </div>
                    <div class="muted" style="font-size:0.74rem;margin-top:2px;">${esc(p.coverageNote)}</div>
                  </div>
                `).join('')}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;

  root.querySelectorAll('[data-quick-exam]').forEach(b => {
    b.addEventListener('click', () => {
      APP.cfg.subjectId = b.dataset.quickExam;
      APP.cfg.mode = 'wzr';
      navigate('examni');
    });
  });
}

// -------------------- 4. مراجعة الأسئلة والأجوبة --------------------
function renderBank(root) {
  const f = APP.bankFilter;
  const all = getAllQuestions().filter(q => {
    if (f.subjectId !== 'all' && q.subjectId !== f.subjectId) return false;
    if (f.origin !== 'all' && q.origin !== f.origin) return false;
    if (f.query.trim() && !(`${q.prompt} ${q.topic} ${q.answer}`).toLowerCase().includes(f.query.trim().toLowerCase())) return false;
    return true;
  });

  root.innerHTML = `
    <div class="grid fade-in" style="gap:14px;">
      <h1 style="margin:0;font-size:1.35rem;font-weight:900;">مراجعة الأسئلة والأجوبة (${all.length})</h1>
      <div class="card grid grid-3" style="gap:10px;">
        <select id="bf-subj" class="input">
          <option value="all">جميع المواد</option>
          ${SUBJECTS.map(s => `<option value="${s.id}" ${f.subjectId === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
        </select>
        <select id="bf-origin" class="input">
          <option value="all">كل المصادر</option>
          <option value="official" ${f.origin === 'official' ? 'selected' : ''}>رسمي موثق فقط</option>
          <option value="derivative" ${f.origin === 'derivative' ? 'selected' : ''}>تدريبي مشتق فقط</option>
        </select>
        <input id="bf-q" type="search" class="input" value="${esc(f.query)}" placeholder="ابحث في الأسئلة والموضوعات..." />
      </div>
      <div class="grid" style="gap:10px;">
        ${all.slice(0, 50).map(q => `
          <details class="card" style="padding:14px;">
            <summary style="cursor:pointer;font-weight:700;font-size:0.9rem;list-style:none;">
              <span class="badge ${q.origin === 'official' ? 'badge-official' : 'badge-derivative'}" style="margin-left:6px;">${q.origin === 'official' ? 'رسمي' : 'مشتق'}</span>
              <span class="badge badge-neutral" style="margin-left:6px;">${esc(SUBJECT_MAP[q.subjectId]?.shortName || q.subjectId)}</span>
              ${esc(q.prompt)}
            </summary>
            <div class="divider"></div>
            <div style="font-size:0.86rem;color:var(--success);white-space:pre-line;"><strong>الإجابة النموذجية:</strong> ${esc(q.answer)}</div>
            ${q.explanation ? `<div class="muted" style="margin-top:6px;">💡 ${esc(q.explanation)}</div>` : ''}
          </details>
        `).join('')}
      </div>
    </div>
  `;

  document.getElementById('bf-subj')?.addEventListener('change', e => { f.subjectId = e.target.value; render(); });
  document.getElementById('bf-origin')?.addEventListener('change', e => { f.origin = e.target.value; render(); });
  document.getElementById('bf-q')?.addEventListener('input', e => { f.query = e.target.value; render(); });
}

// -------------------- 5. السجل والإحصائيات الحقيقية --------------------
function renderStats(root) {
  const attempts = getAttempts();
  const total = attempts.length;
  const avg = total ? Math.round(attempts.reduce((a, b) => a + b.percentage, 0) / total) : 0;
  const best = total ? Math.max(...attempts.map(a => a.percentage)) : 0;
  const weakSet = new Set();
  attempts.forEach(a => (a.weakTopics || []).forEach(t => weakSet.add(t)));

  root.innerHTML = `
    <div class="grid fade-in" style="gap:16px;">
      <h1 style="margin:0;font-size:1.35rem;font-weight:900;">سجل الامتحانات وإحصائياتي الفعلية</h1>
      <div class="grid grid-3">
        <div class="card"><div class="muted">إجمالي الامتحانات</div><strong style="font-size:1.6rem;">${total}</strong></div>
        <div class="card"><div class="muted">أفضل نتيجة</div><strong style="font-size:1.6rem;color:var(--success);">${best}%</strong></div>
        <div class="card"><div class="muted">متوسط الأداء</div><strong style="font-size:1.6rem;color:var(--primary);">${avg}%</strong></div>
      </div>

      ${weakSet.size ? `
        <div class="card" style="background:var(--warning-soft);">
          <strong>نقاط تحتاج للمراجعة بناءً على أخطائك الفعلية:</strong>
          <div style="margin-top:6px;">${Array.from(weakSet).map(t => `<span class="badge badge-gap" style="margin:2px;">${esc(t)}</span>`).join('')}</div>
        </div>
      ` : ''}

      <div class="card">
        <h2 style="margin:0 0 10px;font-size:1rem;font-weight:800;">سجل المحاولات</h2>
        ${total ? attempts.map(a => `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid var(--border);font-size:0.86rem;">
            <div><strong>${esc(a.subjectName)}</strong><div class="muted" style="font-size:0.75rem;">${esc(a.submittedAt.slice(0, 16).replace('T', ' '))}</div></div>
            <strong style="color:var(--primary);">${a.totalEarned}/${a.totalMax} (${a.percentage}%)</strong>
          </div>
        `).join('') : '<p class="muted" style="margin:0;">لا توجد محاولات مسجلة بعد. ابدأ أول امتحان من قسم امتحني.</p>'}
      </div>
    </div>
  `;
}

// -------------------- 6. الإعدادات --------------------
function renderSettings(root) {
  root.innerHTML = `
    <div class="grid fade-in" style="gap:16px;max-width:640px;">
      <h1 style="margin:0;font-size:1.35rem;font-weight:900;">الإعدادات</h1>
      <div class="card grid" style="gap:14px;">
        <div>
          <label style="display:block;font-weight:700;margin-bottom:6px;">حجم خط الأسئلة (${Math.round((APP.settings.examFontScale || 1) * 100)}%)</label>
          <input id="set-font" type="range" min="0.85" max="1.35" step="0.05" value="${APP.settings.examFontScale || 1}" style="width:100%;" />
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:10px;">
          <button id="btn-export-json" class="btn btn-outline">تصدير سجل بياناتي (JSON)</button>
          <button id="btn-reset-data" class="btn btn-danger">مسح سجل الامتحانات</button>
        </div>
      </div>
    </div>
  `;

  document.getElementById('set-font')?.addEventListener('input', e => {
    APP.settings = saveSettings({ examFontScale: Number(e.target.value) });
    applySettings();
  });
  document.getElementById('btn-export-json')?.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(exportAllData(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `iraq3edu-stats-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  });
  document.getElementById('btn-reset-data')?.addEventListener('click', () => {
    if (confirm('هل تريد مسح سجل الامتحانات والإحصائيات المحفوظة محلياً؟')) {
      resetAllUserData();
      showToast('تم مسح السجل بنجاح', 'success');
      render();
    }
  });
}

// -------------------- التشغيل --------------------
document.getElementById('theme-toggle')?.addEventListener('click', () => {
  APP.settings = saveSettings({ theme: APP.settings.theme === 'dark' ? 'light' : 'dark' });
  applySettings();
});
document.querySelectorAll('[data-route]').forEach(btn => {
  btn.addEventListener('click', () => navigate(btn.dataset.route));
});

applySettings();
if (APP.activeExam) startExamClockIfNeeded();
navigate('examni');
