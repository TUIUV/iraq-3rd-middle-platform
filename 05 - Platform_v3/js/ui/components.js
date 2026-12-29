/**
 * مكونات العرض المتخصصة حسب طبيعة كل مادة ونوع السؤال
 */

export function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderQuestionBody(q, currentResp) {
  const dirAttr = q.ltr ? 'dir="ltr" class="ltr"' : '';
  const originBadge = q.origin === 'official'
    ? `<span class="badge badge-official">سؤال رسمي موثق (${esc(q.year || '')} ${esc(q.round || '')})</span>`
    : `<span class="badge badge-derivative">تدريبي مشتق وفق النمط الوزاري</span>`;

  let richContext = '';
  if (q.quranText) {
    richContext += `<div class="quran-box">${esc(q.quranText)}</div>`;
  }
  if (q.passage) {
    richContext += `<div class="passage-box"><strong>Reading Passage:</strong><br/>${esc(q.passage)}</div>`;
  }
  if (q.mathExpr) {
    richContext += `<div><span class="math-expr">${esc(q.mathExpr)}</span></div>`;
  }
  if (q.chemEq) {
    richContext += `<div><span class="chem-eq">${esc(q.chemEq)}</span></div>`;
  }
  if (q.physFormula) {
    richContext += `<div><span class="phys-formula">القانون المرجعي: ${esc(q.physFormula)}</span></div>`;
  }

  let inputHtml = '';
  const qType = q.qType || 'mcq';

  if ((qType === 'mcq' || qType === 'tf') && Array.isArray(q.options)) {
    const val = typeof currentResp === 'string' ? currentResp : '';
    inputHtml = `
      <div class="grid" style="gap:10px;" ${dirAttr}>
        ${q.options.map((opt, idx) => `
          <button type="button" class="option-btn ${val === opt ? 'selected' : ''}" data-opt-idx="${idx}">
            <span>${esc(opt)}</span>
            <span>${val === opt ? '✓' : ''}</span>
          </button>
        `).join('')}
      </div>
    `;
  } else if (qType === 'problem') {
    const obj = (typeof currentResp === 'object' && currentResp) ? currentResp : { steps: '', finalAnswer: '' };
    inputHtml = `
      <div class="grid" style="gap:10px;">
        <div>
          <label class="muted" style="display:block;margin-bottom:4px;">مساحة خطوات الحل (المعطيات، القانون، التعويض):</label>
          <textarea id="q-steps-input" rows="4" class="input" placeholder="اكتب خطوات الحل بالتسلسل...">${esc(obj.steps || '')}</textarea>
        </div>
        <div>
          <label class="muted" style="display:block;margin-bottom:4px;">الناتج النهائي ${q.unit ? `(الوحدة: ${esc(q.unit)})` : ''}:</label>
          <input id="q-final-input" type="text" class="input ltr" value="${esc(obj.finalAnswer || '')}" placeholder="مثال: 2 أو 4/15" />
        </div>
      </div>
    `;
  } else if (qType === 'drawing') {
    const obj = (typeof currentResp === 'object' && currentResp) ? currentResp : { hasDrawing: false, checkedLabels: [], text: '' };
    const labels = q.drawingLabels || [];
    inputHtml = `
      <div class="grid" style="gap:12px;">
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <span class="muted">مساحة الرسم العلمي (ارسم باللمس أو الماوس):</span>
            <button type="button" id="canvas-clear-btn" class="btn btn-outline btn-sm">مسح الرسم</button>
          </div>
          <canvas id="bio-draw-canvas" class="bio-canvas" width="520" height="220"></canvas>
        </div>
        ${labels.length ? `
          <div>
            <div class="muted" style="margin-bottom:6px;">التأشيرات المطلوبة (تحقق من وضعها في رسمك):</div>
            <div class="grid grid-2" style="gap:8px;">
              ${labels.map((lbl, i) => `
                <label style="display:flex;align-items:center;gap:8px;font-size:0.86rem;">
                  <input type="checkbox" class="draw-lbl-chk" value="${esc(lbl)}" ${(obj.checkedLabels || []).includes(lbl) ? 'checked' : ''} />
                  <span>${esc(lbl)}</span>
                </label>
              `).join('')}
            </div>
          </div>
        ` : ''}
        <input id="q-draw-note" type="text" class="input" value="${esc(obj.text || '')}" placeholder="ملاحظات إضافية على الرسم (اختياري)..." />
      </div>
    `;
  } else if (qType === 'map') {
    const obj = (typeof currentResp === 'object' && currentResp) ? currentResp : { checkedLabels: [], text: '' };
    const pts = q.mapPoints || [];
    inputHtml = `
      <div class="grid" style="gap:12px;">
        <div class="card" style="background:var(--surface-alt);text-align:center;">
          <svg viewBox="0 0 260 220" style="max-width:240px;height:auto;margin:0 auto;display:block;">
            <polygon points="100,20 155,30 185,85 215,155 185,195 140,175 75,140 40,95 65,45" fill="var(--primary-soft)" stroke="var(--primary)" stroke-width="2.5"/>
            <path d="M115,28 C125,75 150,120 188,175" fill="none" stroke="#0284c7" stroke-width="2.5"/>
            <path d="M75,65 C105,105 140,145 188,175" fill="none" stroke="#0ea5e9" stroke-width="2.5"/>
            <text x="120" y="18" font-size="10" fill="var(--muted)">تركيا (شمالاً)</text>
            <text x="195" y="110" font-size="10" fill="var(--muted)">إيران</text>
            <text x="15" y="110" font-size="10" fill="var(--muted)">سوريا والأردن</text>
            <text x="110" y="210" font-size="10" fill="var(--muted)">السعودية والكويت</text>
          </svg>
          <div class="muted" style="margin-top:6px;">مخطط مرجعي لحدود العراق ونهري دجلة والفرات</div>
        </div>
        <div>
          <div class="muted" style="margin-bottom:6px;">تحقق من العناصر الجغرافية المطلوبة:</div>
          ${pts.map(pt => `
            <label style="display:flex;align-items:center;gap:8px;font-size:0.86rem;margin-bottom:4px;">
              <input type="checkbox" class="map-lbl-chk" value="${esc(pt)}" ${(obj.checkedLabels || []).includes(pt) ? 'checked' : ''} />
              <span>${esc(pt)}</span>
            </label>
          `).join('')}
        </div>
        <textarea id="q-map-text" rows="2" class="input" placeholder="اكتب وصف المواقع والحدود...">${esc(obj.text || '')}</textarea>
      </div>
    `;
  } else if (qType === 'essay') {
    const val = typeof currentResp === 'string' ? currentResp : '';
    const rubric = q.rubric || [];
    inputHtml = `
      <div class="grid" style="gap:10px;">
        <textarea id="q-essay-input" rows="7" class="input" ${dirAttr} placeholder="${q.ltr ? 'Write your paragraph here...' : 'اكتب موضوع الإنشاء هنا مراعياً الفكرة وسلامة اللغة وعلامات الترقيم...'}">${esc(val)}</textarea>
        ${rubric.length ? `
          <div class="card" style="background:var(--surface-alt);padding:12px;">
            <div style="font-weight:700;font-size:0.82rem;margin-bottom:6px;">معايير التصحيح الوزارية:</div>
            <ul style="margin:0;padding-inline-start:18px;font-size:0.8rem;color:var(--muted);">
              ${rubric.map(r => `<li>${esc(r)}</li>`).join('')}
            </ul>
          </div>
        ` : ''}
      </div>
    `;
  } else {
    const val = typeof currentResp === 'string' ? currentResp : '';
    const rows = qType === 'blank' ? 2 : 4;
    inputHtml = `
      <textarea id="q-text-input" rows="${rows}" class="input" ${dirAttr} placeholder="${q.ltr ? 'Type your answer...' : 'اكتب إجابتك هنا...'}">${esc(val)}</textarea>
    `;
  }

  return `
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px;">
      <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
        ${originBadge}
        <span class="badge badge-neutral">${esc(q.section || q.topic)}</span>
        <span class="badge badge-neutral">${q.marks} درجات</span>
      </div>
    </div>
    ${richContext}
    <div class="question-prompt" ${dirAttr} style="margin-bottom:14px;white-space:pre-line;">${esc(q.prompt)}</div>
    ${inputHtml}
  `;
}

export function bindDrawingCanvas(currentResp, onSave) {
  const canvas = document.getElementById('bio-draw-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#0f172a';

  if (currentResp?.dataUrl) {
    const img = new Image();
    img.onload = () => ctx.drawImage(img, 0, 0);
    img.src = currentResp.dataUrl;
  }

  let drawing = false;
  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: (clientX - r.left) * (canvas.width / r.width),
      y: (clientY - r.top) * (canvas.height / r.height),
    };
  };

  const start = (e) => {
    drawing = true;
    const p = pos(e);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    e.preventDefault();
  };
  const move = (e) => {
    if (!drawing) return;
    const p = pos(e);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    e.preventDefault();
  };
  const end = () => {
    if (!drawing) return;
    drawing = false;
    onSave({ hasDrawing: true, dataUrl: canvas.toDataURL('image/png') });
  };

  canvas.addEventListener('mousedown', start);
  canvas.addEventListener('mousemove', move);
  window.addEventListener('mouseup', end);
  canvas.addEventListener('touchstart', start, { passive: false });
  canvas.addEventListener('touchmove', move, { passive: false });
  canvas.addEventListener('touchend', end);

  document.getElementById('canvas-clear-btn')?.addEventListener('click', () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    onSave({ hasDrawing: false, dataUrl: '' });
  });
}
