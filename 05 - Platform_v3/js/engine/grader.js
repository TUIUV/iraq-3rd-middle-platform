/**
 * محرك التصحيح الذكي المتخصص حسب نوع السؤال وطبيعة المادة
 * - الأسئلة الموضوعية: تصحيح آلي دقيق
 * - التعاريف والتعاليل والتعدادات والمقارنات: مطابقة معيارية للكلمات المفتاحية + عرض النموذج
 * - المسائل (الرياضيات/الفيزياء/الكيمياء): التحقق من الناتج والوحدة وعرض خطوات الحل
 * - الإنشاء والرسم والخريطة: لا يدّعي دقة التصحيح الآلي، بل يعرض المعايير ويتيح تقييماً ذاتياً صادقاً
 */

export function normalizeArabic(text) {
  return String(text ?? '')
    .trim()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s\-\/\.]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function gradeQuestion(q, userResponse, selfScore = null) {
  const max = Number(q.marks || 5);
  const qType = q.qType || 'mcq';

  // الأسئلة المقالية والرسم والخريطة تحتاج تقييماً بشرياً/ذاتياً
  if (qType === 'essay' || qType === 'drawing' || qType === 'map') {
    const hasResponse =
      typeof userResponse === 'string'
        ? userResponse.trim().length > 0
        : !!(userResponse && (userResponse.text?.trim() || userResponse.hasDrawing || (userResponse.checkedLabels?.length > 0)));

    if (!hasResponse && selfScore === null) {
      return { earned: 0, max, status: 'skipped', needsHumanReview: true };
    }
    if (selfScore !== null && !Number.isNaN(Number(selfScore))) {
      const clamped = Math.max(0, Math.min(max, Number(selfScore)));
      return {
        earned: clamped,
        max,
        status: clamped >= max * 0.5 ? 'reviewed' : 'needs_work',
        needsHumanReview: true,
      };
    }
    return { earned: 0, max, status: 'pending_self_review', needsHumanReview: true };
  }

  const rawText = typeof userResponse === 'object' && userResponse !== null
    ? String(userResponse.finalAnswer || userResponse.text || '')
    : String(userResponse ?? '');

  if (!rawText.trim()) {
    return { earned: 0, max, status: 'skipped', needsHumanReview: false };
  }

  // 1. اختيار من متعدد وصح/خطأ
  if (qType === 'mcq' || qType === 'tf') {
    const ok = normalizeArabic(rawText) === normalizeArabic(q.answer);
    return { earned: ok ? max : 0, max, status: ok ? 'correct' : 'wrong', needsHumanReview: false };
  }

  // 2. مسائل الرياضيات والفيزياء والكيمياء
  if (qType === 'problem') {
    const nu = normalizeArabic(rawText);
    const na = normalizeArabic(q.answer);
    const kws = (q.keywords || []).map(normalizeArabic).filter(Boolean);
    const exact = nu === na || (na.length > 0 && nu.includes(na));
    const hits = kws.filter(k => nu.includes(k)).length;
    if (exact || (kws.length > 0 && hits === kws.length)) {
      return { earned: max, max, status: 'correct', needsHumanReview: false };
    }
    const stepsText = typeof userResponse === 'object' ? normalizeArabic(userResponse.steps || '') : '';
    if (hits > 0 || stepsText.length > 10) {
      return { earned: Math.round(max * 0.5), max, status: 'partial', needsHumanReview: false };
    }
    return { earned: 0, max, status: 'wrong', needsHumanReview: false };
  }

  // 3. الفراغات والتعاريف والتعاليل والمقارنات والتعدادات
  const nu = normalizeArabic(rawText);
  const na = normalizeArabic(q.answer);
  if (nu === na) {
    return { earned: max, max, status: 'correct', needsHumanReview: false };
  }
  const kws = (q.keywords || []).map(normalizeArabic).filter(Boolean);
  if (kws.length > 0) {
    const hits = kws.filter(k => nu.includes(k)).length;
    const ratio = hits / kws.length;
    const earned = Math.round(max * Math.min(1, ratio));
    const status = ratio >= 0.7 ? 'correct' : earned > 0 ? 'partial' : 'wrong';
    return { earned, max, status, needsHumanReview: false };
  }

  const cWords = na.split(' ').filter(w => w.length > 2);
  if (cWords.length === 0) {
    return { earned: 0, max, status: 'wrong', needsHumanReview: false };
  }
  const hits = cWords.filter(w => nu.includes(w)).length;
  const ratio = Math.min(1, (hits / cWords.length) * 1.35);
  const earned = Math.round(max * ratio);
  return {
    earned,
    max,
    status: ratio >= 0.6 ? 'correct' : earned > 0 ? 'partial' : 'wrong',
    needsHumanReview: false,
  };
}

export function gradeExam(exam, answersMap, selfScoresMap = {}) {
  let totalEarned = 0;
  let totalMax = 0;
  let islamicEarned = 0;
  let islamicMax = 0;
  let arabicEarned = 0;
  let arabicMax = 0;
  let correctCount = 0;
  let wrongCount = 0;
  let skippedCount = 0;
  let pendingReviewCount = 0;
  const weakTopics = new Set();

  const breakdown = exam.questions.map(q => {
    const resp = answersMap[q.id];
    const selfScore = selfScoresMap[q.id] ?? null;
    const res = gradeQuestion(q, resp, selfScore);

    totalEarned += res.earned;
    totalMax += res.max;

    if (q.subjectId === 'islamic') {
      islamicEarned += res.earned;
      islamicMax += res.max;
    } else if (q.subjectId === 'arabic') {
      arabicEarned += res.earned;
      arabicMax += res.max;
    }

    if (res.status === 'correct' || res.status === 'reviewed') correctCount++;
    else if (res.status === 'skipped') skippedCount++;
    else if (res.status === 'pending_self_review') pendingReviewCount++;
    else wrongCount++;

    if (res.status === 'wrong' || res.status === 'partial' || res.status === 'needs_work') {
      if (q.topic) weakTopics.add(q.topic);
    }

    return {
      question: q,
      userResponse: resp,
      ...res,
    };
  });

  const percentage = totalMax > 0 ? Math.round((totalEarned / totalMax) * 100) : 0;

  return {
    id: `ATT-${Date.now()}`,
    examId: exam.id,
    subjectId: exam.subjectId,
    subjectName: exam.subjectName,
    isMerged: exam.isMerged,
    mode: exam.mode,
    totalEarned,
    totalMax,
    percentage,
    islamicScore: exam.isMerged ? { earned: islamicEarned, max: islamicMax } : null,
    arabicScore: exam.isMerged ? { earned: arabicEarned, max: arabicMax } : null,
    correctCount,
    wrongCount,
    skippedCount,
    pendingReviewCount,
    weakTopics: Array.from(weakTopics),
    breakdown,
    submittedAt: new Date().toISOString(),
  };
}
