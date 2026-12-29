import { QUESTIONS } from '../data/questions.js';
import { EXTENDED_QUESTIONS } from '../data/questions-extended.js';
import { SUBJECT_MAP } from '../data/subjects.js';
import { EXAM_PAPERS } from '../data/papers.js';
import { getSeenIds } from './storage.js';

/**
 * دمج بنك الأسئلة الرئيسي مع الأسئلة المنهجية الموسعة بدون تكرار
 */
export function getAllQuestions() {
  const seenPrompts = new Set();
  const merged = [];
  for (const q of [...QUESTIONS, ...EXTENDED_QUESTIONS]) {
    const key = `${q.subjectId}::${String(q.prompt).trim()}`;
    if (!seenPrompts.has(key)) {
      seenPrompts.add(key);
      merged.push(q);
    }
  }
  return merged;
}

/**
 * ترتيب الأسئلة حسب الطبيعة الامتحانية الحقيقية لكل مادة
 */
const SECTION_ORDER = {
  islamic: { 'أحكام التلاوة': 1, 'القرآن الكريم (الحفظ)': 2, 'الحديث النبوي الشريف': 3, 'معاني المفردات': 4, 'التهذيب والأبحاث': 5, 'التهذيب والمناقشات': 5 },
  arabic: { 'القواعد والصرف': 1, 'الأدب والنصوص': 2, 'الإملاء': 3, 'الإنشاء (التعبير)': 4 },
  english: { 'Q1: Reading & Textbook': 1, 'Q1: Textbook Passages': 1, 'Q2: Grammar & Functions': 2, 'Q3: Vocabulary & Definitions': 3, 'Q5: Writing': 5 },
  biology: { 'التعاريف': 1, 'الاختيارات': 2, 'الوظائف والتراكيب': 3, 'المقارنات': 4, 'التعداد': 5, 'الرسم مع التأشير': 6 },
  chemistry: { 'التعاريف': 1, 'المسائل': 2, 'الفراغات والمعادلات': 3, 'التعاليل': 4, 'المقارنات': 5 },
  physics: { 'الاختيارات': 1, 'صح وخطأ': 1, 'التعاريف': 2, 'التعاليل': 3, 'التعداد': 4, 'المقارنات': 5, 'المسائل الحسابية': 6 },
  math: { 'س1: الجبر والمتتابعات': 1, 'س2: التحليل': 2, 'س3: المعادلات التربيعية': 3, 'س4: الهندسة الإحداثية': 4, 'س6: الإحصاء والاحتمالات': 6 },
  social: { 'الجغرافية': 1, 'التاريخ': 2, 'التربية الوطنية': 3, 'رسم الخريطة والمواقع': 4 }
};

function sortSubjectQuestions(subjectId, list) {
  const order = SECTION_ORDER[subjectId] || {};
  return [...list].sort((a, b) => {
    const oa = order[a.section] ?? 99;
    const ob = order[b.section] ?? 99;
    if (oa !== ob) return oa - ob;
    return (a.chapter || 1) - (b.chapter || 1);
  });
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * توليد امتحان عراقي مهيكل حسب المادة والنمط المختار
 */
export function generateExam({
  subjectId = 'islamic_arabic',
  mode = 'wzr', // 'tmh' | 'wzr' | 'comprehensive' | 'by_chapter' | 'by_topic' | 'smart_random'
  paperId = '',
  chapters = [],
  topic = '',
  originFilter = 'all', // 'all' | 'official' | 'derivative'
  count = 10,
  timed = true,
  durationMin = 45,
}) {
  const all = getAllQuestions();
  const seen = new Set(getSeenIds());

  const pickForSubject = (sid, limit) => {
    let pool = all.filter(q => q.subjectId === sid);

    if (paperId) {
      const exactPaper = pool.filter(q => q.paperId === paperId);
      if (exactPaper.length > 0) pool = exactPaper;
    }

    if (mode === 'tmh' || mode === 'wzr') {
      const paperIdsForMode = new Set(
        EXAM_PAPERS.filter(p => p.subjectId === sid && p.examType === mode).map(p => p.id)
      );
      const modeMatches = pool.filter(q => paperIdsForMode.has(q.paperId) || q.round === (mode === 'tmh' ? 'تمهيدي' : 'دور أول'));
      if (modeMatches.length >= Math.min(4, limit)) pool = modeMatches;
    }

    if (mode === 'by_chapter' && chapters.length > 0) {
      pool = pool.filter(q => chapters.includes(q.chapter));
    }

    if (mode === 'by_topic' && topic) {
      pool = pool.filter(q => q.topic === topic || q.section === topic || q.qType === topic);
    }

    if (originFilter !== 'all') {
      const filtered = pool.filter(q => q.origin === originFilter);
      if (filtered.length > 0) pool = filtered;
    }

    // إعطاء أولوية للأسئلة غير المكررة مؤخراً
    const fresh = shuffle(pool.filter(q => !seen.has(q.id)));
    const older = shuffle(pool.filter(q => seen.has(q.id)));
    const picked = [...fresh, ...older].slice(0, limit);
    return sortSubjectQuestions(sid, picked);
  };

  const isMerged = subjectId === 'islamic_arabic';
  let questions = [];
  if (isMerged) {
    const islCount = Math.max(2, Math.round(count * 0.35));
    const arCount = Math.max(3, count - islCount);
    questions = [...pickForSubject('islamic', islCount), ...pickForSubject('arabic', arCount)];
  } else {
    questions = pickForSubject(subjectId, count);
  }

  if (questions.length === 0) {
    throw new Error('لا توجد أسئلة مطابقة للفلاتر المختارة حالياً. جرّب توسيع الفصول أو اختيار "الكل".');
  }

  const subjMeta = isMerged
    ? { id: 'islamic_arabic', name: 'التربية الإسلامية واللغة العربية (الورقة المدمجة)', ltr: false }
    : SUBJECT_MAP[subjectId];

  const paperInfo = paperId ? EXAM_PAPERS.find(p => p.id === paperId) : null;

  return {
    id: `EX-${Date.now()}`,
    subjectId,
    subjectName: subjMeta?.name || subjectId,
    isMerged,
    mode,
    timed,
    durationMin: timed ? durationMin : 0,
    paperInfo,
    questions,
    startedAt: new Date().toISOString(),
  };
}
