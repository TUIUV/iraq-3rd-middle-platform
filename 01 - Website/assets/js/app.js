/* ============================================================================
   منصة طلاب الثالث المتوسط الخارجي في العراق — الواجهة الأمامية الموحدة
   متصلة مباشرة مع api.php (قاعدة البيانات المشتركة) و api_proxy.php (المعلم الذكي)
   ============================================================================ */

const STATE = {
  route: 'home',
  user: null,
  token: localStorage.getItem('iraq3_token') || '',
  settings: {},
  subjects: [],
  announcements: [],
  tips: [],
  latestMalazim: [],
  latestSummaries: [],
  questionStats: {},
  unreadNotifications: 0,
  recentActivities: [],
  // قسم امتحني
  examConfig: {
    subject_id: 'islamic_arabic',
    exam_type: 'wzr',
    source_type: 'all',
    count: 10,
    duration_min: 60,
    chapters: []
  },
  activeExam: null,
  examAnswers: {},
  examFlagged: {},
  examCurrentIdx: 0,
  examTimerSec: 0,
  examTimerHandle: null,
  examResult: null,
  // الكتب والملازم
  bookQuery: '',
  malazimTab: 'malazim',
  malazimList: [],
  summariesList: [],
  malazimFilterSubj: '',
  malazimQuery: '',
  // الدردشة
  chatMessages: [],
  chatPinned: [],
  chatLastId: 0,
  chatReplyTo: null,
  chatPollHandle: null,
  // المعلم الذكي
  aiMessages: [
    { role: 'assistant', text: 'مرحباً بك يا بطل! أنا المعلم الذكي لمنهج الثالث المتوسط الخارجي في العراق. اسألني في أي مادة (الإسلامية، العربي، الإنكليزي، الرياضيات، الاجتماعيات، الأحياء، الكيمياء، الفيزياء) وسأشرح لك بالنمط الوزاري.' }
  ],
  aiBusy: false,
  // الملف الشخصي والإدارة
  profileTab: 'stats',
  statsData: null,
  adminTab: 'overview',
  adminData: {}
};

// -------------------- أدوات مساعدة --------------------
function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function toast(msg, type = 'info') {
  const box = document.getElementById('toast-box');
  const el = document.createElement('div');
  const color = type === 'error' ? 'bg-red-600 text-white' : (type === 'success' ? 'bg-teal-600 text-white' : 'bg-slate-900 text-white dark:bg-white dark:text-slate-900');
  el.className = `${color} px-4 py-2.5 rounded-xl shadow-xl text-xs font-bold text-center fade-in pointer-events-auto`;
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => el.remove(), 3400);
}

async function apiFetch(action, opts = {}) {
  const headers = opts.headers || {};
  if (STATE.token) headers['Authorization'] = 'Bearer ' + STATE.token;
  if (!(opts.body instanceof FormData) && opts.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(`api.php?action=${encodeURIComponent(action)}${opts.query || ''}`, {
    method: opts.method || (opts.body ? 'POST' : 'GET'),
    headers,
    body: opts.body instanceof FormData ? opts.body : (opts.body ? JSON.stringify(opts.body) : undefined)
  });
  const data = await res.json().catch(() => ({ ok: false, error: 'استجابة غير صالحة من الخادم' }));
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || 'حدث خطأ في الاتصال');
  }
  return data;
}

// -------------------- المظهر والعداد التنازلي --------------------
function initTheme() {
  const saved = localStorage.getItem('iraq3_theme');
  if (saved === 'dark' || (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
    document.documentElement.classList.add('dark');
  }
}

function toggleTheme() {
  document.documentElement.classList.toggle('dark');
  localStorage.setItem('iraq3_theme', document.documentElement.classList.contains('dark') ? 'dark' : 'light');
  renderHeader();
}

function computeCountdown() {
  const targetStr = STATE.settings.exam_date || '2027-02-10T08:00:00+03:00';
  const target = new Date(targetStr).getTime();
  const now = Date.now();
  let diff = Math.max(0, target - now);
  const days = Math.floor(diff / 86400000);
  diff %= 86400000;
  const hours = Math.floor(diff / 3600000);
  diff %= 3600000;
  const minutes = Math.floor(diff / 60000);
  return { days, hours, minutes, expired: target <= now };
}

function updateCountdownDOM() {
  const dEl = document.getElementById('cd-days');
  const hEl = document.getElementById('cd-hours');
  const mEl = document.getElementById('cd-minutes');
  if (!dEl || !hEl || !mEl) return;
  const cd = computeCountdown();
  dEl.textContent = cd.days;
  hEl.textContent = String(cd.hours).padStart(2, '0');
  mEl.textContent = String(cd.minutes).padStart(2, '0');
}

// تحديث العداد كل دقيقة تلقائياً دون إعادة تحميل الصفحة
setInterval(updateCountdownDOM, 30000);

// -------------------- التهيئة والتنقل --------------------
async function bootstrapApp() {
  initTheme();
  try {
    const data = await apiFetch('bootstrap');
    STATE.user = data.user;
    STATE.settings = data.settings || {};
    STATE.subjects = data.subjects || [];
    STATE.announcements = data.announcements || [];
    STATE.tips = data.tips || [];
    STATE.latestMalazim = data.latest_malazim || [];
    STATE.latestSummaries = data.latest_summaries || [];
    STATE.questionStats = data.question_stats || {};
    STATE.unreadNotifications = data.unread_notifications || 0;
    STATE.recentActivities = data.recent_activities || [];

    const brandEl = document.getElementById('header-brand-name');
    if (brandEl && STATE.settings.platform_name) brandEl.textContent = STATE.settings.platform_name;

    renderHeader();
    render();
  } catch (e) {
    toast(e.message, 'error');
  }
}

function navigate(route) {
  if (STATE.chatPollHandle && route !== 'chat') {
    clearInterval(STATE.chatPollHandle);
    STATE.chatPollHandle = null;
  }
  STATE.route = route;
  document.querySelectorAll('[data-nav]').forEach(el => {
    const active = el.getAttribute('data-nav') === route;
    el.classList.toggle('active', active);
    if (el.classList.contains('mnav-btn')) {
      el.classList.toggle('text-teal-600', active);
      el.classList.toggle('text-slate-500', !active);
    }
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
  render();
}

function renderHeader() {
  const box = document.getElementById('header-actions');
  const isDark = document.documentElement.classList.contains('dark');
  const themeBtn = `<button onclick="toggleTheme()" title="تبديل المظهر" class="btn btn-outline p-2 rounded-xl text-xs">
    ${isDark ? '☀️' : '🌙'}
  </button>`;

  const notifBtn = `<button onclick="openNotifModal()" title="الإشعارات" class="relative btn btn-outline p-2 rounded-xl">
    <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/></svg>
    ${STATE.unreadNotifications > 0 ? `<span class="absolute -top-1 -right-1 bg-red-600 text-white text-[10px] font-bold px-1.5 rounded-full">${STATE.unreadNotifications}</span>` : ''}
  </button>`;

  if (STATE.user) {
    const avatar = STATE.user.avatar_url
      ? `<img src="${esc(STATE.user.avatar_url)}" class="w-9 h-9 rounded-full object-cover border-2 border-teal-500" alt="avatar" />`
      : `<div class="w-9 h-9 rounded-full bg-gradient-to-br from-teal-600 to-blue-600 text-white flex items-center justify-center font-bold text-sm">${esc((STATE.user.full_name || 'ط').charAt(0))}</div>`;

    const adminBtn = (STATE.user.role === 'owner' || STATE.user.role === 'moderator')
      ? `<button onclick="navigate('admin')" class="btn btn-outline text-xs py-1.5 px-3 hidden sm:inline-flex">لوحة الإدارة</button>`
      : '';

    box.innerHTML = `
      ${adminBtn}
      ${notifBtn}
      ${themeBtn}
      <button onclick="navigate('profile')" title="الملف الشخصي" class="flex items-center gap-2 rounded-full p-0.5 hover:ring-2 hover:ring-teal-500 transition">
        ${avatar}
      </button>
    `;
  } else {
    box.innerHTML = `
      ${notifBtn}
      ${themeBtn}
      <button onclick="openAuthModal('login')" class="btn btn-outline text-xs py-1.5 px-3">دخول</button>
      <button onclick="openAuthModal('register')" class="btn btn-primary text-xs py-1.5 px-3">حساب جديد</button>
    `;
  }
}

function render() {
  const root = document.getElementById('app-root');
  if (STATE.route === 'home') return renderHome(root);
  if (STATE.route === 'exams') return renderExams(root);
  if (STATE.route === 'books') return renderBooks(root);
  if (STATE.route === 'malazim') return renderMalazim(root);
  if (STATE.route === 'chat') return renderChat(root);
  if (STATE.route === 'ai') return renderAiTutor(root);
  if (STATE.route === 'profile') return renderProfile(root);
  if (STATE.route === 'admin') return renderAdmin(root);
}

// -------------------- 1. الصفحة الرئيسية --------------------
function renderHome(root) {
  const cd = computeCountdown();
  const tip = STATE.tips.length ? STATE.tips[Math.floor(Date.now() / 60000) % STATE.tips.length] : null;
  const welcomeName = STATE.user ? `أهلاً بك، ${esc(STATE.user.full_name)}` : 'أهلاً بك يا بطل الثالث المتوسط الخارجي';

  root.innerHTML = `
    <div class="space-y-6 fade-in">
      <!-- بطاقة الترحيب + العداد التنازلي -->
      <section class="glass-card p-6 sm:p-8 relative overflow-hidden">
        <div class="grid lg:grid-cols-12 gap-6 items-center">
          <div class="lg:col-span-7 space-y-3">
            <span class="badge badge-official">🇮🇶 المنهج العراقي المعتمد 2026–2027</span>
            <h1 class="text-2xl sm:text-3xl font-black leading-snug">${welcomeName}</h1>
            <p class="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              ${esc(STATE.settings.welcome_message || 'بوابتك الذكية للاستعداد للامتحان التمهيدي والوزاري بثقة وتنظيم.')}
            </p>
            <div class="flex flex-wrap gap-2.5 pt-2">
              <button onclick="navigate('exams')" class="btn btn-primary">ابدأ الامتحان الآن</button>
              <button onclick="navigate('books')" class="btn btn-outline">تصفح الكتب الدراسية</button>
              ${!STATE.user ? `<button onclick="openAuthModal('register')" class="btn btn-outline">إنشاء حساب طالب</button>` : ''}
            </div>
          </div>

          <!-- العداد التنازلي للامتحانات الخارجية -->
          <div class="lg:col-span-5">
            <div class="rounded-2xl bg-slate-900 dark:bg-slate-950 text-white p-5 border border-slate-800 shadow-xl">
              <div class="flex items-center justify-between mb-3">
                <span class="text-xs font-bold text-teal-400">العد التنازلي للامتحانات الخارجية</span>
                <span class="text-[11px] text-slate-400">${esc(STATE.settings.exam_date_label || '10 فبراير 2027')}</span>
              </div>
              <div class="grid grid-cols-3 gap-2.5 text-center">
                <div class="bg-white/5 rounded-xl p-3 border border-white/10">
                  <div id="cd-days" class="text-2xl sm:text-3xl font-black text-teal-400">${cd.days}</div>
                  <div class="text-[11px] text-slate-300 mt-0.5">يوم</div>
                </div>
                <div class="bg-white/5 rounded-xl p-3 border border-white/10">
                  <div id="cd-hours" class="text-2xl sm:text-3xl font-black">${String(cd.hours).padStart(2, '0')}</div>
                  <div class="text-[11px] text-slate-300 mt-0.5">ساعة</div>
                </div>
                <div class="bg-white/5 rounded-xl p-3 border border-white/10">
                  <div id="cd-minutes" class="text-2xl sm:text-3xl font-black">${String(cd.minutes).padStart(2, '0')}</div>
                  <div class="text-[11px] text-slate-300 mt-0.5">دقيقة</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- الأقسام الرئيسية الأربعة -->
      <section class="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        ${homeSectionCard('exams', 'امتحني', 'نماذج تمهيدية ووزارية حقيقية + دمج الإسلامية والعربي مع تصحيح ذكي.', 'from-teal-500 to-emerald-600', '📝')}
        ${homeSectionCard('books', 'الكتب الدراسية', 'الكتب المنهجية العراقية السبعة (مع جزأي العربي) للمعاينة والتحميل.', 'from-blue-500 to-indigo-600', '📚')}
        ${homeSectionCard('malazim', 'الملازم والملخصات', 'ملازم الأساتذة وملخصات الفصول المصنفة بصيغة PDF.', 'from-amber-500 to-orange-600', '📑')}
        ${homeSectionCard('chat', 'الدردشة الطلابية', 'تواصل فوري مع زملائك والمشرفين وبوت المنصة التلقائي.', 'from-violet-500 to-purple-600', '💬')}
      </section>

      <!-- الإعلانات + النصائح + آخر التحديثات -->
      <section class="grid lg:grid-cols-3 gap-5">
        <!-- إعلانات الإدارة وتنبيهات الامتحانات -->
        <div class="glass-card p-5 space-y-3">
          <div class="flex items-center justify-between">
            <h2 class="font-extrabold text-base">إعلانات الإدارة وتنبيهات الامتحان</h2>
            <span class="badge badge-warn">مباشر</span>
          </div>
          <div class="space-y-2.5">
            ${STATE.announcements.length ? STATE.announcements.slice(0, 3).map(a => `
              <div class="p-3 rounded-xl bg-slate-100/70 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/50">
                <div class="font-bold text-xs mb-1">${esc(a.title)}</div>
                <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">${esc(a.body)}</p>
              </div>
            `).join('') : '<p class="text-xs text-slate-500">لا توجد إعلانات حالياً.</p>'}
          </div>
        </div>

        <!-- نصائح دراسية متجددة -->
        <div class="glass-card p-5 space-y-3">
          <div class="flex items-center justify-between">
            <h2 class="font-extrabold text-base">نصيحة دراسية متجددة</h2>
            <span class="badge badge-ai">${tip ? esc(tip.category) : 'توجيه'}</span>
          </div>
          ${tip ? `
            <div class="p-4 rounded-xl bg-gradient-to-br from-teal-500/10 to-blue-500/10 border border-teal-500/20 space-y-2">
              <div class="font-bold text-sm">${esc(tip.title)}</div>
              <p class="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">${esc(tip.body)}</p>
            </div>
          ` : ''}
          <div class="pt-1">
            <div class="text-xs font-bold mb-2 text-slate-500">آخر الأنشطة على المنصة</div>
            <div class="space-y-1.5">
              ${STATE.recentActivities.length ? STATE.recentActivities.slice(0, 3).map(act => `
                <div class="text-xs flex items-center justify-between py-1 border-b border-slate-200/50 dark:border-slate-800/50">
                  <span class="truncate">${esc(act.full_name)} أتمّ ${esc(act.subject_name || 'امتحاناً مدمجاً')}</span>
                  <span class="font-bold text-teal-600 shrink-0">${act.total_score}/${act.max_score}</span>
                </div>
              `).join('') : '<div class="text-xs text-slate-500">كن أول من يخوض اختباراً اليوم!</div>'}
            </div>
          </div>
        </div>

        <!-- أحدث الملازم والكتب -->
        <div class="glass-card p-5 space-y-3">
          <div class="flex items-center justify-between">
            <h2 class="font-extrabold text-base">أحدث الملازم والكتب</h2>
            <button onclick="navigate('malazim')" class="text-xs font-bold text-teal-600 hover:underline">عرض الكل</button>
          </div>
          <div class="space-y-2">
            ${STATE.latestMalazim.length ? STATE.latestMalazim.slice(0, 3).map(m => `
              <div class="p-3 rounded-xl bg-slate-100/70 dark:bg-slate-800/60 flex items-center justify-between gap-2">
                <div class="min-w-0">
                  <div class="font-bold text-xs truncate">${esc(m.title)}</div>
                  <div class="text-[11px] text-slate-500">${esc(m.subject_name || '')} — ${esc(m.teacher_name || '')}</div>
                </div>
                <button onclick="openPdfModal('${esc(m.title)}','${esc(m.file_url)}')" class="btn btn-outline py-1 px-2.5 text-[11px]">فتح</button>
              </div>
            `).join('') : '<p class="text-xs text-slate-500">يمكن للمالك إضافة الملازم والملخصات من لوحة التحكم.</p>'}
            <div class="pt-1 text-[11px] text-slate-500">
              بنك الأسئلة النشط: <b>${STATE.questionStats.total || 0}</b> سؤال (${STATE.questionStats.official_count || 0} رسمي موثق + ${STATE.questionStats.ai_count || 0} تدريبي بالنمط الوزاري)
            </div>
          </div>
        </div>
      </section>
    </div>
  `;
}

function homeSectionCard(route, title, desc, grad, icon) {
  return `
    <button onclick="navigate('${route}')" class="glass-card glass-card-hover p-5 text-right flex flex-col justify-between gap-4 group">
      <div class="flex items-center justify-between">
        <div class="w-12 h-12 rounded-2xl bg-gradient-to-br ${grad} text-white flex items-center justify-center text-2xl shadow-md">${icon}</div>
        <span class="text-slate-400 group-hover:translate-x-[-4px] transition">←</span>
      </div>
      <div>
        <h3 class="font-extrabold text-base mb-1">${title}</h3>
        <p class="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">${desc}</p>
      </div>
    </button>
  `;
}

// -------------------- 2. قسم امتحني (الأولوية القصوى) --------------------
function renderExams(root) {
  if (STATE.activeExam) return renderActiveExam(root);
  if (STATE.examResult) return renderExamResultView(root);

  const cfg = STATE.examConfig;
  const selectedSubj = STATE.subjects.find(s => s.id === cfg.subject_id);
  const patternInfo = selectedSubj?.exam_pattern?.[cfg.exam_type];

  root.innerHTML = `
    <div class="space-y-6 fade-in">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl font-black">قسم امتحني — النظام الوزاري والتمهيدي العراقي</h1>
          <p class="text-xs text-slate-500 mt-1">أسئلة منظمة حسب النمط العراقي الحقيقي وتوزيع الدرجات الرسمي لكل مادة، مع تمييز الأسئلة الرسمية الموثقة عن التدريبية.</p>
        </div>
      </div>

      <div class="grid lg:grid-cols-12 gap-5">
        <!-- إعدادات الامتحان -->
        <div class="lg:col-span-8 glass-card p-6 space-y-5">
          <div>
            <label class="block text-xs font-extrabold mb-2">1. اختر المادة أو الامتحان المدمج</label>
            <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              <button onclick="setExamSubj('islamic_arabic')" class="p-3 rounded-xl border text-right transition ${cfg.subject_id === 'islamic_arabic' ? 'border-teal-600 bg-teal-500/10 ring-2 ring-teal-500/30' : 'border-slate-200 dark:border-slate-800'}">
                <div class="font-extrabold text-xs flex items-center justify-between">
                  <span>الإسلامية + العربية (مدمج)</span>
                  <span class="badge badge-official">وزاري</span>
                </div>
                <div class="text-[11px] text-slate-500 mt-1">درجة مستقلة لكل مادة + المجموع من 100</div>
              </button>
              ${STATE.subjects.map(s => `
                <button onclick="setExamSubj('${s.id}')" class="p-3 rounded-xl border text-right transition ${cfg.subject_id === s.id ? 'border-teal-600 bg-teal-500/10 ring-2 ring-teal-500/30' : 'border-slate-200 dark:border-slate-800'}">
                  <div class="font-bold text-xs">${esc(s.name)}</div>
                  <div class="text-[11px] text-slate-500 mt-1 truncate">${esc(s.subtitle || '')}</div>
                </button>
              `).join('')}
            </div>
          </div>

          <div class="grid sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-extrabold mb-2">2. نوع الامتحان</label>
              <div class="grid grid-cols-2 gap-2">
                <button onclick="STATE.examConfig.exam_type='tmh';render()" class="p-3 rounded-xl border text-xs font-bold ${cfg.exam_type === 'tmh' ? 'border-teal-600 bg-teal-500/10' : 'border-slate-200 dark:border-slate-800'}">
                  الامتحان التمهيدي
                </button>
                <button onclick="STATE.examConfig.exam_type='wzr';render()" class="p-3 rounded-xl border text-xs font-bold ${cfg.exam_type === 'wzr' ? 'border-teal-600 bg-teal-500/10' : 'border-slate-200 dark:border-slate-800'}">
                  الوزاري التدريبي
                </button>
              </div>
            </div>

            <div>
              <label class="block text-xs font-extrabold mb-2">3. مصدر الأسئلة</label>
              <select onchange="STATE.examConfig.source_type=this.value" class="input-field text-xs font-bold">
                <option value="all" ${cfg.source_type === 'all' ? 'selected' : ''}>الكل (رسمي موثق + تدريبي بالنمط الوزاري)</option>
                <option value="official" ${cfg.source_type === 'official' ? 'selected' : ''}>الأسئلة الرسمية الموثقة فقط</option>
                <option value="ai_pattern" ${cfg.source_type === 'ai_pattern' ? 'selected' : ''}>الأسئلة التدريبية الجديدة (النمط الوزاري)</option>
              </select>
            </div>
          </div>

          <div class="grid sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-extrabold mb-1.5">4. عدد الأسئلة (${cfg.count})</label>
              <input type="range" min="3" max="25" value="${cfg.count}" oninput="STATE.examConfig.count=Number(this.value);this.previousElementSibling.textContent='4. عدد الأسئلة ('+this.value+')'" class="w-full accent-teal-600" />
            </div>
            <div>
              <label class="block text-xs font-extrabold mb-1.5">5. مدة الامتحان (بالدقائق)</label>
              <input type="number" min="10" max="180" value="${cfg.duration_min}" onchange="STATE.examConfig.duration_min=Number(this.value)" class="input-field text-xs font-bold" />
            </div>
          </div>

          ${selectedSubj ? `
            <div>
              <label class="block text-xs font-extrabold mb-2">6. تحديد الفصول (اتركه فارغاً لشمول جميع الفصول)</label>
              <div class="flex flex-wrap gap-2">
                ${(selectedSubj.chapters || []).map((ch, idx) => {
                  const num = idx + 1;
                  const active = cfg.chapters.includes(num);
                  return `<button onclick="toggleExamChapter(${num})" class="px-3 py-1.5 rounded-xl text-xs font-bold border ${active ? 'bg-teal-600 text-white border-teal-600' : 'border-slate-200 dark:border-slate-800'}">ف${num}: ${esc(ch)}</button>`;
                }).join('')}
              </div>
            </div>
          ` : ''}

          <div class="pt-2 flex flex-wrap gap-3">
            <button onclick="startNewExam()" class="btn btn-primary px-6 py-3 text-sm">بدء الامتحان الآن</button>
          </div>
        </div>

        <!-- دليل النمط الوزاري للمادة المختارة -->
        <div class="lg:col-span-4 glass-card p-5 space-y-3 h-fit">
          <h3 class="font-extrabold text-sm">بنية الورقة الامتحانية الحقيقية</h3>
          ${cfg.subject_id === 'islamic_arabic' ? `
            <div class="p-3 rounded-xl bg-teal-500/10 border border-teal-500/20 text-xs space-y-1.5">
              <div class="font-bold">الورقة المدمجة (الإسلامية + العربية)</div>
              <p>• التربية الإسلامية: 25 درجة (أحكام التلاوة والآيات + الحديث + المعاني + المناقشات).</p>
              <p>• اللغة العربية: 75 درجة (القواعد والصرف + الأدب + الإملاء + الإنشاء).</p>
              <p class="font-bold text-teal-700 dark:text-teal-300">يتم حساب درجة كل مادة بشكل مستقل مع الدرجة الكلية.</p>
            </div>
          ` : patternInfo ? `
            <div class="space-y-2 text-xs">
              <p class="text-slate-600 dark:text-slate-300">${esc(patternInfo.skipRule || '')}</p>
              <div class="space-y-1.5 pt-1">
                ${(patternInfo.sections || []).map(sec => `
                  <div class="flex items-center justify-between p-2 rounded-lg bg-slate-100/70 dark:bg-slate-800/60">
                    <span>${esc(sec.name)}</span>
                    <span class="font-bold text-teal-600">${sec.marks} درجة</span>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : '<p class="text-xs text-slate-500">اختر مادة لعرض توزيع الدرجات الوزاري.</p>'}
        </div>
      </div>
    </div>
  `;
}

function setExamSubj(id) {
  STATE.examConfig.subject_id = id;
  STATE.examConfig.chapters = [];
  render();
}

function toggleExamChapter(num) {
  const arr = STATE.examConfig.chapters;
  const idx = arr.indexOf(num);
  if (idx >= 0) arr.splice(idx, 1);
  else arr.push(num);
  render();
}

async function startNewExam() {
  if (!STATE.user) {
    toast('سجّل دخولك لحفظ درجاتك وسجل الامتحانات', 'info');
    return openAuthModal('login');
  }
  try {
    const res = await apiFetch('exam_generate', { body: STATE.examConfig });
    STATE.activeExam = res.exam;
    STATE.examAnswers = {};
    STATE.examFlagged = {};
    STATE.examCurrentIdx = 0;
    STATE.examResult = null;
    STATE.examTimerSec = (res.exam.duration_min || 45) * 60;
    if (STATE.examTimerHandle) clearInterval(STATE.examTimerHandle);
    STATE.examTimerHandle = setInterval(() => {
      if (STATE.examTimerSec > 0) {
        STATE.examTimerSec--;
        const tEl = document.getElementById('exam-live-timer');
        if (tEl) tEl.textContent = formatSec(STATE.examTimerSec);
      } else {
        clearInterval(STATE.examTimerHandle);
        submitActiveExam(true);
      }
    }, 1000);
    render();
  } catch (e) {
    toast(e.message, 'error');
  }
}

function formatSec(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function renderActiveExam(root) {
  const ex = STATE.activeExam;
  const qs = ex.questions;
  const q = qs[STATE.examCurrentIdx];
  const ans = STATE.examAnswers[q.id] ?? '';

  root.innerHTML = `
    <div class="space-y-4 fade-in">
      <!-- شريط الامتحان العلوي -->
      <div class="glass-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div class="font-extrabold text-sm">
            ${ex.is_merged ? 'الامتحان المدمج: الإسلامية والعربية' : esc((STATE.subjects.find(s => s.id === ex.subject_id)?.name) || ex.subject_id)}
            <span class="badge badge-ai mr-2">${ex.exam_type === 'tmh' ? 'تمهيدي' : 'وزاري'}</span>
          </div>
          <div class="text-xs text-slate-500">السؤال ${STATE.examCurrentIdx + 1} من ${qs.length}</div>
        </div>
        <div class="flex items-center gap-3">
          <div class="px-3.5 py-1.5 rounded-xl bg-slate-900 text-teal-400 font-mono font-bold text-sm" id="exam-live-timer">${formatSec(STATE.examTimerSec)}</div>
          <button onclick="submitActiveExam(false)" class="btn btn-primary text-xs">تسليم وإنهاء الامتحان</button>
        </div>
      </div>

      <!-- أرقام الأسئلة للتنقل والمراجعة -->
      <div class="glass-card p-3 flex flex-wrap gap-1.5">
        ${qs.map((item, idx) => {
          const answered = (STATE.examAnswers[item.id] ?? '').trim() !== '';
          const flagged = !!STATE.examFlagged[item.id];
          const curr = idx === STATE.examCurrentIdx;
          return `<button onclick="STATE.examCurrentIdx=${idx};render()" class="w-9 h-9 rounded-xl text-xs font-bold border transition ${
            curr ? 'ring-2 ring-teal-500 border-teal-600 bg-teal-600 text-white' :
            flagged ? 'border-amber-500 bg-amber-500/15 text-amber-600' :
            answered ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' :
            'border-slate-200 dark:border-slate-800'
          }">${idx + 1}</button>`;
        }).join('')}
      </div>

      <!-- بطاقة السؤال -->
      <div class="glass-card p-6 space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-2">
            <span class="badge ${q.source_type === 'official' ? 'badge-official' : 'badge-ai'}">
              ${q.source_type === 'official' ? `رسمي موثق ${q.year || ''} ${q.round_label || ''}` : 'تدريبي بالنمط الوزاري'}
            </span>
            <span class="badge badge-warn">الفصل ${q.chapter} — ${esc(q.topic || q.section)}</span>
            <span class="text-xs font-bold text-slate-500">${q.marks} درجات</span>
          </div>
          <button onclick="STATE.examFlagged[${q.id}]=!STATE.examFlagged[${q.id}];render()" class="btn btn-outline py-1 px-3 text-xs">
            ${STATE.examFlagged[q.id] ? '★ تم التحديد للمراجعة' : '☆ تحديد للمراجعة'}
          </button>
        </div>

        <div class="text-base sm:text-lg font-bold leading-relaxed">${esc(q.prompt)}</div>

        <div class="space-y-2.5">
          ${(q.q_type === 'mcq' || q.q_type === 'tf') && q.options?.length ? q.options.map(opt => `
            <button onclick="STATE.examAnswers[${q.id}]=${JSON.stringify(opt).replace(/"/g, '&quot;')};render()" class="w-full p-3.5 rounded-xl border text-right text-sm font-semibold transition flex items-center justify-between ${
              ans === opt ? 'border-teal-600 bg-teal-500/15 ring-2 ring-teal-500/30' : 'border-slate-200 dark:border-slate-800 hover:bg-slate-100/60 dark:hover:bg-slate-800/50'
            }">
              <span>${esc(opt)}</span>
              ${ans === opt ? '<span class="text-teal-600 font-black">✓</span>' : ''}
            </button>
          `).join('') : `
            <textarea rows="4" oninput="STATE.examAnswers[${q.id}]=this.value" placeholder="اكتب إجابتك النموذجية هنا..." class="input-field">${esc(ans)}</textarea>
          `}
        </div>

        <div class="flex items-center justify-between pt-2">
          <button ${STATE.examCurrentIdx === 0 ? 'disabled' : ''} onclick="STATE.examCurrentIdx--;render()" class="btn btn-outline text-xs">السابق</button>
          <button ${STATE.examCurrentIdx === qs.length - 1 ? 'disabled' : ''} onclick="STATE.examCurrentIdx++;render()" class="btn btn-primary text-xs">التالي</button>
        </div>
      </div>
    </div>
  `;
}

async function submitActiveExam(autoTimeout) {
  if (!autoTimeout) {
    const unanswered = STATE.activeExam.questions.filter(q => !(STATE.examAnswers[q.id] || '').trim()).length;
    if (unanswered > 0 && !confirm(`لديك ${unanswered} أسئلة لم تُجب عنها. هل تريد تسليم الامتحان؟`)) return;
  }
  clearInterval(STATE.examTimerHandle);
  const ex = STATE.activeExam;
  const totalDur = (ex.duration_min || 45) * 60;
  try {
    const res = await apiFetch('exam_submit', {
      body: {
        subject_id: ex.subject_id,
        exam_type: ex.exam_type,
        is_merged: ex.is_merged,
        duration_sec: totalDur,
        time_spent_sec: Math.max(1, totalDur - STATE.examTimerSec),
        question_ids: ex.questions.map(q => q.id),
        answers: STATE.examAnswers
      }
    });
    STATE.activeExam = null;
    STATE.examResult = res.result;
    render();
    toast('تم تصحيح الامتحان وحفظ النتيجة في ملفك الشخصي', 'success');
  } catch (e) {
    toast(e.message, 'error');
  }
}

function renderExamResultView(root) {
  const r = STATE.examResult;
  root.innerHTML = `
    <div class="space-y-6 fade-in">
      <div class="glass-card p-6 text-center space-y-4">
        <div class="text-4xl">${r.percentage >= 50 ? '🎓' : '💪'}</div>
        <h2 class="text-2xl font-black">نتيجة الامتحان: ${r.total_score} / ${r.max_score} (${r.percentage}%)</h2>
        ${r.is_merged ? `
          <div class="grid sm:grid-cols-2 gap-3 max-w-md mx-auto pt-2">
            <div class="p-3 rounded-xl bg-teal-500/10 border border-teal-500/20">
              <div class="text-xs text-slate-500">درجة التربية الإسلامية</div>
              <div class="text-xl font-black text-teal-600">${r.islamic_score} / ${r.islamic_max}</div>
            </div>
            <div class="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
              <div class="text-xs text-slate-500">درجة اللغة العربية</div>
              <div class="text-xl font-black text-amber-600">${r.arabic_score} / ${r.arabic_max}</div>
            </div>
          </div>
        ` : ''}
        ${r.weak_topics?.length ? `
          <div class="text-xs text-amber-600 font-bold">موضوعات تحتاج إلى مراجعة: ${r.weak_topics.map(esc).join(' • ')}</div>
        ` : ''}
        <div class="flex justify-center gap-3 pt-2">
          <button onclick="STATE.examResult=null;startNewExam()" class="btn btn-primary text-xs">إعادة الامتحان بأسئلة جديدة</button>
          <button onclick="STATE.examResult=null;render()" class="btn btn-outline text-xs">العودة لإعدادات امتحني</button>
        </div>
      </div>

      <div class="space-y-3">
        <h3 class="font-extrabold text-base">مراجعة الإجابات والتفسير النموذجي</h3>
        ${r.breakdown.map((b, i) => `
          <div class="glass-card p-4 space-y-2 border-r-4 ${b.is_correct ? 'border-r-emerald-500' : 'border-r-red-500'}">
            <div class="flex items-center justify-between gap-2">
              <span class="font-bold text-sm">س${i + 1}: ${esc(b.prompt)}</span>
              <span class="font-bold text-xs ${b.is_correct ? 'text-emerald-600' : 'text-red-600'}">${b.earned} / ${b.max}</span>
            </div>
            <div class="text-xs"><span class="text-slate-500">إجابتك:</span> <b>${esc(b.user_answer || 'لم تُجب')}</b></div>
            <div class="text-xs text-emerald-700 dark:text-emerald-400"><span class="font-bold">الإجابة النموذجية:</span> ${esc(b.correct_answer)}</div>
            ${b.explanation ? `<div class="text-xs text-slate-600 dark:text-slate-300 bg-slate-100/70 dark:bg-slate-800/60 p-2.5 rounded-xl">💡 ${esc(b.explanation)}</div>` : ''}
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

// -------------------- 3. قسم الكتب الدراسية --------------------
function renderBooks(root) {
  const q = STATE.bookQuery.trim().toLowerCase();
  const list = STATE.subjects.filter(s => !q || (s.name + ' ' + s.subtitle).toLowerCase().includes(q));

  root.innerHTML = `
    <div class="space-y-6 fade-in">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl font-black">مكتبة الكتب المنهجية العراقية</h1>
          <p class="text-xs text-slate-500 mt-1">جميع كتب الثالث المتوسط المعتمدة من وزارة التربية العراقية للمعاينة والتحميل المباشر.</p>
        </div>
        <input type="search" value="${esc(STATE.bookQuery)}" oninput="STATE.bookQuery=this.value;render()" placeholder="ابحث عن كتاب أو مادة..." class="input-field sm:w-72 text-xs" />
      </div>

      <div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        ${list.map(s => `
          <div class="glass-card glass-card-hover overflow-hidden flex flex-col justify-between">
            <div class="h-28 p-4 flex flex-col justify-between text-white" style="background: linear-gradient(135deg, ${esc(s.cover_color || '#0f766e')}, #0f172a)">
              <span class="text-[11px] font-bold bg-white/20 w-fit px-2.5 py-0.5 rounded-full">طبعة ${esc(s.edition_year || '2025-2026')}</span>
              <div class="font-extrabold text-base leading-tight">${esc(s.name)}</div>
            </div>
            <div class="p-4 space-y-3 flex-1 flex flex-col justify-between">
              <p class="text-xs text-slate-500">${esc(s.subtitle || '')}</p>
              <div class="space-y-2">
                <div class="flex gap-2">
                  <button onclick="openPdfModal('${esc(s.name)}','${esc(s.book_url)}')" class="btn btn-primary flex-1 text-xs py-2">معاينة PDF</button>
                  <a href="${esc(s.download_url)}" target="_blank" rel="noopener" class="btn btn-outline text-xs py-2 px-3">تحميل</a>
                </div>
                ${s.book_url_2 ? `
                  <div class="flex gap-2">
                    <button onclick="openPdfModal('${esc(s.name)} (الجزء الثاني)','${esc(s.book_url_2)}')" class="btn btn-outline flex-1 text-xs py-1.5">الجزء الثاني</button>
                    <a href="${esc(s.download_url_2)}" target="_blank" rel="noopener" class="btn btn-outline text-xs py-1.5 px-3">تحميل ج2</a>
                  </div>
                ` : ''}
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

// -------------------- 4. قسم الملازم والملخصات --------------------
async function renderMalazim(root) {
  root.innerHTML = `
    <div class="space-y-6 fade-in">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl font-black">الملازم والملخصات</h1>
          <p class="text-xs text-slate-500 mt-1">ملازم الأساتذة وملخصات الفصول المصنفة حسب المادة.</p>
        </div>
        <div class="flex gap-2 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl">
          <button onclick="STATE.malazimTab='malazim';render()" class="px-4 py-1.5 rounded-lg text-xs font-bold ${STATE.malazimTab === 'malazim' ? 'bg-teal-600 text-white' : ''}">الملازم</button>
          <button onclick="STATE.malazimTab='summaries';render()" class="px-4 py-1.5 rounded-lg text-xs font-bold ${STATE.malazimTab === 'summaries' ? 'bg-teal-600 text-white' : ''}">الملخصات</button>
        </div>
      </div>

      <div class="flex flex-wrap gap-3">
        <select onchange="STATE.malazimFilterSubj=this.value;loadMalazimAndSummaries()" class="input-field sm:w-56 text-xs font-bold">
          <option value="">جميع المواد</option>
          ${STATE.subjects.map(s => `<option value="${s.id}" ${STATE.malazimFilterSubj === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
        </select>
        <input type="search" value="${esc(STATE.malazimQuery)}" oninput="STATE.malazimQuery=this.value;loadMalazimAndSummaries()" placeholder="بحث..." class="input-field sm:w-64 text-xs" />
      </div>

      <div id="malazim-grid" class="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div class="text-xs text-slate-500">جاري التحميل...</div>
      </div>
    </div>
  `;
  await loadMalazimAndSummaries();
}

async function loadMalazimAndSummaries() {
  const grid = document.getElementById('malazim-grid');
  if (!grid) return;
  const q = `&subject_id=${encodeURIComponent(STATE.malazimFilterSubj)}&q=${encodeURIComponent(STATE.malazimQuery)}`;
  if (STATE.malazimTab === 'malazim') {
    const res = await apiFetch('malazim_list', { query: q });
    grid.innerHTML = res.malazim.length ? res.malazim.map(m => `
      <div class="glass-card p-4 space-y-3 flex flex-col justify-between">
        <div>
          <span class="badge badge-ai mb-2">${esc(m.subject_name || m.subject_id)}</span>
          <h3 class="font-extrabold text-sm">${esc(m.title)}</h3>
          <div class="text-xs text-teal-600 font-bold mt-0.5">${esc(m.teacher_name)}</div>
          <p class="text-xs text-slate-500 mt-1.5">${esc(m.description || '')}</p>
        </div>
        <div class="flex gap-2 pt-2">
          <button onclick="openPdfModal('${esc(m.title)}','${esc(m.file_url)}')" class="btn btn-primary flex-1 text-xs py-2">معاينة</button>
          <a href="${esc(m.file_url)}" target="_blank" onclick="apiFetch('malazim_download',{body:{id:${m.id}}})" class="btn btn-outline text-xs py-2 px-3">تحميل (${m.downloads})</a>
        </div>
      </div>
    `).join('') : '<div class="glass-card p-8 text-center text-xs text-slate-500 col-span-full">لا توجد ملازم مضافة حالياً ضمن هذا التصنيف. يمكن للمالك إضافتها من لوحة الإدارة.</div>';
  } else {
    const res = await apiFetch('summaries_list', { query: q });
    grid.innerHTML = res.summaries.length ? res.summaries.map(sm => `
      <div class="glass-card p-4 space-y-3 flex flex-col justify-between">
        <div>
          <span class="badge badge-official mb-2">${esc(sm.subject_name || sm.subject_id)} — الفصل ${sm.chapter}</span>
          <h3 class="font-extrabold text-sm">${esc(sm.title)}</h3>
          <p class="text-xs text-slate-500 mt-1.5">${esc(sm.description || '')}</p>
        </div>
        <div class="flex gap-2 pt-2">
          <button onclick="openPdfModal('${esc(sm.title)}','${esc(sm.file_url)}')" class="btn btn-primary flex-1 text-xs py-2">معاينة</button>
          <a href="${esc(sm.file_url)}" target="_blank" onclick="apiFetch('summary_download',{body:{id:${sm.id}}})" class="btn btn-outline text-xs py-2 px-3">تحميل (${sm.downloads})</a>
        </div>
      </div>
    `).join('') : '<div class="glass-card p-8 text-center text-xs text-slate-500 col-span-full">لا توجد ملخصات مضافة حالياً ضمن هذا التصنيف.</div>';
  }
}

// -------------------- 5. الدردشة الطلابية الجماعية + البوت --------------------
async function renderChat(root) {
  root.innerHTML = `
    <div class="glass-card flex flex-col h-[76vh] overflow-hidden fade-in">
      <div class="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
        <div>
          <h1 class="font-extrabold text-base">الدردشة الطلابية الجماعية</h1>
          <p class="text-[11px] text-slate-500">تجربة تواصل فورية مع الزملاء والمشرفين وبوت المنصة (اكتب /اوامر)</p>
        </div>
        <div class="flex gap-1.5 flex-wrap">
          <button onclick="sendBotQuick('/اوامر')" class="btn btn-outline py-1 px-2.5 text-[11px]">/اوامر</button>
          <button onclick="sendBotQuick('/موعد')" class="btn btn-outline py-1 px-2.5 text-[11px]">/موعد</button>
          <button onclick="sendBotQuick('/نصيحة')" class="btn btn-outline py-1 px-2.5 text-[11px]">/نصيحة</button>
        </div>
      </div>

      <div id="chat-pinned-bar" class="hidden px-4 py-2 bg-teal-500/10 border-b border-teal-500/20 text-xs font-semibold"></div>

      <div id="chat-feed" class="flex-1 overflow-y-auto p-4 space-y-3 chat-scroll"></div>

      <div id="chat-reply-preview" class="hidden px-4 py-2 bg-slate-100 dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 text-xs flex items-center justify-between"></div>

      <form onsubmit="submitChatMsg(event)" class="p-3 border-t border-slate-200 dark:border-slate-800 flex gap-2">
        <input id="chat-input" type="text" placeholder="${STATE.user ? 'اكتب رسالتك أو أمراً للبوت (/اوامر)...' : 'سجّل الدخول للمشاركة في الدردشة...'}" ${STATE.user ? '' : 'disabled'} class="input-field text-xs" />
        <button type="submit" ${STATE.user ? '' : 'disabled'} class="btn btn-primary text-xs px-5">إرسال</button>
      </form>
    </div>
  `;

  STATE.chatLastId = 0;
  STATE.chatMessages = [];
  await pollChatMessages();
  STATE.chatPollHandle = setInterval(pollChatMessages, 2500);
}

async function pollChatMessages() {
  const feed = document.getElementById('chat-feed');
  if (!feed) return;
  try {
    const res = await apiFetch('chat_messages', { query: `&after_id=${STATE.chatLastId}` });
    if (res.messages.length > 0) {
      STATE.chatMessages.push(...res.messages);
      STATE.chatLastId = res.messages[res.messages.length - 1].id;
      drawChatMessages();
      feed.scrollTop = feed.scrollHeight;
    }
    const pBar = document.getElementById('chat-pinned-bar');
    if (pBar) {
      if (res.pinned.length > 0) {
        pBar.classList.remove('hidden');
        pBar.innerHTML = `📌 مثبت: ${esc(res.pinned[0].content)}`;
      } else {
        pBar.classList.add('hidden');
      }
    }
  } catch (_) {}
}

function drawChatMessages() {
  const feed = document.getElementById('chat-feed');
  if (!feed) return;
  const isMod = STATE.user && (STATE.user.role === 'owner' || STATE.user.role === 'moderator');

  feed.innerHTML = STATE.chatMessages.map(m => {
    const isMine = STATE.user && Number(m.user_id) === Number(STATE.user.id);
    const badge = m.is_bot ? '<span class="badge badge-bot">بوت المنصة</span>' :
      m.role === 'owner' ? '<span class="badge badge-owner">المالك</span>' :
      m.role === 'moderator' ? '<span class="badge badge-mod">مشرف</span>' : '';

    return `
      <div class="flex gap-2.5 ${isMine ? 'flex-row-reverse' : ''}">
        <div class="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
          ${m.is_bot ? '🤖' : m.avatar_url ? `<img src="${esc(m.avatar_url)}" class="w-full h-full object-cover" />` : esc((m.user_name || 'ط').charAt(0))}
        </div>
        <div class="max-w-[78%] rounded-2xl p-3 text-xs space-y-1 ${m.is_bot ? 'bg-teal-500/10 border border-teal-500/25' : isMine ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="font-extrabold">${m.is_bot ? 'بوت المنصة الذكي' : esc(m.user_name || 'طالب')}</span>
            ${badge}
            <span class="text-[10px] opacity-70">${esc((m.created_at || '').slice(11, 16))}</span>
          </div>
          ${m.reply_content ? `<div class="p-1.5 rounded-lg bg-black/10 text-[11px] truncate">رداً على ${m.reply_is_bot ? 'البوت' : esc(m.reply_user_name || '')}: ${esc(m.reply_content)}</div>` : ''}
          <div class="whitespace-pre-line leading-relaxed">${esc(m.content)}</div>
          ${STATE.user ? `
            <div class="flex gap-2 pt-1 text-[10px] opacity-80">
              <button onclick="setChatReply(${m.id}, '${esc(m.is_bot ? 'البوت' : (m.user_name || ''))}')" class="hover:underline">رد</button>
              ${!m.is_bot && !isMine ? `<button onclick="reportChatMsg(${m.id})" class="hover:underline">إبلاغ</button>` : ''}
              ${isMod ? `<button onclick="pinChatMsg(${m.id}, ${m.is_pinned ? 0 : 1})" class="hover:underline">${m.is_pinned ? 'إلغاء التثبيت' : 'تثبيت'}</button>` : ''}
              ${(isMine || isMod) ? `<button onclick="deleteChatMsg(${m.id})" class="hover:underline text-red-400">حذف</button>` : ''}
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }).join('');
}

function setChatReply(id, name) {
  STATE.chatReplyTo = { id, name };
  const bar = document.getElementById('chat-reply-preview');
  bar.classList.remove('hidden');
  bar.innerHTML = `<span>الرد على: <b>${esc(name)}</b></span><button onclick="STATE.chatReplyTo=null;this.parentElement.classList.add('hidden')" class="text-red-500 font-bold">✕</button>`;
}

async function sendBotQuick(cmd) {
  if (!STATE.user) return openAuthModal('login');
  await apiFetch('chat_send', { body: { content: cmd } });
  await pollChatMessages();
}

async function submitChatMsg(e) {
  e.preventDefault();
  const inp = document.getElementById('chat-input');
  const txt = inp.value.trim();
  if (!txt) return;
  try {
    await apiFetch('chat_send', { body: { content: txt, reply_to_id: STATE.chatReplyTo?.id || null } });
    inp.value = '';
    STATE.chatReplyTo = null;
    document.getElementById('chat-reply-preview')?.classList.add('hidden');
    await pollChatMessages();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function pinChatMsg(id, pin) {
  await apiFetch('chat_pin', { body: { id, pin } });
  STATE.chatLastId = 0; STATE.chatMessages = [];
  await pollChatMessages();
}

async function deleteChatMsg(id) {
  await apiFetch('chat_delete', { body: { id } });
  STATE.chatMessages = STATE.chatMessages.filter(m => m.id !== id);
  drawChatMessages();
}

async function reportChatMsg(id) {
  const reason = prompt('سبب الإبلاغ عن هذه الرسالة:', 'محتوى غير لائق أو سبام');
  if (!reason) return;
  await apiFetch('chat_report', { body: { message_id: id, reason } });
  toast('تم إرسال البلاغ للمشرفين', 'success');
}

// -------------------- 6. المعلم الذكي (متصل بـ api_proxy.php القديم) --------------------
function renderAiTutor(root) {
  root.innerHTML = `
    <div class="glass-card flex flex-col h-[76vh] overflow-hidden fade-in">
      <div class="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <div>
          <h1 class="font-extrabold text-base">المعلم الذكي — مساعد المنهج العراقي</h1>
          <p class="text-[11px] text-slate-500">اسأل عن أي قاعدة أو مسألة أو تعريف في منهج الثالث المتوسط.</p>
        </div>
      </div>
      <div id="ai-chat-feed" class="flex-1 overflow-y-auto p-4 space-y-3 chat-scroll">
        ${STATE.aiMessages.map(m => `
          <div class="flex ${m.role === 'user' ? 'justify-start' : 'justify-end'}">
            <div class="max-w-[82%] p-3.5 rounded-2xl text-xs leading-relaxed whitespace-pre-line ${m.role === 'user' ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}">${esc(m.text)}</div>
          </div>
        `).join('')}
      </div>
      <form onsubmit="submitAiTutor(event)" class="p-3 border-t border-slate-200 dark:border-slate-800 flex gap-2">
        <input id="ai-input" type="text" placeholder="اكتب سؤالك الدراسي هنا..." class="input-field text-xs" ${STATE.aiBusy ? 'disabled' : ''} />
        <button type="submit" class="btn btn-primary text-xs px-5" ${STATE.aiBusy ? 'disabled' : ''}>${STATE.aiBusy ? 'يفكر...' : 'اسأل'}</button>
      </form>
    </div>
  `;
}

async function submitAiTutor(e) {
  e.preventDefault();
  const inp = document.getElementById('ai-input');
  const txt = inp.value.trim();
  if (!txt || STATE.aiBusy) return;
  STATE.aiMessages.push({ role: 'user', text: txt });
  STATE.aiBusy = true;
  render();
  try {
    const res = await fetch('api_proxy.php?action=gemini', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: `أنت معلم عراقي للثالث المتوسط. أجب باختصار ودقة:\n${txt}` })
    });
    const j = await res.json();
    STATE.aiMessages.push({ role: 'assistant', text: j.ok ? j.text : 'تعذر الاتصال بالمساعد الذكي حالياً، جرب قسم امتحني أو الكتب.' });
  } catch (_) {
    STATE.aiMessages.push({ role: 'assistant', text: 'المعلم الذكي غير متصل بالإنترنت حالياً.' });
  }
  STATE.aiBusy = false;
  render();
}

// -------------------- 7. الملف الشخصي والإحصائيات --------------------
async function renderProfile(root) {
  if (!STATE.user) {
    root.innerHTML = `<div class="glass-card p-8 text-center space-y-3"><h2 class="font-bold">يرجى تسجيل الدخول لعرض ملفك الشخصي</h2><button onclick="openAuthModal('login')" class="btn btn-primary text-xs">تسجيل الدخول</button></div>`;
    return;
  }
  if (!STATE.statsData) {
    try { STATE.statsData = await apiFetch('stats'); } catch (_) {}
  }
  const u = STATE.user;
  const sum = STATE.statsData?.summary || { total_exams: 0, best_score: 0, average_score: 0, weak_topics: [], achievements: [], subjects_practiced: {} };
  const attempts = STATE.statsData?.attempts || [];
  const prefs = u.notification_prefs || { malzama: true, book: true, exam: true, announcement: true, reminder: true };
  const recentBars = attempts.slice(0, 8).reverse();

  root.innerHTML = `
    <div class="space-y-6 fade-in">
      <div class="glass-card p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div class="flex items-center gap-4">
          <div class="w-16 h-16 rounded-2xl bg-gradient-to-br from-teal-600 to-blue-600 text-white flex items-center justify-center font-black text-2xl overflow-hidden">
            ${u.avatar_url ? `<img src="${esc(u.avatar_url)}" class="w-full h-full object-cover" />` : esc(u.full_name.charAt(0))}
          </div>
          <div>
            <h1 class="text-xl font-black">${esc(u.full_name)}</h1>
            <div class="text-xs text-slate-500">@${esc(u.username)} • ${esc(u.email)}</div>
            ${u.bio ? `<div class="text-xs text-slate-600 dark:text-slate-300 mt-1">${esc(u.bio)}</div>` : ''}
          </div>
        </div>
        <button onclick="logoutUser()" class="btn btn-danger text-xs">تسجيل الخروج</button>
      </div>

      <!-- الإحصائيات -->
      <div class="grid sm:grid-cols-4 gap-4">
        <div class="glass-card p-4 text-center"><div class="text-2xl font-black text-teal-600">${sum.total_exams}</div><div class="text-xs text-slate-500">الامتحانات المنجزة</div></div>
        <div class="glass-card p-4 text-center"><div class="text-2xl font-black text-blue-600">${sum.best_score}%</div><div class="text-xs text-slate-500">أفضل نتيجة</div></div>
        <div class="glass-card p-4 text-center"><div class="text-2xl font-black text-amber-600">${sum.average_score}%</div><div class="text-xs text-slate-500">متوسط الأداء</div></div>
        <div class="glass-card p-4 text-center"><div class="text-2xl font-black text-purple-600">${sum.achievements.length}</div><div class="text-xs text-slate-500">الأوسمة والإنجازات</div></div>
      </div>

      <!-- تطور الأداء بمرور الوقت والأوسمة -->
      <div class="grid lg:grid-cols-2 gap-5">
        <div class="glass-card p-5 space-y-3">
          <h2 class="font-extrabold text-base">تطور المستوى بمرور الوقت</h2>
          ${recentBars.length ? `
            <div class="flex items-end gap-2 h-36 pt-4 px-2 border-b border-slate-200 dark:border-slate-800">
              ${recentBars.map(a => `
                <div class="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                  <span class="text-[10px] font-bold">${a.percentage}%</span>
                  <div class="w-full rounded-t-lg bg-gradient-to-t from-teal-600 to-blue-500 transition-all" style="height:${Math.max(8, a.percentage)}%"></div>
                </div>
              `).join('')}
            </div>
          ` : '<p class="text-xs text-slate-500">أكمل امتحاناً واحداً على الأقل لعرض مخطط التطور.</p>'}
          ${Object.keys(sum.subjects_practiced || {}).length ? `
            <div class="flex flex-wrap gap-1.5 pt-2">
              ${Object.entries(sum.subjects_practiced).map(([k, v]) => `<span class="badge badge-ai">${esc(k)}: ${v}</span>`).join('')}
            </div>
          ` : ''}
        </div>

        <div class="glass-card p-5 space-y-3">
          <h2 class="font-extrabold text-base">الأوسمة والإنجازات</h2>
          ${sum.achievements.length ? `
            <div class="grid sm:grid-cols-2 gap-2.5">
              ${sum.achievements.map(ach => `
                <div class="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
                  <div class="font-bold text-xs">🏅 ${esc(ach.title)}</div>
                  <div class="text-[11px] text-slate-500 mt-0.5">${esc(ach.desc)}</div>
                </div>
              `).join('')}
            </div>
          ` : '<p class="text-xs text-slate-500">ابدأ أول امتحان لك للحصول على أول وسام!</p>'}
          ${sum.weak_topics.length ? `<div class="pt-2 text-xs text-amber-600 font-bold">موضوعات تحتاج إلى مراجعة: ${sum.weak_topics.map(esc).join(' • ')}</div>` : ''}
        </div>
      </div>

      <div class="grid lg:grid-cols-3 gap-5">
        <!-- سجل الامتحانات -->
        <div class="glass-card p-5 space-y-3">
          <h2 class="font-extrabold text-base">سجل الامتحانات السابقة</h2>
          ${attempts.length ? attempts.slice(0, 8).map(a => `
            <div class="p-3 rounded-xl bg-slate-100/70 dark:bg-slate-800/60 flex items-center justify-between text-xs">
              <div>
                <div class="font-bold">${esc(a.display_subject)} (${a.exam_type === 'tmh' ? 'تمهيدي' : 'وزاري'})</div>
                <div class="text-[11px] text-slate-500">${esc(a.created_at)}</div>
              </div>
              <span class="font-black text-teal-600">${a.total_score}/${a.max_score} (${a.percentage}%)</span>
            </div>
          `).join('') : '<p class="text-xs text-slate-500">لم تقم بأي امتحان بعد.</p>'}
        </div>

        <!-- إعدادات الحساب والإشعارات -->
        <form onsubmit="saveProfileForm(event)" class="glass-card p-5 space-y-3">
          <h2 class="font-extrabold text-base">بيانات الحساب والإشعارات</h2>
          <input id="prof-name" type="text" value="${esc(u.full_name)}" placeholder="الاسم الكامل" class="input-field text-xs" required />
          <input id="prof-bio" type="text" value="${esc(u.bio || '')}" placeholder="نبذة قصيرة..." class="input-field text-xs" />
          <div>
            <label class="block text-xs font-bold mb-1">تحديث الصورة الشخصية</label>
            <input id="prof-avatar" type="file" accept="image/*" class="input-field text-xs" />
          </div>
          <div class="space-y-1.5 pt-1 text-xs">
            <div class="font-bold">تفضيلات الإشعارات:</div>
            ${[['malzama', 'إشعارات الملازم الجديدة'], ['book', 'تحديثات الكتب'], ['exam', 'الامتحانات'], ['announcement', 'إعلانات الإدارة']].map(([k, lbl]) => `
              <label class="flex items-center gap-2"><input type="checkbox" id="pref-${k}" ${prefs[k] !== false ? 'checked' : ''} /> <span>${lbl}</span></label>
            `).join('')}
          </div>
          <button type="submit" class="btn btn-primary text-xs w-full">حفظ التغييرات</button>
        </form>

        <!-- تغيير كلمة المرور -->
        <form onsubmit="changeUserPassword(event)" class="glass-card p-5 space-y-3 h-fit">
          <h2 class="font-extrabold text-base">تغيير كلمة المرور</h2>
          <input id="pw-old" type="password" placeholder="كلمة المرور الحالية" class="input-field text-xs" required />
          <input id="pw-new" type="password" placeholder="كلمة المرور الجديدة (6 أحرف+)" class="input-field text-xs" required />
          <button type="submit" class="btn btn-outline text-xs w-full">تحديث كلمة المرور</button>
        </form>
      </div>
    </div>
  `;
}

async function saveProfileForm(e) {
  e.preventDefault();
  const fd = new FormData();
  fd.append('full_name', document.getElementById('prof-name').value.trim());
  fd.append('bio', document.getElementById('prof-bio').value.trim());
  const prefs = {
    malzama: !!document.getElementById('pref-malzama')?.checked,
    book: !!document.getElementById('pref-book')?.checked,
    exam: !!document.getElementById('pref-exam')?.checked,
    announcement: !!document.getElementById('pref-announcement')?.checked,
    reminder: true
  };
  fd.append('notification_prefs', JSON.stringify(prefs));
  const file = document.getElementById('prof-avatar').files[0];
  if (file) fd.append('avatar', file);
  try {
    const res = await apiFetch('profile_update', { body: fd });
    STATE.user = res.user;
    renderHeader();
    toast('تم تحديث الملف الشخصي وتفضيلات الإشعارات', 'success');
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function changeUserPassword(e) {
  e.preventDefault();
  try {
    const res = await apiFetch('profile_password', {
      body: { old_password: document.getElementById('pw-old').value, new_password: document.getElementById('pw-new').value }
    });
    toast(res.message, 'success');
    e.target.reset();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function logoutUser() {
  await apiFetch('auth_logout', { method: 'POST' }).catch(() => {});
  STATE.token = '';
  STATE.user = null;
  STATE.statsData = null;
  localStorage.removeItem('iraq3_token');
  renderHeader();
  navigate('home');
}

// -------------------- 8. لوحة تحكم المالك والمشرفين --------------------
async function renderAdmin(root) {
  if (!STATE.user || (STATE.user.role !== 'owner' && STATE.user.role !== 'moderator')) {
    return navigate('home');
  }
  const isOwner = STATE.user.role === 'owner';
  const tabs = [
    ['overview', 'نظرة عامة'],
    ['reports', 'البلاغات'],
    ['users', 'المستخدمون والمشرفون'],
    ...(isOwner ? [
      ['books', 'الكتب الدراسية'],
      ['questions', 'بنك الأسئلة'],
      ['malazim', 'الملازم والملخصات'],
      ['settings', 'موعد الامتحان والإعدادات'],
      ['bot', 'البوت والإعلانات والنصائح']
    ] : [])
  ];

  root.innerHTML = `
    <div class="space-y-5 fade-in">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h1 class="text-2xl font-black">لوحة تحكم ${isOwner ? 'المالك' : 'المشرف'}</h1>
        ${isOwner ? `<button onclick="downloadBackupJson()" class="btn btn-outline text-xs">تصدير نسخة احتياطية JSON</button>` : ''}
      </div>
      <div class="flex flex-wrap gap-1.5 bg-slate-100 dark:bg-slate-900 p-1.5 rounded-2xl">
        ${tabs.map(([k, lbl]) => `
          <button onclick="STATE.adminTab='${k}';renderAdminBody()" class="px-3.5 py-1.5 rounded-xl text-xs font-bold ${STATE.adminTab === k ? 'bg-teal-600 text-white' : ''}">${lbl}</button>
        `).join('')}
      </div>
      <div id="admin-body" class="glass-card p-5">جاري التحميل...</div>
    </div>
  `;
  await renderAdminBody();
}

async function renderAdminBody() {
  const body = document.getElementById('admin-body');
  if (!body) return;
  const tab = STATE.adminTab;

  if (tab === 'overview') {
    const res = await apiFetch('admin_overview');
    const c = res.counts;
    body.innerHTML = `
      <div class="grid sm:grid-cols-3 lg:grid-cols-6 gap-3 text-center">
        <div class="p-4 rounded-xl bg-slate-100 dark:bg-slate-800"><div class="text-2xl font-black">${c.users}</div><div class="text-xs text-slate-500">المستخدمون</div></div>
        <div class="p-4 rounded-xl bg-slate-100 dark:bg-slate-800"><div class="text-2xl font-black">${c.questions}</div><div class="text-xs text-slate-500">الأسئلة</div></div>
        <div class="p-4 rounded-xl bg-slate-100 dark:bg-slate-800"><div class="text-2xl font-black">${c.exams_taken}</div><div class="text-xs text-slate-500">الامتحانات</div></div>
        <div class="p-4 rounded-xl bg-slate-100 dark:bg-slate-800"><div class="text-2xl font-black">${c.malazim}</div><div class="text-xs text-slate-500">الملازم</div></div>
        <div class="p-4 rounded-xl bg-slate-100 dark:bg-slate-800"><div class="text-2xl font-black">${c.summaries}</div><div class="text-xs text-slate-500">الملخصات</div></div>
        <div class="p-4 rounded-xl bg-red-500/10"><div class="text-2xl font-black text-red-600">${c.pending_reports}</div><div class="text-xs text-red-600">بلاغات معلقة</div></div>
      </div>
    `;
  } else if (tab === 'books') {
    body.innerHTML = `
      <div class="grid lg:grid-cols-2 gap-5">
        <form onsubmit="saveAdminBook(event)" class="space-y-3 p-4 rounded-xl bg-slate-100/70 dark:bg-slate-800/50 h-fit">
          <h3 class="font-bold text-sm">إضافة أو تعديل كتاب دراسي</h3>
          <input id="ab-id" type="text" placeholder="معرف المادة بالإنجليزية (مثال: islamic أو geo2)" class="input-field text-xs" required />
          <input id="ab-name" type="text" placeholder="اسم المادة / الكتاب" class="input-field text-xs" required />
          <input id="ab-sub" type="text" placeholder="الوصف المختصر" class="input-field text-xs" />
          <input id="ab-year" type="text" value="2025-2026" placeholder="الطبعة / السنة" class="input-field text-xs" />
          <input id="ab-url" type="url" placeholder="رابط المعاينة (PDF / Drive Preview)" class="input-field text-xs" />
          <input id="ab-dl" type="url" placeholder="رابط التحميل المباشر" class="input-field text-xs" />
          <button type="submit" class="btn btn-primary text-xs">حفظ الكتاب</button>
        </form>
        <div class="space-y-2">
          <h3 class="font-bold text-sm">الكتب الحالية (${STATE.subjects.length})</h3>
          ${STATE.subjects.map(s => `
            <div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
              <div><b>${esc(s.name)}</b> <span class="text-slate-500">(${esc(s.id)})</span></div>
              <div class="flex gap-1.5">
                <button onclick="fillBookForm('${esc(s.id)}')" class="btn btn-outline py-1 px-2 text-[11px]">تعديل</button>
                <button onclick="deleteAdminBook('${esc(s.id)}')" class="btn btn-danger py-1 px-2 text-[11px]">حذف</button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  } else if (tab === 'settings') {
    body.innerHTML = `
      <div class="grid lg:grid-cols-2 gap-6">
        <form onsubmit="saveAdminSettings(event)" class="space-y-4">
          <h3 class="font-extrabold text-sm">تعديل موعد الامتحان الخارجي وإعدادات المنصة</h3>
          <div>
            <label class="block text-xs font-bold mb-1">تاريخ الامتحان (ISO 8601)</label>
            <input id="set-exam-date" type="text" value="${esc(STATE.settings.exam_date || '2027-02-10T08:00:00+03:00')}" class="input-field text-xs font-mono" />
          </div>
          <div>
            <label class="block text-xs font-bold mb-1">عنوان موعد الامتحان</label>
            <input id="set-exam-label" type="text" value="${esc(STATE.settings.exam_date_label || '')}" class="input-field text-xs" />
          </div>
          <div>
            <label class="block text-xs font-bold mb-1">رسالة الترحيب بالرئيسية</label>
            <textarea id="set-welcome" rows="3" class="input-field text-xs">${esc(STATE.settings.welcome_message || '')}</textarea>
          </div>
          <button type="submit" class="btn btn-primary text-xs">حفظ الإعدادات</button>
        </form>
        <div class="space-y-3 p-4 rounded-xl bg-slate-100/70 dark:bg-slate-800/50 h-fit">
          <h3 class="font-extrabold text-sm">استيراد بيانات النسخة القديمة (data.json)</h3>
          <p class="text-xs text-slate-500">يمكنك رفع ملف data.json المصدّر من المنصة القديمة لاستيراد الأسئلة والنصائح دون حذف البيانات الحالية.</p>
          <input type="file" accept=".json" onchange="importLegacyDataFile(event)" class="input-field text-xs" />
        </div>
      </div>
    `;
  } else if (tab === 'users') {
    const res = await apiFetch('admin_users');
    const isOwner = STATE.user.role === 'owner';
    body.innerHTML = `
      <div class="space-y-2.5">
        ${res.users.map(u => `
          <div class="p-3 rounded-xl bg-slate-100/70 dark:bg-slate-800/60 space-y-2 text-xs">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <b>${esc(u.full_name)}</b> (@${esc(u.username)}) — <span class="badge badge-ai">${esc(u.role)}</span>
                ${u.is_banned ? '<span class="badge badge-warn">محظور</span>' : ''}
              </div>
              ${u.role !== 'owner' ? `
                <div class="flex gap-1.5">
                  <button onclick="adminBanUser(${u.id}, ${u.is_banned ? 0 : 1})" class="btn btn-outline py-1 px-2.5 text-[11px]">${u.is_banned ? 'فك الحظر' : 'حظر'}</button>
                  ${isOwner ? `<button onclick="adminToggleMod(${u.id}, '${u.role === 'moderator' ? 'student' : 'moderator'}')" class="btn btn-primary py-1 px-2.5 text-[11px]">${u.role === 'moderator' ? 'إلغاء الإشراف' : 'تعيين مشرف'}</button>` : ''}
                </div>
              ` : ''}
            </div>
            ${isOwner && u.role === 'moderator' ? `
              <div class="flex flex-wrap gap-3 pt-1 text-[11px] text-slate-600 dark:text-slate-300">
                ${[['manage_chat', 'إدارة الدردشة'], ['delete_messages', 'حذف الرسائل'], ['review_reports', 'مراجعة البلاغات'], ['help_students', 'مساعدة الطلاب']].map(([pk, pl]) => `
                  <label class="flex items-center gap-1"><input type="checkbox" ${u.permissions?.[pk] ? 'checked' : ''} onchange="updateModPerm(${u.id}, '${pk}', this.checked, ${JSON.stringify(u.permissions || {}).replace(/"/g, '&quot;')})" /> ${pl}</label>
                `).join('')}
              </div>
            ` : ''}
          </div>
        `).join('')}
      </div>
    `;
  } else if (tab === 'reports') {
    const res = await apiFetch('admin_reports');
    body.innerHTML = res.reports.length ? `<div class="space-y-2.5">${res.reports.map(r => `
      <div class="p-3 rounded-xl bg-slate-100/70 dark:bg-slate-800/60 text-xs space-y-1.5">
        <div class="flex justify-between"><b>مُبلّغ عنه: ${esc(r.offending_user_name || 'مستخدم')}</b><span class="badge badge-warn">${esc(r.status)}</span></div>
        <div class="p-2 rounded bg-black/5 dark:bg-white/5">${esc(r.message_content)}</div>
        <div class="text-slate-500">السبب: ${esc(r.reason)}</div>
        ${r.status === 'pending' ? `
          <div class="flex gap-2">
            <button onclick="resolveReport(${r.id}, true)" class="btn btn-danger py-1 px-3 text-[11px]">حذف الرسالة وإغلاق</button>
            <button onclick="resolveReport(${r.id}, false)" class="btn btn-outline py-1 px-3 text-[11px]">تجاهل البلاغ</button>
          </div>
        ` : ''}
      </div>
    `).join('')}</div>` : '<p class="text-xs text-slate-500">لا توجد بلاغات حالياً.</p>';
  } else if (tab === 'questions') {
    const res = await apiFetch('questions');
    body.innerHTML = `
      <div class="space-y-4">
        <form onsubmit="saveAdminQuestion(event)" class="grid sm:grid-cols-2 gap-3 p-4 rounded-xl bg-slate-100/70 dark:bg-slate-800/50">
          <select id="aq-subj" class="input-field text-xs">${STATE.subjects.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select>
          <select id="aq-type" class="input-field text-xs">
            <option value="mcq">اختيار من متعدد</option><option value="tf">صح وخطأ</option>
            <option value="blank">فراغ</option><option value="def">تعريف</option>
            <option value="explain">تعليل</option><option value="compare">مقارنة</option>
          </select>
          <select id="aq-source" class="input-field text-xs"><option value="official">سؤال رسمي موثق</option><option value="ai_pattern">سؤال تدريبي بالنمط الوزاري</option></select>
          <input id="aq-chapter" type="number" min="1" value="1" placeholder="الفصل" class="input-field text-xs" />
          <input id="aq-prompt" type="text" placeholder="نص السؤال..." class="input-field text-xs sm:col-span-2" required />
          <input id="aq-options" type="text" placeholder="الخيارات (للاختياري افصلها بـ | )" class="input-field text-xs sm:col-span-2" />
          <input id="aq-answer" type="text" placeholder="الإجابة النموذجية الصحيحة" class="input-field text-xs" required />
          <input id="aq-year" type="number" placeholder="السنة (مثال 2025)" class="input-field text-xs" />
          <button type="submit" class="btn btn-primary text-xs sm:col-span-2">إضافة سؤال لبنك الأسئلة</button>
        </form>
        <div class="text-xs font-bold">الأسئلة المحفوظة (${res.questions.length})</div>
        <div class="space-y-2 max-h-80 overflow-y-auto">
          ${res.questions.slice(0, 60).map(q => `
            <div class="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
              <div class="truncate"><b>[${esc(q.subject_id)}]</b> ${esc(q.prompt)}</div>
              <button onclick="deleteAdminQuestion(${q.id})" class="btn btn-danger py-1 px-2 text-[10px]">حذف</button>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  } else if (tab === 'malazim') {
    const [mRes, sRes] = await Promise.all([apiFetch('malazim_list'), apiFetch('summaries_list')]);
    body.innerHTML = `
      <div class="space-y-6">
        <div class="grid lg:grid-cols-2 gap-5">
          <form onsubmit="saveAdminMalzama(event)" class="space-y-3 p-4 rounded-xl bg-slate-100/70 dark:bg-slate-800/50">
            <h3 class="font-bold text-sm">إضافة ملزمة PDF جديدة</h3>
            <select id="am-subj" class="input-field text-xs">${STATE.subjects.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select>
            <input id="am-title" type="text" placeholder="اسم الملزمة" class="input-field text-xs" required />
            <input id="am-teacher" type="text" placeholder="اسم المدرس" class="input-field text-xs" />
            <input id="am-url" type="url" placeholder="رابط PDF (أو ارفع ملفاً أدناه)" class="input-field text-xs" />
            <input id="am-file" type="file" accept="application/pdf" class="input-field text-xs" />
            <button type="submit" class="btn btn-primary text-xs">حفظ ونشر الملزمة</button>
          </form>
          <form onsubmit="saveAdminSummary(event)" class="space-y-3 p-4 rounded-xl bg-slate-100/70 dark:bg-slate-800/50">
            <h3 class="font-bold text-sm">إضافة ملخص PDF جديد</h3>
            <select id="as-subj" class="input-field text-xs">${STATE.subjects.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select>
            <input id="as-ch" type="number" min="1" value="1" placeholder="رقم الفصل" class="input-field text-xs" />
            <input id="as-title" type="text" placeholder="عنوان الملخص" class="input-field text-xs" required />
            <input id="as-url" type="url" placeholder="رابط PDF (أو ارفع ملفاً أدناه)" class="input-field text-xs" />
            <input id="as-file" type="file" accept="application/pdf" class="input-field text-xs" />
            <button type="submit" class="btn btn-primary text-xs">حفظ الملخص</button>
          </form>
        </div>
        <div class="grid lg:grid-cols-2 gap-5 text-xs">
          <div class="space-y-2">
            <h4 class="font-bold">الملازم المنشورة (${mRes.malazim.length})</h4>
            ${mRes.malazim.map(m => `<div class="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 flex justify-between items-center"><span>${esc(m.title)}</span><button onclick="deleteAdminMalzama(${m.id})" class="btn btn-danger py-1 px-2 text-[10px]">حذف</button></div>`).join('')}
          </div>
          <div class="space-y-2">
            <h4 class="font-bold">الملخصات المنشورة (${sRes.summaries.length})</h4>
            ${sRes.summaries.map(sm => `<div class="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 flex justify-between items-center"><span>${esc(sm.title)}</span><button onclick="deleteAdminSummary(${sm.id})" class="btn btn-danger py-1 px-2 text-[10px]">حذف</button></div>`).join('')}
          </div>
        </div>
      </div>
    `;
  } else if (tab === 'bot') {
    const res = await apiFetch('bot_commands');
    body.innerHTML = `
      <div class="grid lg:grid-cols-2 gap-5">
        <div class="space-y-3">
          <h3 class="font-bold text-sm">أوامر البوت التلقائي</h3>
          ${res.commands.map(bc => `
            <form onsubmit="saveBotCmd(event, ${bc.id})" class="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
              <div class="font-bold text-teal-600">${esc(bc.command_trigger)} — ${esc(bc.title)}</div>
              <textarea name="resp" rows="2" class="input-field text-xs">${esc(bc.response_text)}</textarea>
              <input type="hidden" name="trig" value="${esc(bc.command_trigger)}" />
              <input type="hidden" name="title" value="${esc(bc.title)}" />
              <button type="submit" class="btn btn-outline py-1 px-3 text-[11px]">تحديث الرد</button>
            </form>
          `).join('')}
        </div>
        <div class="space-y-5">
          <form onsubmit="sendAdminAnnouncement(event)" class="space-y-3 p-4 rounded-xl bg-slate-100/70 dark:bg-slate-800/50">
            <h3 class="font-bold text-sm">نشر إعلان وإشعار عام للطلاب</h3>
            <input id="an-title" type="text" placeholder="عنوان الإعلان" class="input-field text-xs" required />
            <textarea id="an-body" rows="2" placeholder="نص الإعلان..." class="input-field text-xs" required></textarea>
            <button type="submit" class="btn btn-primary text-xs">إرسال الإعلان والإشعار</button>
          </form>
          <form onsubmit="saveAdminTip(event)" class="space-y-3 p-4 rounded-xl bg-slate-100/70 dark:bg-slate-800/50">
            <h3 class="font-bold text-sm">إضافة نصيحة دراسية</h3>
            <input id="tip-cat" type="text" placeholder="التصنيف (مثال: تنظيم الوقت)" class="input-field text-xs" required />
            <input id="tip-title" type="text" placeholder="عنوان النصيحة" class="input-field text-xs" required />
            <textarea id="tip-body" rows="2" placeholder="محتوى النصيحة..." class="input-field text-xs" required></textarea>
            <button type="submit" class="btn btn-outline text-xs">إضافة النصيحة</button>
          </form>
        </div>
      </div>
    `;
  }
}

function fillBookForm(id) {
  const s = STATE.subjects.find(x => x.id === id);
  if (!s) return;
  document.getElementById('ab-id').value = s.id;
  document.getElementById('ab-name').value = s.name;
  document.getElementById('ab-sub').value = s.subtitle || '';
  document.getElementById('ab-year').value = s.edition_year || '2025-2026';
  document.getElementById('ab-url').value = s.book_url || '';
  document.getElementById('ab-dl').value = s.download_url || '';
}

async function saveAdminBook(e) {
  e.preventDefault();
  await apiFetch('book_save', {
    body: {
      id: document.getElementById('ab-id').value.trim(),
      name: document.getElementById('ab-name').value.trim(),
      subtitle: document.getElementById('ab-sub').value.trim(),
      edition_year: document.getElementById('ab-year').value.trim(),
      book_url: document.getElementById('ab-url').value.trim(),
      download_url: document.getElementById('ab-dl').value.trim()
    }
  });
  toast('تم حفظ الكتاب بنجاح', 'success');
  await bootstrapApp();
  renderAdminBody();
}

async function deleteAdminBook(id) {
  if (!confirm('حذف هذا الكتاب؟')) return;
  await apiFetch('book_delete', { body: { id } });
  await bootstrapApp();
  renderAdminBody();
}

async function updateModPerm(user_id, key, val, currentPerms) {
  const perms = Object.assign({}, currentPerms || {}, { [key]: val });
  await apiFetch('admin_user_update', { body: { user_id, role: 'moderator', permissions: perms } });
  toast('تم تحديث صلاحية المشرف', 'success');
}

async function importLegacyDataFile(e) {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const json = JSON.parse(await file.text());
    const res = await apiFetch('admin_import_legacy', { body: json });
    toast(`تم استيراد ${res.imported.questions} سؤال و ${res.imported.tips} نصيحة`, 'success');
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function saveAdminSettings(e) {
  e.preventDefault();
  await apiFetch('admin_settings_save', {
    body: {
      exam_date: document.getElementById('set-exam-date').value.trim(),
      exam_date_label: document.getElementById('set-exam-label').value.trim(),
      welcome_message: document.getElementById('set-welcome').value.trim()
    }
  });
  toast('تم حفظ الإعدادات وتحديث العداد', 'success');
  await bootstrapApp();
}

async function adminBanUser(user_id, is_banned) {
  await apiFetch('admin_user_update', { body: { user_id, is_banned } });
  toast('تم تحديث حالة المستخدم', 'success');
  renderAdminBody();
}

async function adminToggleMod(user_id, role) {
  await apiFetch('admin_user_update', {
    body: { user_id, role, permissions: role === 'moderator' ? { manage_chat: true, delete_messages: true, review_reports: true, help_students: true } : {} }
  });
  toast('تم تحديث صلاحيات المستخدم', 'success');
  renderAdminBody();
}

async function resolveReport(id, delete_message) {
  await apiFetch('admin_report_resolve', { body: { id, status: 'resolved', delete_message } });
  toast('تمت معالجة البلاغ', 'success');
  renderAdminBody();
}

async function saveAdminQuestion(e) {
  e.preventDefault();
  const optsRaw = document.getElementById('aq-options').value.trim();
  const qType = document.getElementById('aq-type').value;
  const options = qType === 'tf' ? ['صح', 'خطأ'] : (optsRaw ? optsRaw.split('|').map(x => x.trim()) : null);
  await apiFetch('question_save', {
    body: {
      subject_id: document.getElementById('aq-subj').value,
      q_type: qType,
      source_type: document.getElementById('aq-source').value,
      chapter: Number(document.getElementById('aq-chapter').value || 1),
      prompt: document.getElementById('aq-prompt').value.trim(),
      options,
      correct_answer: document.getElementById('aq-answer').value.trim(),
      year: document.getElementById('aq-year').value || null
    }
  });
  toast('تمت إضافة السؤال بنجاح', 'success');
  renderAdminBody();
}

async function deleteAdminQuestion(id) {
  await apiFetch('question_delete', { body: { id } });
  renderAdminBody();
}

async function saveAdminMalzama(e) {
  e.preventDefault();
  const fd = new FormData();
  fd.append('subject_id', document.getElementById('am-subj').value);
  fd.append('title', document.getElementById('am-title').value.trim());
  fd.append('teacher_name', document.getElementById('am-teacher').value.trim());
  fd.append('file_url', document.getElementById('am-url').value.trim());
  const f = document.getElementById('am-file').files[0];
  if (f) fd.append('file', f);
  await apiFetch('malazim_save', { body: fd });
  toast('تم نشر الملزمة وإرسال إشعار للطلاب', 'success');
  e.target.reset();
  renderAdminBody();
}

async function deleteAdminMalzama(id) {
  await apiFetch('malazim_delete', { body: { id } });
  renderAdminBody();
}

async function saveAdminSummary(e) {
  e.preventDefault();
  const fd = new FormData();
  fd.append('subject_id', document.getElementById('as-subj').value);
  fd.append('chapter', document.getElementById('as-ch').value);
  fd.append('title', document.getElementById('as-title').value.trim());
  fd.append('file_url', document.getElementById('as-url').value.trim());
  const f = document.getElementById('as-file').files[0];
  if (f) fd.append('file', f);
  await apiFetch('summary_save', { body: fd });
  toast('تم حفظ الملخص بنجاح', 'success');
  e.target.reset();
  renderAdminBody();
}

async function deleteAdminSummary(id) {
  await apiFetch('summary_delete', { body: { id } });
  renderAdminBody();
}

async function saveBotCmd(e, id) {
  e.preventDefault();
  const fd = new FormData(e.target);
  await apiFetch('bot_command_save', {
    body: { id, command_trigger: fd.get('trig'), title: fd.get('title'), response_text: fd.get('resp') }
  });
  toast('تم تحديث رد البوت', 'success');
}

async function sendAdminAnnouncement(e) {
  e.preventDefault();
  await apiFetch('admin_announcement_save', {
    body: { title: document.getElementById('an-title').value.trim(), body: document.getElementById('an-body').value.trim(), priority: 'important' }
  });
  toast('تم نشر الإعلان وإرسال الإشعار', 'success');
  e.target.reset();
  bootstrapApp();
}

async function saveAdminTip(e) {
  e.preventDefault();
  await apiFetch('admin_tip_save', {
    body: {
      category: document.getElementById('tip-cat').value.trim(),
      title: document.getElementById('tip-title').value.trim(),
      body: document.getElementById('tip-body').value.trim()
    }
  });
  toast('تمت إضافة النصيحة الدراسية', 'success');
  e.target.reset();
  bootstrapApp();
}

async function downloadBackupJson() {
  const res = await apiFetch('admin_backup');
  const blob = new Blob([JSON.stringify(res.backup, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `iraq3edu-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
}

// -------------------- 9. النوافذ المنبثقة (PDF / Auth / Notifications) --------------------
function openPdfModal(title, url) {
  document.getElementById('pdf-modal-title').textContent = title;
  document.getElementById('pdf-modal-ext').href = url;
  document.getElementById('pdf-modal-frame').src = url;
  document.getElementById('pdf-modal').classList.remove('hidden');
}

function closePdfModal() {
  document.getElementById('pdf-modal-frame').src = 'about:blank';
  document.getElementById('pdf-modal').classList.add('hidden');
}

function openAuthModal(mode = 'login') {
  const body = document.getElementById('auth-modal-body');
  if (mode === 'login') {
    body.innerHTML = `
      <h2 class="text-lg font-black mb-1">تسجيل الدخول</h2>
      <p class="text-xs text-slate-500 mb-4">ادخل بحسابك للوصول للامتحانات والدردشة وسجل الدرجات.</p>
      <form onsubmit="submitLogin(event)" class="space-y-3">
        <input id="l-user" type="text" placeholder="اسم المستخدم أو البريد الإلكتروني" class="input-field text-xs" required />
        <input id="l-pass" type="password" placeholder="كلمة المرور" class="input-field text-xs" required />
        <button type="submit" class="btn btn-primary w-full text-xs">دخول</button>
      </form>
      <div class="flex justify-between text-xs mt-4">
        <button onclick="openAuthModal('register')" class="text-teal-600 font-bold">إنشاء حساب جديد</button>
        <button onclick="openAuthModal('forgot')" class="text-slate-500 hover:underline">نسيت كلمة المرور؟</button>
      </div>
    `;
  } else if (mode === 'register') {
    body.innerHTML = `
      <h2 class="text-lg font-black mb-1">إنشاء حساب طالب جديد</h2>
      <p class="text-xs text-slate-500 mb-4">حساب واحد يفتح لك الموقع وتطبيق الأندرويد معاً.</p>
      <form onsubmit="submitRegister(event)" class="space-y-3">
        <input id="r-name" type="text" placeholder="الاسم الكامل" class="input-field text-xs" required />
        <input id="r-user" type="text" placeholder="اسم المستخدم (بالإنكليزية بدون مسافات)" class="input-field text-xs" required />
        <input id="r-email" type="email" placeholder="البريد الإلكتروني" class="input-field text-xs" required />
        <input id="r-pass" type="password" placeholder="كلمة المرور (6 أحرف فأكثر)" class="input-field text-xs" required />
        <button type="submit" class="btn btn-primary w-full text-xs">إنشاء الحساب</button>
      </form>
      <div class="text-center text-xs mt-4">
        <button onclick="openAuthModal('login')" class="text-teal-600 font-bold">لديك حساب بالفعل؟ تسجيل الدخول</button>
      </div>
    `;
  } else {
    body.innerHTML = `
      <h2 class="text-lg font-black mb-1">استعادة كلمة المرور</h2>
      <form onsubmit="submitForgot(event)" class="space-y-3 mt-3">
        <input id="f-email" type="email" placeholder="البريد الإلكتروني المسجل" class="input-field text-xs" required />
        <button type="submit" class="btn btn-primary w-full text-xs">إرسال رمز الاستعادة</button>
      </form>
    `;
  }
  document.getElementById('auth-modal').classList.remove('hidden');
}

function closeAuthModal() {
  document.getElementById('auth-modal').classList.add('hidden');
}

async function submitLogin(e) {
  e.preventDefault();
  try {
    const res = await apiFetch('auth_login', {
      body: { login: document.getElementById('l-user').value.trim(), password: document.getElementById('l-pass').value }
    });
    STATE.token = res.token;
    STATE.user = res.user;
    localStorage.setItem('iraq3_token', res.token);
    closeAuthModal();
    await bootstrapApp();
    toast('أهلاً بعودتك ' + res.user.full_name, 'success');
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function submitRegister(e) {
  e.preventDefault();
  try {
    const res = await apiFetch('auth_register', {
      body: {
        full_name: document.getElementById('r-name').value.trim(),
        username: document.getElementById('r-user').value.trim(),
        email: document.getElementById('r-email').value.trim(),
        password: document.getElementById('r-pass').value
      }
    });
    STATE.token = res.token;
    STATE.user = res.user;
    localStorage.setItem('iraq3_token', res.token);
    closeAuthModal();
    await bootstrapApp();
    toast('تم إنشاء حسابك بنجاح!', 'success');
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function submitForgot(e) {
  e.preventDefault();
  try {
    const email = document.getElementById('f-email').value.trim();
    const res = await apiFetch('auth_forgot', { body: { email } });
    toast(res.message + ' الرمز: ' + res.demo_hint_code, 'info');
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function openNotifModal() {
  document.getElementById('notif-modal').classList.remove('hidden');
  const box = document.getElementById('notif-modal-list');
  const res = await apiFetch('notifications');
  box.innerHTML = res.notifications.length ? res.notifications.map(n => `
    <div class="p-3 rounded-xl border ${n.is_read ? 'border-slate-200 dark:border-slate-800 opacity-75' : 'border-teal-500/40 bg-teal-500/5'}">
      <div class="font-bold text-xs">${esc(n.title)}</div>
      <p class="text-xs text-slate-600 dark:text-slate-300 mt-1">${esc(n.body)}</p>
    </div>
  `).join('') : '<p class="text-xs text-slate-500 text-center py-6">لا توجد إشعارات.</p>';
}

function closeNotifModal() {
  document.getElementById('notif-modal').classList.add('hidden');
}

async function markAllNotificationsRead() {
  if (!STATE.user) return;
  await apiFetch('notifications_read', { body: {} });
  STATE.unreadNotifications = 0;
  renderHeader();
  openNotifModal();
}

bootstrapApp();
