/**
 * طبقة التخزين الدائم الحقيقي (localStorage) — بدون أي بيانات أو إحصائيات وهمية
 */
const KEYS = {
  ATTEMPTS: 'iraq3_v3_attempts',
  SEEN: 'iraq3_v3_seen_qids',
  SETTINGS: 'iraq3_v3_settings',
  ACTIVE_EXAM: 'iraq3_v3_active_exam',
};

export function getSettings() {
  try {
    const raw = localStorage.getItem(KEYS.SETTINGS);
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      theme: parsed.theme || 'light',
      examFontScale: Number(parsed.examFontScale || 1),
      examDate: parsed.examDate || '2027-02-10T08:00:00+03:00',
    };
  } catch {
    return { theme: 'light', examFontScale: 1, examDate: '2027-02-10T08:00:00+03:00' };
  }
}

export function saveSettings(next) {
  const merged = { ...getSettings(), ...next };
  localStorage.setItem(KEYS.SETTINGS, JSON.stringify(merged));
  return merged;
}

export function getAttempts() {
  try {
    const raw = localStorage.getItem(KEYS.ATTEMPTS);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function saveAttempt(attempt) {
  const list = getAttempts();
  list.unshift(attempt);
  localStorage.setItem(KEYS.ATTEMPTS, JSON.stringify(list.slice(0, 100)));
  return attempt;
}

export function getSeenIds() {
  try {
    const raw = localStorage.getItem(KEYS.SEEN);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function recordSeenIds(ids) {
  const current = new Set(getSeenIds());
  for (const id of ids) current.add(id);
  const arr = Array.from(current).slice(-180);
  localStorage.setItem(KEYS.SEEN, JSON.stringify(arr));
}

export function getActiveExam() {
  try {
    const raw = localStorage.getItem(KEYS.ACTIVE_EXAM);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveActiveExam(examState) {
  localStorage.setItem(KEYS.ACTIVE_EXAM, JSON.stringify(examState));
}

export function clearActiveExam() {
  localStorage.removeItem(KEYS.ACTIVE_EXAM);
}

export function exportAllData() {
  return {
    exportedAt: new Date().toISOString(),
    settings: getSettings(),
    attempts: getAttempts(),
    seenIds: getSeenIds(),
  };
}

export function resetAllUserData() {
  localStorage.removeItem(KEYS.ATTEMPTS);
  localStorage.removeItem(KEYS.SEEN);
  localStorage.removeItem(KEYS.ACTIVE_EXAM);
}
