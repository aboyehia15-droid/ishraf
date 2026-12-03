/* ===================== بحث البيانات ===================== */
const T = id => S.teachers.find(x => x.id === id);
const C = id => S.circles.find(x => x.id === id);
const ST = id => S.students.find(x => x.id === id);
const tName = id => T(id)?.name || '';
const cName = id => C(id)?.name || '';
const sName = id => ST(id)?.name || '';
const studentsOf = cid => S.students.filter(s => s.circleId === cid).sort((a, b) => a.name.localeCompare(b.name, 'ar'));
const circlesOfTeacher = tid => S.circles.filter(c => c.teacherId === tid);
const R = id => S.records.find(x => x.id === id);
const recTitle = r => {
  const t = TPL[r.tpl]; const d = r.data || {};
  const who = d.teacher ? tName(d.teacher) : d.circle ? cName(d.circle) : d.student ? sName(d.student) : (d.name || '');
  return `${t?.title || ''}${who ? ' — ' + who : ''}`;
};
const recDate = r => r.data?.date || r.data?.from || r.createdAt?.slice(0, 10) || '';
const scaleMax = sc => Math.max(...SCALES[sc].levels.map(l => l.v));

/* ===================== حساب التقدير ===================== */
function ratingSetFor(f, rec) {
  if (f.set) return f.set;
  if (f.sets) { const k = rec.data[f.setBy] || 'كبار'; return f.sets[k] || Object.values(f.sets)[0]; }
}
function ensureRatingSnap(f, rec, force) {
  const v = rec.data[f.k] = rec.data[f.k] || { scores: {}, ev: {} };
  const setId = ratingSetFor(f, rec);
  if (!v.snap || force || (v.setId !== setId && !Object.keys(v.scores).length)) {
    const c = getCriteria(setId); v.snap = c.domains; v.scale = c.scale; v.setId = setId; v.setTitle = c.title;
    if (f.pick && !v.pick) v.pick = c.domains.map((_, i) => i);
  }
  return v;
}
function ratingResult(v) {
  if (!v || !v.snap) return null;
  const mx = scaleMax(v.scale || 'r4'); let sum = 0, cnt = 0, evCnt = 0; const dom = [];
  v.snap.forEach((d, di) => {
    if (v.pick && !v.pick.includes(di)) return;
    let s = 0, c = 0;
    d.items.forEach((_, ii) => { const sc = v.scores[`${di}-${ii}`]; if (sc != null && sc !== 'na') { s += sc; c++; if ((v.ev[`${di}-${ii}`] || '').trim()) evCnt++; } });
    dom.push({ name: d.name, di, pct: c ? s / (mx * c) * 100 : null, sum: s, max: mx * c, cnt: c, total: d.items.length });
    sum += s; cnt += c;
  });
  const pct = cnt ? sum / (mx * cnt) * 100 : null;
  return { pct, sum, max: mx * cnt, cnt, dom, evCnt, grade: gradeOf(pct) };
}
function recScore(rec) {
  const t = TPL[rec.tpl]; if (!t) return null;
  for (const s of t.secs) for (const f of s.f) if (f.t === 'rating') { const r = ratingResult(rec.data[f.k]); if (r && r.pct != null) return r; }
  for (const s of t.secs) for (const f of s.f) if (f.t === 'sample') { const rows = (rec.data[f.k] || []).filter(x => x.score != null); if (rows.length) { const p = rows.reduce((a, b) => a + b.score, 0) / rows.length; return { pct: p, grade: gradeOf(p), cnt: rows.length }; } }
  return null;
}
function sampleScore(row) {
  const d = S.settings.deduct; const h = num(row.hifz) || 0, tj = num(row.tajweed) || 0, tr = num(row.tarad) || 0;
  if (row.hifz === '' && row.tajweed === '' && row.tarad === '' && row.portion === '') return null;
  return Math.max(0, 100 - h * d.hifz - tj * d.tajweed - tr * d.tarad);
}
const NOOR_COLS = [{ k: 'huroof', l: 'الحروف ومخارجها' }, { k: 'harakat', l: 'الحركات والتنوين' }, { k: 'mudood', l: 'المدود والسكون والشدة' }, { k: 'fluency', l: 'طلاقة القراءة' }, { k: 'quran', l: 'الحفظ القرآني' }, { k: 'zad', l: 'زاد الطفل (القيم والآداب)' }];
function noorScore(row) { const vals = NOOR_COLS.map(c => row[c.k]).filter(v => v != null && v !== ''); if (!vals.length) return null; return vals.reduce((a, b) => a + (+b), 0) / (4 * vals.length) * 100; }

/* ===================== عناصر الإدخال ===================== */
function optList(o, val, empty = '— اختر —') { return `<option value="">${empty}</option>` + o.map(x => `<option ${x === val ? 'selected' : ''}>${esc(x)}</option>`).join(''); }
function teacherOpts(val) { return `<option value="">— اختر المعلم —</option>` + visibleTeachers().slice().sort((a, b) => a.name.localeCompare(b.name, 'ar')).map(t => `<option value="${t.id}" ${t.id === val ? 'selected' : ''}>${esc(t.name)}</option>`).join(''); }
function circleOpts(val) { return `<option value="">— اختر الحلقة —</option>` + visibleCircles().map(c => `<option value="${c.id}" ${c.id === val ? 'selected' : ''}>${esc(c.name)}${c.ctype ? ' (' + c.ctype + ')' : ''}</option>`).join(''); }
function studentOpts(val, cid) { const list = cid ? studentsOf(cid) : visibleStudents(); return `<option value="">— اختر الطالب —</option>` + list.map(s => `<option value="${s.id}" ${s.id === val ? 'selected' : ''}>${esc(s.name)}${!cid && s.circleId ? ' — ' + esc(cName(s.circleId)) : ''}</option>`).join(''); }
const MIC = '<button type="button" class="mic" title="إملاء صوتي" data-mic>🎤</button>';

function fieldEdit(f, rec) {
  const d = rec.data; const v = d[f.k];
  const lab = f.l ? `<label>${esc(f.l)}${f.req ? ' <b class="req">*</b>' : ''}</label>` : '';
  switch (f.t) {
    case 'text': return `<div class="fld">${lab}<div class="inmic"><input data-f="${f.k}" value="${esc(v)}" placeholder="${esc(f.ph || '')}">${MIC}</div></div>`;
    case 'number': return `<div class="fld sm">${lab}<input type="number" inputmode="decimal" data-f="${f.k}" value="${esc(v)}" ${f.calc ? 'readonly class="calc"' : ''}></div>`;
    case 'date': return `<div class="fld sm">${lab}<input type="date" data-f="${f.k}" value="${esc(v)}"><small class="hij">${v ? esc(fmtDate(v)) : ''}</small></div>`;
    case 'time': return `<div class="fld sm">${lab}<input type="time" data-f="${f.k}" value="${esc(v)}"></div>`;
    case 'select': return `<div class="fld">${lab}<select data-f="${f.k}">${optList(f.o, v)}</select></div>`;
    case 'teacher': return `<div class="fld">${lab}<select data-f="${f.k}">${teacherOpts(v)}</select></div>`;
    case 'circle': return `<div class="fld">${lab}<select data-f="${f.k}">${circleOpts(v)}</select></div>`;
    case 'student': return `<div class="fld">${lab}<select data-f="${f.k}">${studentOpts(v, d.circle)}</select></div>`;
    case 'textarea': return `<div class="fld wide">${lab}<div class="inmic"><textarea data-f="${f.k}" rows="3" placeholder="${esc(f.ph || '')}">${esc(v)}</textarea>${MIC}</div>${f.chips ? `<div class="chips">${f.chips.map(c => `<span class="chip" data-chip="${f.k}">${esc(c)}</span>`).join('')}</div>` : ''}${PHRASES[f.k] ? phraseBank(f.k) : ''}${f.gen ? `<button type="button" class="btn sm ghost" data-gen="${f.gen}" data-k="${f.k}">✨ توليد النص تلقائيًا</button>` : ''}</div>`;
    case 'checks': { const arr = v || []; return `<div class="fld wide">${lab}<div class="checks">${f.o.map(o => `<label class="ck"><input type="checkbox" data-chk="${f.k}" value="${esc(o)}" ${arr.includes(o) ? 'checked' : ''}> ${esc(o)}</label>`).join('')}</div></div>`; }
    case 'circles': { const arr = v || []; return `<div class="fld wide">${lab}<div class="checks">${S.circles.length ? S.circles.map(c => `<label class="ck"><input type="checkbox" data-chk="${f.k}" value="${c.id}" ${arr.includes(c.id) ? 'checked' : ''}> ${esc(c.name)}</label>`).join('') : '<span class="muted">لا توجد حلقات مسجلة بعد</span>'}<label class="ck"><input type="checkbox" data-chkall="${f.k}"> الكل</label></div></div>`; }
    case 'recref': {
      const list = REC().filter(r => f.tpls.includes(r.tpl) && r.id !== rec.id && (!d.teacher || r.data.teacher === d.teacher)).sort((a, b) => recDate(b).localeCompare(recDate(a)));
      return `<div class="fld wide">${lab}<select data-f="${f.k}"><option value="">— اختر —</option>${list.map(r => `<option value="${r.id}" ${r.id === v ? 'selected' : ''}>${esc(recDate(r))} — ${esc(recTitle(r))}</option>`).join('')}</select></div>`;
    }
    case 'table': return `<div class="fld wide">${lab}<div data-wrap="${f.k}">${tableEdit(f, rec)}</div></div>`;
    case 'recs': return `<div class="fld wide">${lab}<div data-wrap="${f.k}">${recsEdit(f, rec)}</div></div>`;
    case 'rating': return `<div class="fld wide" data-wrap="${f.k}">${ratingEdit(f, rec)}</div>`;
    case 'sample': return `<div class="fld wide" data-wrap="${f.k}">${sampleEdit(f, rec)}</div>`;
    case 'noor': return `<div class="fld wide" data-wrap="${f.k}">${noorEdit(f, rec)}</div>`;
    case 'beforeafter': return `<div class="fld wide" data-wrap="${f.k}">${baEdit(f, rec)}</div>`;
    case 'followprev': return `<div class="fld wide" data-wrap="${f.k}">${followEdit(f, rec)}</div>`;
    case 'scorecmp': return `<div class="fld wide" data-wrap="${f.k}">${cmpEdit(f, rec)}</div>`;
    case 'consistency': return `<div class="fld wide" data-wrap="${f.k}">${consistencyHTML(rec)}</div>`;
    case 'files': return `<div class="fld wide">${lab}<div data-wrap="${f.k}">${filesEdit(f, rec)}</div></div>`;
    case 'matrix': return `<div class="fld wide" data-wrap="${f.k}">${matrixEdit(f, rec)}</div>`;
    case 'models': return `<div class="fld wide" data-wrap="${f.k}">${modelsEdit(f, rec)}</div>`;
    case 'tatotal': return `<div class="fld wide" data-wrap="${f.k}">${totalEdit(rec)}</div>`;
  }
  return '';
}

function cellInput(c, val, attrs) {
  switch (c.t) {
    case 'textarea': return `<div class="inmic"><textarea ${attrs} rows="2">${esc(val)}</textarea>${MIC}</div>`;
    case 'date': return `<input type="date" ${attrs} value="${esc(val)}">`;
    case 'number': return `<input type="number" ${attrs} value="${esc(val)}">`;
    case 'select': return `<select ${attrs}>${optList(c.o, val, '—')}</select>`;
    case 'teacher': return `<select ${attrs}>${teacherOpts(val)}</select>`;
    case 'circle': return `<select ${attrs}>${circleOpts(val)}</select>`;
    default: return `<div class="inmic"><input ${attrs} value="${esc(val)}">${MIC}</div>`;
  }
}
function tableEdit(f, rec) {
  const rows = rec.data[f.k] = rec.data[f.k] || [];
  return `<div class="tblwrap"><table class="etbl"><thead><tr><th>#</th>${f.cols.map(c => `<th style="${c.w ? 'min-width:' + c.w + 'px' : ''}">${esc(c.l)}</th>`).join('')}<th></th></tr></thead><tbody>
  ${rows.map((r, i) => `<tr><td class="n">${i + 1}</td>${f.cols.map(c => `<td>${cellInput(c, r[c.k], `data-tbl="${f.k}" data-r="${i}" data-c="${c.k}"`)}</td>`).join('')}<td><button type="button" class="x" data-tdel="${f.k}" data-r="${i}">✕</button></td></tr>`).join('')}
  </tbody></table></div><div class="row-tools"><button type="button" class="btn sm" data-tadd="${f.k}">＋ إضافة صف</button>${f.sample ? `<button type="button" class="btn sm ghost" data-tsample="${f.k}">✨ تعبئة مقترحة</button>` : ''}</div>`;
}
function recsEdit(f, rec) {
  const rows = rec.data[f.k] = rec.data[f.k] || [];
  return `<div class="recs">${rows.map((r, i) => `<div class="reccard st-${REC_STATUS.indexOf(r.status)}">
    <div class="recgrid">
      ${f.obs ? `<div class="fld wide"><label>الملاحظة</label><div class="inmic"><textarea rows="2" data-rec="${f.k}" data-r="${i}" data-c="obs">${esc(r.obs)}</textarea>${MIC}</div></div>` : ''}
      <div class="fld wide"><label>${f.obs ? 'الإجراء المتخذ / التوصية' : 'التوصية'}</label><div class="inmic"><textarea rows="2" data-rec="${f.k}" data-r="${i}" data-c="text">${esc(r.text)}</textarea>${MIC}</div></div>
      <div class="fld"><label>المسؤول</label><input data-rec="${f.k}" data-r="${i}" data-c="owner" value="${esc(r.owner)}"></div>
      <div class="fld sm"><label>تاريخ الاستحقاق</label><input type="date" data-rec="${f.k}" data-r="${i}" data-c="due" value="${esc(r.due)}"></div>
      <div class="fld sm"><label>الحالة</label><select data-rec="${f.k}" data-r="${i}" data-c="status">${optList(REC_STATUS, r.status || 'جديدة', '—')}</select></div>
      <div class="fld sm"><label>تاريخ المعالجة</label><input type="date" data-rec="${f.k}" data-r="${i}" data-c="doneDate" value="${esc(r.doneDate)}"></div>
      <div class="fld wide"><label>دليل المعالجة / المتابعة</label><div class="inmic"><input data-rec="${f.k}" data-r="${i}" data-c="proof" value="${esc(r.proof)}">${MIC}</div></div>
    </div><button type="button" class="x abs" data-recdel="${f.k}" data-r="${i}">✕</button></div>`).join('')}</div>
    <button type="button" class="btn sm" data-recadd="${f.k}">＋ إضافة ${f.obs ? 'ملاحظة' : 'توصية'}</button>`;
}
function ratingEdit(f, rec) {
  const v = ensureRatingSnap(f, rec); const sc = SCALES[v.scale];
  const res = ratingResult(v);
  let h = `<div class="rt-head"><b>${esc(v.setTitle || '')}</b> <span class="muted">— ${esc(sc.name)}</span>
    <details class="rubric"><summary>عرض السلم الوصفي الموحد</summary><table class="mini">${sc.levels.map(l => `<tr><td style="color:${l.c};font-weight:700;white-space:nowrap">${l.v} — ${l.l}</td><td>${esc(l.d || '')}</td></tr>`).join('')}</table></details></div>`;
  if (f.pick) h += `<div class="pickdoms">${v.snap.map((d, di) => `<label class="ck"><input type="checkbox" data-rtpick="${f.k}" value="${di}" ${v.pick.includes(di) ? 'checked' : ''}> ${esc(d.name)}</label>`).join('')}</div>`;
  v.snap.forEach((d, di) => {
    if (f.pick && !v.pick.includes(di)) return;
    const dr = res?.dom.find(x => x.di === di);
    h += `<div class="rt-dom"><div class="rt-dname">${esc(d.name)} ${dr?.pct != null ? `<span class="pill" style="background:${gradeOf(dr.pct).c}">${round1(dr.pct)}%</span>` : ''}</div>`;
    d.items.forEach((it, ii) => {
      const key = `${di}-${ii}`; const cur = v.scores[key]; const needEv = f.evidence && S.settings.requireEvidence && (cur === scaleMax(v.scale) || cur === Math.min(...sc.levels.map(l => l.v)));
      h += `<div class="rt-item" data-rtitem="${f.k}" data-key="${key}"><div class="rt-text">${esc(it)}</div><div class="rt-btns">
        ${sc.levels.map(l => `<button type="button" class="lv ${cur === l.v ? 'on' : ''}" style="--c:${l.c}" data-rt="${f.k}" data-key="${key}" data-v="${l.v}" title="${esc(l.d || '')}">${l.l}</button>`).join('')}
        ${sc.na ? `<button type="button" class="lv na ${cur === 'na' ? 'on' : ''}" data-rt="${f.k}" data-key="${key}" data-v="na">لا ينطبق</button>` : ''}
      </div>${f.evidence ? `<div class="inmic ev"><input placeholder="${needEv ? 'الشاهد مطلوب لهذه الدرجة…' : 'الشاهد الفعلي (اختياري)'}" class="${needEv && !(v.ev[key] || '').trim() ? 'need' : ''}" data-rtev="${f.k}" data-key="${key}" value="${esc(v.ev[key])}">${MIC}</div>` : ''}</div>`;
    });
    h += `</div>`;
  });
  h += `<div class="rt-total">${res && res.pct != null ? `المجموع: <b>${res.sum} / ${res.max}</b> — النسبة: <b>${round1(res.pct)}%</b> — التقدير: <span class="pill" style="background:${res.grade.c}">${res.grade.l}</span>${f.evidence ? ` — بنود موثقة بشاهد: <b>${res.evCnt}/${res.cnt}</b>` : ''}` : 'لم يتم التقدير بعد'}</div>`;
  return h;
}
function sampleEdit(f, rec) {
  const rows = rec.data[f.k] = rec.data[f.k] || []; const dd = S.settings.deduct;
  return `<p class="muted small">الدرجة من 100: يُخصم ${dd.hifz} لكل خطأ حفظ، و${dd.tajweed} لكل خطأ تجويد/لحن، و${dd.tarad} لكل تردد أو توقف. درجة الاجتياز ${dd.pass}.</p>
  <div class="tblwrap"><table class="etbl"><thead><tr><th>#</th><th>الطالب</th><th>المسار / المستوى</th><th>المقدار المسموع</th><th>أخطاء الحفظ</th><th>أخطاء التجويد</th><th>تردد</th><th>الدرجة</th><th>التقدير</th><th>ملاحظة</th><th></th></tr></thead><tbody>
  ${rows.map((r, i) => { const s = r.score; const g = gradeOf(s); return `<tr><td class="n">${i + 1}</td><td>${r.sid ? esc(sName(r.sid) || r.name) : `<input data-smp="${f.k}" data-r="${i}" data-c="name" value="${esc(r.name)}">`}</td>
    <td><input data-smp="${f.k}" data-r="${i}" data-c="level" value="${esc(r.level)}"></td>
    <td><div class="inmic"><input data-smp="${f.k}" data-r="${i}" data-c="portion" value="${esc(r.portion)}" placeholder="من سورة.. إلى..">${MIC}</div></td>
    ${['hifz', 'tajweed', 'tarad'].map(c => `<td><input type="number" min="0" class="w50" data-smp="${f.k}" data-r="${i}" data-c="${c}" value="${esc(r[c])}"></td>`).join('')}
    <td class="score">${s != null ? s : ''}</td><td>${g ? `<span class="pill" style="background:${g.c}">${g.l}</span>` : ''}</td>
    <td><input data-smp="${f.k}" data-r="${i}" data-c="note" value="${esc(r.note)}"></td><td><button type="button" class="x" data-smpdel="${f.k}" data-r="${i}">✕</button></td></tr>`; }).join('')}
  </tbody></table></div>
  <div class="row-tools"><select data-smpadd="${f.k}"><option value="">＋ إضافة طالب من الحلقة…</option>${(rec.data.circle ? studentsOf(rec.data.circle) : S.students).filter(s => !rows.some(r => r.sid === s.id)).map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select>
  <button type="button" class="btn sm" data-smpall="${f.k}">إضافة جميع طلاب الحلقة</button><button type="button" class="btn sm ghost" data-smpman="${f.k}">＋ طالب يدويًا</button>
  ${rows.length ? `<span class="muted">المتوسط: <b>${round1(rows.filter(r => r.score != null).reduce((a, b) => a + b.score, 0) / (rows.filter(r => r.score != null).length || 1))}</b></span>` : ''}</div>`;
}
function noorEdit(f, rec) {
  const rows = rec.data[f.k] = rec.data[f.k] || [];
  return `<p class="muted small">التقدير لكل مهارة من 4 (4 متميز، 3 جيد جدًا، 2 مقبول، 1 ضعيف). اترك الخانة فارغة إن لم تُقيَّم.</p>
  <div class="tblwrap"><table class="etbl"><thead><tr><th>#</th><th>الطفل</th><th>الدرس الحالي</th>${NOOR_COLS.map(c => `<th>${c.l}</th>`).join('')}<th>النسبة</th><th>ملاحظة</th><th></th></tr></thead><tbody>
  ${rows.map((r, i) => { const p = noorScore(r); const g = gradeOf(p); return `<tr><td class="n">${i + 1}</td><td>${r.sid ? esc(sName(r.sid) || r.name) : `<input data-noor="${f.k}" data-r="${i}" data-c="name" value="${esc(r.name)}">`}</td>
    <td><input data-noor="${f.k}" data-r="${i}" data-c="lesson" value="${esc(r.lesson)}"></td>
    ${NOOR_COLS.map(c => `<td><select class="w60" data-noor="${f.k}" data-r="${i}" data-c="${c.k}"><option value=""></option>${[4, 3, 2, 1].map(n => `<option ${String(r[c.k]) === String(n) ? 'selected' : ''}>${n}</option>`).join('')}</select></td>`).join('')}
    <td class="score">${p != null ? round1(p) + '%' : ''} ${g ? `<span class="pill" style="background:${g.c}">${g.l}</span>` : ''}</td>
    <td><input data-noor="${f.k}" data-r="${i}" data-c="note" value="${esc(r.note)}"></td><td><button type="button" class="x" data-noordel="${f.k}" data-r="${i}">✕</button></td></tr>`; }).join('')}
  </tbody></table></div>
  <div class="row-tools"><button type="button" class="btn sm" data-noorall="${f.k}">إضافة جميع أطفال الحلقة</button><button type="button" class="btn sm ghost" data-noorman="${f.k}">＋ طفل يدويًا</button></div>`;
}
function baEdit(f, rec) {
  const rows = rec.data[f.k] = rec.data[f.k] || [];
  return `<div class="tblwrap"><table class="etbl"><thead><tr><th>المؤشر</th><th>الوحدة</th><th>قبل المبادرة</th><th>بعد المبادرة</th><th>التغير</th><th></th></tr></thead><tbody>
  ${rows.map((r, i) => { const b = num(r.before), a = num(r.after); const ch = b != null && a != null ? a - b : null; const pc = ch != null && b ? ch / Math.abs(b) * 100 : null;
    return `<tr><td><input data-ba="${f.k}" data-r="${i}" data-c="ind" value="${esc(r.ind)}"></td><td><input class="w80" data-ba="${f.k}" data-r="${i}" data-c="unit" value="${esc(r.unit)}"></td>
    <td><input type="number" class="w80" data-ba="${f.k}" data-r="${i}" data-c="before" value="${esc(r.before)}"></td><td><input type="number" class="w80" data-ba="${f.k}" data-r="${i}" data-c="after" value="${esc(r.after)}"></td>
    <td class="score">${ch != null ? (ch > 0 ? '+' : '') + round1(ch) + (pc != null ? ` (${pc > 0 ? '+' : ''}${round1(pc)}%)` : '') : ''}</td><td><button type="button" class="x" data-badel="${f.k}" data-r="${i}">✕</button></td></tr>`; }).join('')}
  </tbody></table></div><button type="button" class="btn sm" data-baadd="${f.k}">＋ إضافة مؤشر</button>
  ${baChart(rows)}`;
}
function baChart(rows) {
  const v = rows.filter(r => num(r.before) != null && num(r.after) != null); if (!v.length) return '';
  const mx = Math.max(...v.flatMap(r => [num(r.before), num(r.after)]), 1);
  return `<div class="bachart">${v.map(r => `<div class="barow"><div class="bal">${esc(r.ind)}</div><div class="bab"><div class="bar b1" style="width:${num(r.before) / mx * 100}%"><span>قبل: ${num(r.before)} ${esc(r.unit || '')}</span></div><div class="bar b2" style="width:${num(r.after) / mx * 100}%"><span>بعد: ${num(r.after)} ${esc(r.unit || '')}</span></div></div></div>`).join('')}</div>`;
}
function splitLines(s) { return String(s || '').split(/\n|•|- /).map(x => x.trim()).filter(x => x.length > 2); }
function followEdit(f, rec) {
  const v = rec.data[f.k] = rec.data[f.k] || { items: [] }; const ref = R(rec.data.ref);
  if (!ref) return `<p class="muted">اختر الزيارة أو التقييم السابق في الأعلى ليتم سحب جوانب التحسين والتوصيات تلقائيًا.</p>`;
  if (v.ref !== ref.id) {
    v.ref = ref.id;
    const imp = splitLines(ref.data.improve).map(t => ({ text: t, kind: 'جانب تحسين' }));
    const recs = []; TPL[ref.tpl].secs.forEach(s => s.f.forEach(ff => { if (ff.t === 'recs') (ref.data[ff.k] || []).forEach(r => r.text && recs.push({ text: r.text, kind: 'توصية', recId: r.id })); }));
    v.items = [...imp, ...recs].map(x => Object.assign(x, { st: '', ev: '' }));
  }
  return `<p class="muted small">مرجع: ${esc(recDate(ref))} — ${esc(recTitle(ref))}</p>
  <div class="tblwrap"><table class="etbl"><thead><tr><th>#</th><th>النوع</th><th>جانب التحسين / التوصية السابقة</th><th>الحالة الآن</th><th>الشاهد على التحسن</th></tr></thead><tbody>
  ${v.items.map((it, i) => `<tr><td class="n">${i + 1}</td><td>${esc(it.kind)}</td><td>${esc(it.text)}</td><td><select data-fp="${f.k}" data-r="${i}" data-c="st">${optList(IMPROVE_STATUS, it.st, '—')}</select></td><td><div class="inmic"><input data-fp="${f.k}" data-r="${i}" data-c="ev" value="${esc(it.ev)}">${MIC}</div></td></tr>`).join('')}
  </tbody></table></div><button type="button" class="btn sm ghost" data-fpadd="${f.k}">＋ بند إضافي</button>`;
}
function cmpEdit(f, rec) {
  const v = rec.data[f.k] = rec.data[f.k] || {}; const tid = rec.data.teacher;
  const list = REC().filter(r => r.id !== rec.id && (!tid || r.data.teacher === tid) && recScore(r)).sort((a, b) => recDate(a).localeCompare(recDate(b)));
  const opts = val => `<option value="">— اختر —</option>` + list.map(r => `<option value="${r.id}" ${r.id === val ? 'selected' : ''}>${esc(recDate(r))} — ${esc(TPL[r.tpl].title)} (${round1(recScore(r).pct)}%)</option>`).join('');
  return `<div class="grid2"><div class="fld"><label>التقييم / الزيارة قبل</label><select data-cmp="${f.k}" data-c="before">${opts(v.before)}</select></div>
  <div class="fld"><label>التقييم / الزيارة بعد</label><select data-cmp="${f.k}" data-c="after">${opts(v.after)}</select></div></div>${cmpHTML(v)}`;
}
function cmpHTML(v) {
  const a = R(v.before), b = R(v.after); if (!a || !b) return '';
  const ra = recScore(a), rb = recScore(b); const da = {}, db = {};
  (ra.dom || []).forEach(d => da[d.name] = d.pct); (rb.dom || []).forEach(d => db[d.name] = d.pct);
  const names = [...new Set([...Object.keys(da), ...Object.keys(db)])];
  const row = (n, x, y) => { const ch = x != null && y != null ? y - x : null; return `<tr><td>${esc(n)}</td><td>${x != null ? round1(x) + '%' : '—'}</td><td>${y != null ? round1(y) + '%' : '—'}</td><td class="${ch > 0 ? 'up' : ch < 0 ? 'down' : ''}">${ch != null ? (ch > 0 ? '▲ +' : ch < 0 ? '▼ ' : '') + round1(ch) : '—'}</td></tr>`; };
  return `<table class="dtbl"><thead><tr><th>المحور</th><th>قبل (${esc(recDate(a))})</th><th>بعد (${esc(recDate(b))})</th><th>التغير</th></tr></thead><tbody>${names.map(n => row(n, da[n], db[n])).join('')}${row('الإجمالي', ra.pct, rb.pct)}</tbody></table>`;
}
function consistencyData(rec) {
  const d = rec.data; const map = { 'تقييم أداء المعلم (2-1)': '2-1', 'الزيارات الإشرافية (3-1)': '3-1', 'المتابعة الدورية (1-3)': '1-3' };
  const tpl = map[d.tpl] || '2-1';
  const list = REC().filter(r => r.tpl === tpl && r.data.teacher && (!d.from || recDate(r) >= d.from) && (!d.to || recDate(r) <= d.to));
  const byT = {};
  list.forEach(r => { const sc = recScore(r); if (!sc || sc.pct == null) return; const t = r.data.teacher; (byT[t] = byT[t] || []).push({ r, sc }); });
  const domains = [...new Set(Object.values(byT).flat().flatMap(x => (x.sc.dom || []).filter(dd => dd.pct != null).map(dd => dd.name)))];
  const rows = Object.entries(byT).map(([tid, arr]) => {
    const last = arr.sort((a, b) => recDate(a.r).localeCompare(recDate(b.r)))[arr.length - 1];
    const dm = {}; (last.sc.dom || []).forEach(dd => dm[dd.name] = dd.pct);
    const ctype = last.r.data.ctype || C(last.r.data.circle)?.ctype || '';
    return { tid, name: tName(tid), n: arr.length, ctype, total: last.sc.pct, dm, ev: last.sc.evCnt ?? null, cnt: last.sc.cnt, setTitle: last.r.data.rating?.setTitle || '' };
  }).sort((a, b) => b.total - a.total);
  const vals = rows.map(r => r.total); const mean = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
  const sd = vals.length ? Math.sqrt(vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length) : 0;
  return { rows, domains, mean, sd, count: list.length };
}
function consistencyHTML(rec) {
  const c = consistencyData(rec);
  if (!c.rows.length) return `<p class="muted">لا توجد سجلات مقيَّمة في النطاق المحدد بعد. ستظهر المصفوفة تلقائيًا عند وجود تقييمات.</p>`;
  return `<div class="tblwrap"><table class="dtbl"><thead><tr><th>المعلم</th><th>نوع الحلقة</th><th>عدد السجلات</th>${c.domains.map(d => `<th>${esc(d)}</th>`).join('')}<th>الإجمالي</th><th>التقدير</th><th>بنود بشاهد</th></tr></thead><tbody>
  ${c.rows.map(r => { const g = gradeOf(r.total); return `<tr><td>${esc(r.name)}</td><td>${esc(r.ctype)}</td><td>${r.n}</td>${c.domains.map(d => `<td>${r.dm[d] != null ? round1(r.dm[d]) + '%' : '—'}</td>`).join('')}<td><b>${round1(r.total)}%</b></td><td><span class="pill" style="background:${g.c}">${g.l}</span></td><td>${r.ev != null ? r.ev + '/' + r.cnt : '—'}</td></tr>`; }).join('')}
  </tbody></table></div>
  <p class="small">المتوسط العام: <b>${round1(c.mean)}%</b> — الانحراف المعياري: <b>${round1(c.sd)}</b> — عدد السجلات: <b>${c.count}</b>. جميع المعلمين قُيِّموا بالسلم الوصفي الموحد نفسه ومعايير مكتوبة ثابتة (لقطة من المعايير محفوظة داخل كل سجل).</p>`;
}
function filesEdit(f, rec) {
  const arr = rec.data[f.k] = rec.data[f.k] || [];
  return `<div class="files">${arr.map((x, i) => `<div class="fthumb">${x.type?.startsWith('image') || x.url?.startsWith('data:image') ? `<img src="${x.url}">` : `<div class="fdoc">📄</div>`}<input data-fcap="${f.k}" data-r="${i}" value="${esc(x.cap)}" placeholder="وصف الشاهد"><button type="button" class="x abs" data-fdel="${f.k}" data-r="${i}">✕</button></div>`).join('')}
  <button type="button" class="fadd" data-fadd="${f.k}">📷<br>إضافة صور / ملفات</button></div>`;
}

/* ===================== عرض الحقول في المستند (طباعة/وورد/PDF) ===================== */
function viewVal(f, v) {
  switch (f.t) {
    case 'date': return v ? fmtDate(v, S.settings.showHijri) : '';
    case 'teacher': return tName(v); case 'circle': return cName(v); case 'student': return sName(v);
    case 'checks': return (v || []).join('، ');
    case 'circles': return (v || []).map(cName).filter(Boolean).join('، ');
    case 'recref': { const r = R(v); return r ? `${recDate(r)} — ${TPL[r.tpl].title}` : ''; }
    case 'number': return v != null && v !== '' ? (f.calc === 'pres/reg' ? v + '%' : v) : '';
    default: return v ?? '';
  }
}
const SIMPLE = ['text', 'number', 'date', 'time', 'select', 'teacher', 'circle', 'student', 'checks', 'circles', 'recref'];
function fieldDoc(f, rec, blank) {
  const v = blank ? undefined : rec.data[f.k];
  const B = blank ? '<span class="blank"></span>' : '';
  switch (f.t) {
    case 'textarea': return `<div class="dblock">${f.l ? `<div class="dlabel">${esc(f.l)}</div>` : ''}<div class="dtext ${blank ? 'lines' : ''}">${blank ? '' : nl2br(v) || '—'}</div></div>`;
    case 'table': {
      const rows = blank ? Array.from({ length: 5 }, () => ({})) : (v || []);
      return `${f.l ? `<div class="dlabel">${esc(f.l)}</div>` : ''}<table class="dtbl"><thead><tr><th class="n">م</th>${f.cols.map(c => `<th>${esc(c.l)}</th>`).join('')}</tr></thead><tbody>${rows.length ? rows.map((r, i) => `<tr><td class="n">${i + 1}</td>${f.cols.map(c => `<td>${blank ? '&nbsp;' : nl2br(viewVal(c, r[c.k]))}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${f.cols.length + 1}">—</td></tr>`}</tbody></table>`;
    }
    case 'recs': {
      const rows = blank ? Array.from({ length: 3 }, () => ({})) : (v || []);
      return `<div class="dlabel">${esc(f.l)}</div><table class="dtbl"><thead><tr><th class="n">م</th>${f.obs ? '<th>الملاحظة</th>' : ''}<th>${f.obs ? 'الإجراء المتخذ' : 'التوصية'}</th><th>المسؤول</th><th>الاستحقاق</th><th>الحالة</th><th>تاريخ المعالجة / الدليل</th></tr></thead><tbody>${rows.length ? rows.map((r, i) => `<tr><td class="n">${i + 1}</td>${f.obs ? `<td>${nl2br(r.obs)}</td>` : ''}<td>${nl2br(r.text) || '&nbsp;'}</td><td>${esc(r.owner)}</td><td>${r.due ? fmtDate(r.due, false) : ''}</td><td>${esc(r.status || '')}</td><td>${r.doneDate ? fmtDate(r.doneDate, false) : ''} ${esc(r.proof || '')}</td></tr>`).join('') : `<tr><td colspan="7">لا توجد</td></tr>`}</tbody></table>`;
    }
    case 'rating': {
      let rv = v; if (blank || !rv || !rv.snap) { const setId = ratingSetFor(f, rec) || f.set; const c = getCriteria(setId); rv = { snap: c.domains, scale: c.scale, scores: {}, ev: {}, setTitle: c.title, pick: blank ? null : rv?.pick }; }
      const sc = SCALES[rv.scale]; const res = blank ? null : ratingResult(rv); let i = 0;
      let h = `<table class="dtbl rating"><thead><tr><th class="n">م</th><th>المعيار</th>${sc.levels.map(l => `<th class="lvh">${l.l}<br><small>${l.v}</small></th>`).join('')}${f.evidence ? '<th>الشاهد</th>' : ''}</tr></thead><tbody>`;
      rv.snap.forEach((d, di) => {
        if (rv.pick && !rv.pick.includes(di)) return;
        const dr = res?.dom.find(x => x.di === di);
        h += `<tr class="dom"><td colspan="${sc.levels.length + 2 + (f.evidence ? 1 : 0)}">${esc(d.name)}${dr && dr.pct != null ? ` — ${round1(dr.pct)}%` : ''}</td></tr>`;
        d.items.forEach((it, ii) => { i++; const s = rv.scores[`${di}-${ii}`]; h += `<tr><td class="n">${i}</td><td>${esc(it)}</td>${sc.levels.map(l => `<td class="mark">${s === l.v ? '✔' : ''}</td>`).join('')}${f.evidence ? `<td class="evc">${s === 'na' ? 'لا ينطبق' : esc(rv.ev[`${di}-${ii}`] || '')}</td>` : ''}</tr>`; });
      });
      h += `</tbody></table>`;
      if (res && res.pct != null) h += `<table class="dtbl total"><tr><td>المجموع</td><td><b>${res.sum} من ${res.max}</b></td><td>النسبة</td><td><b>${round1(res.pct)}%</b></td><td>التقدير العام</td><td><b>${res.grade.l}</b></td></tr></table>`;
      else if (blank) h += `<table class="dtbl total"><tr><td>المجموع</td><td style="width:20%">&nbsp;</td><td>النسبة</td><td style="width:15%">&nbsp;</td><td>التقدير</td><td style="width:20%">&nbsp;</td></tr></table>`;
      h += `<div class="small">السلم: ${sc.levels.map(l => `${l.v} = ${l.l}`).join('، ')}</div>`;
      return h;
    }
    case 'sample': {
      const rows = blank ? Array.from({ length: 8 }, () => ({})) : (v || []);
      return `<table class="dtbl"><thead><tr><th class="n">م</th><th>الطالب</th><th>المستوى</th><th>المقدار المسموع</th><th>أخطاء الحفظ</th><th>أخطاء التجويد</th><th>تردد</th><th>الدرجة</th><th>التقدير</th><th>ملاحظة</th></tr></thead><tbody>${rows.length ? rows.map((r, i) => { const g = gradeOf(r.score); return `<tr><td class="n">${i + 1}</td><td>${esc(r.sid ? sName(r.sid) || r.name : r.name) || '&nbsp;'}</td><td>${esc(r.level)}</td><td>${esc(r.portion)}</td><td>${esc(r.hifz)}</td><td>${esc(r.tajweed)}</td><td>${esc(r.tarad)}</td><td><b>${r.score ?? ''}</b></td><td>${g ? g.l : ''}</td><td>${esc(r.note)}</td></tr>`; }).join('') : '<tr><td colspan="10">—</td></tr>'}</tbody></table>
      ${!blank && rows.filter(r => r.score != null).length ? `<div class="small">متوسط الدرجات: <b>${round1(rows.filter(r => r.score != null).reduce((a, b) => a + b.score, 0) / rows.filter(r => r.score != null).length)}</b> — المجتازون: <b>${rows.filter(r => r.score >= S.settings.deduct.pass).length}</b> من ${rows.filter(r => r.score != null).length}</div>` : ''}`;
    }
    case 'noor': {
      const rows = blank ? Array.from({ length: 10 }, () => ({})) : (v || []);
      return `<table class="dtbl"><thead><tr><th class="n">م</th><th>الطفل</th><th>الدرس</th>${NOOR_COLS.map(c => `<th>${c.l}</th>`).join('')}<th>النسبة</th></tr></thead><tbody>${rows.map((r, i) => { const p = noorScore(r); return `<tr><td class="n">${i + 1}</td><td>${esc(r.sid ? sName(r.sid) || r.name : r.name) || '&nbsp;'}</td><td>${esc(r.lesson)}</td>${NOOR_COLS.map(c => `<td>${esc(r[c.k])}</td>`).join('')}<td>${p != null ? round1(p) + '%' : ''}</td></tr>`; }).join('')}</tbody></table>`;
    }
    case 'beforeafter': {
      const rows = blank ? Array.from({ length: 3 }, () => ({})) : (v || []);
      return `<table class="dtbl"><thead><tr><th>المؤشر</th><th>الوحدة</th><th>قبل المبادرة</th><th>بعد المبادرة</th><th>التغير</th></tr></thead><tbody>${rows.map(r => { const b = num(r.before), a = num(r.after); const ch = b != null && a != null ? a - b : null; const pc = ch != null && b ? ch / Math.abs(b) * 100 : null; return `<tr><td>${esc(r.ind) || '&nbsp;'}</td><td>${esc(r.unit)}</td><td>${esc(r.before)}</td><td>${esc(r.after)}</td><td><b>${ch != null ? (ch > 0 ? '+' : '') + round1(ch) + (pc != null ? ` (${pc > 0 ? '+' : ''}${round1(pc)}%)` : '') : ''}</b></td></tr>`; }).join('')}</tbody></table>${blank ? '' : baChart(rows)}`;
    }
    case 'followprev': {
      const it = blank ? Array.from({ length: 4 }, () => ({})) : (v?.items || []);
      return `<table class="dtbl"><thead><tr><th class="n">م</th><th>النوع</th><th>جانب التحسين / التوصية السابقة</th><th>الحالة الآن</th><th>الشاهد</th></tr></thead><tbody>${it.length ? it.map((x, i) => `<tr><td class="n">${i + 1}</td><td>${esc(x.kind)}</td><td>${esc(x.text) || '&nbsp;'}</td><td><b>${esc(x.st)}</b></td><td>${esc(x.ev)}</td></tr>`).join('') : '<tr><td colspan="5">—</td></tr>'}</tbody></table>`;
    }
    case 'scorecmp': return blank ? '<table class="dtbl"><tr><th>المحور</th><th>قبل</th><th>بعد</th><th>التغير</th></tr><tr><td>&nbsp;</td><td></td><td></td><td></td></tr><tr><td>&nbsp;</td><td></td><td></td><td></td></tr></table>' : (cmpHTML(v || {}) || '<div class="small">—</div>');
    case 'consistency': return blank ? '' : consistencyHTML(rec);
    case 'files': {
      if (blank || !(v || []).length) return '';
      return `<div class="dlabel">${esc(f.l)}</div><div class="dfiles">${v.filter(x => x.url?.startsWith('data:image')).map(x => `<figure><img src="${x.url}"><figcaption>${esc(x.cap || '')}</figcaption></figure>`).join('')}</div>`;
    }
  }
  return B;
}

/* بناء محتوى المستند لسجل */
function recordDocBody(rec, blank = false) {
  const t = TPL[rec.tpl]; let h = '';
  h += `<div class="doc-title">${esc(t.title)}</div>`;
  if (t.b) h += `<div class="doc-sub">البند ${t.b}: ${esc(BND_NAMES[t.b])} — رمز النموذج ${t.id}${!blank && rec.status ? ` — الحالة: ${esc(rec.status)}` : ''}</div>`;
  t.secs.forEach(s => {
    const simple = s.f.filter(f => SIMPLE.includes(f.t)); const rest = s.f.filter(f => !SIMPLE.includes(f.t));
    let inner = '';
    if (simple.length) {
      const cells = simple.map(f => [f.l, blank ? '' : esc(viewVal(f, rec.data[f.k]))]);
      inner += `<table class="dtbl info">`; for (let i = 0; i < cells.length; i += 2) inner += `<tr><th>${esc(cells[i][0])}</th><td${cells[i + 1] ? '' : ' colspan="3"'}>${cells[i][1] || '&nbsp;'}</td>${cells[i + 1] ? `<th>${esc(cells[i + 1][0])}</th><td>${cells[i + 1][1] || '&nbsp;'}</td>` : ''}</tr>`; inner += `</table>`;
    }
    rest.forEach(f => { inner += fieldDoc(f.t === 'textarea' && f.l === s.title ? Object.assign({}, f, { l: '' }) : f, rec, blank); });
    if (inner.replace(/<[^>]+>/g, '').trim() || inner.includes('<img')) h += `<div class="dsec"><div class="dsec-t">${esc(s.title)}</div>${inner}</div>`;
  });
  h += signBlock(t.sign, rec, blank);
  return h;
}
function signBlock(roles, rec, blank) {
  if (!roles || !roles.length) return '';
  const nameFor = r => blank ? '' : r.startsWith('المشرف') ? (rec?.createdByName || curName()) : r.startsWith('مدير') ? S.settings.director : r.startsWith('المعلم') ? tName(rec?.data?.teacher) : '';
  return `<table class="signs"><tr>${roles.map(r => { const sg = blank ? null : sigFor(r, rec); return `<td><div class="sr">${esc(r)}</div><div class="sn">الاسم: ${esc(nameFor(r)) || '..............................'}</div><div class="sn">التوقيع: ${sg ? `<br><img src="${sg}" height="55" style="height:55px">` : '..............................'}</div></td>`; }).join('')}</tr></table>`;
}

/* نص مختصر للإرسال بالواتساب / البريد */
function recordSummaryText(rec) {
  const t = TPL[rec.tpl]; const d = rec.data; const L = [];
  L.push(`*${S.settings.orgLeft}*`); L.push(`*${t.title}*`);
  if (d.date) L.push(`📅 التاريخ: ${fmtDate(d.date)}`);
  if (d.teacher) L.push(`👤 المعلم: ${tName(d.teacher)}`);
  if (d.circle) L.push(`🕌 الحلقة: ${cName(d.circle)}`);
  if (d.student) L.push(`🧒 الطالب: ${sName(d.student)}`);
  if (d.type) L.push(`نوع الزيارة: ${d.type}`);
  if (d.goal && typeof d.goal === 'string') L.push(`🎯 الهدف: ${d.goal}`);
  if (d.name) L.push(`المبادرة: ${d.name}`);
  const sc = recScore(rec); if (sc && sc.pct != null) L.push(`📊 النتيجة: ${round1(sc.pct)}% — ${sc.grade.l}`);
  if (d.strengths) L.push(`\n✅ *نقاط القوة:*\n${d.strengths}`);
  if (d.improve) L.push(`\n🔧 *جوانب التحسين:*\n${d.improve}`);
  t.secs.forEach(s => s.f.forEach(f => { if (f.t === 'recs' && (d[f.k] || []).length) L.push(`\n📌 *${f.l}:*\n` + d[f.k].map((r, i) => `${i + 1}) ${r.obs ? r.obs + ' ← ' : ''}${r.text || ''}${r.due ? ' (حتى ' + fmtDate(r.due, false) + ')' : ''}${r.status ? ' [' + r.status + ']' : ''}`).join('\n')); }));
  if (d.msg) L.push(`\n${d.msg}`);
  if (d.parentMsg) L.push(`\n${d.parentMsg}`);
  if (rec.createdByName || curName()) L.push(`\nالمشرف: ${rec.createdByName || curName()}`);
  return L.join('\n');
}
