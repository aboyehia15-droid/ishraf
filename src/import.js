/* ===================== تعبئة النماذج من ملفات (Excel / CSV / JSON) ===================== */
/* ---- تحويل القيم ---- */
function hijriToIso(y, m, d) {
  let t = Date.UTC(622, 6, 16) + ((y - 1) * 354.367 + (m - 1) * 29.53 + (d - 1)) * 864e5;
  const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { year: 'numeric', month: 'numeric', day: 'numeric' });
  for (let i = -45; i <= 45; i++) { const dt = new Date(t + i * 864e5); const p = Object.fromEntries(fmt.formatToParts(dt).map(x => [x.type, x.value])); if (+p.year === y && +p.month === m && +p.day === d) return dt.toISOString().slice(0, 10); }
  return '';
}
function parseDateAny(v) {
  if (v == null || v === '') return '';
  let s = toEnDigits(String(v)).trim().replace(/[هـم]+$/g, '').trim();
  if (/^\d{4,6}(\.\d+)?$/.test(s) && +s > 20000 && +s < 80000) { const dt = new Date(Date.UTC(1899, 11, 30) + Math.floor(+s) * 864e5); return dt.toISOString().slice(0, 10); }
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (m) { const [y, mo, d] = [+m[1], +m[2], +m[3]]; return y < 1700 ? hijriToIso(y, mo, d) : `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`; }
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
  if (m) { const [d, mo, y] = [+m[1], +m[2], +m[3]]; return y < 1700 ? hijriToIso(y, mo, d) : `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`; }
  const dt = new Date(s); return isNaN(dt) ? '' : dt.toISOString().slice(0, 10);
}
function findByName(list, text) {
  const n = norm(text); if (!n) return null;
  return list.find(x => norm(x.name) === n) || list.find(x => norm(x.name).includes(n) || n.includes(norm(x.name)));
}
function parseScore(v, scale) {
  if (v == null) return undefined; const s = norm(toEnDigits(String(v))); if (!s) return undefined;
  const sc = SCALES[scale]; if (!sc) return undefined;
  if (/^(لا ينطبق|n\/?a|na|غ)$/.test(s)) return sc.na ? 'na' : undefined;
  const nv = num(s); if (nv != null && sc.levels.some(l => l.v === nv)) return nv;
  const byLabel = sc.levels.find(l => norm(l.l) === s); if (byLabel) return byLabel.v;
  const syn = [[/^(ممتاز|متميز|عالي|نعم|✔|✓|صح|يوجد|متحقق|موافق بشده)$/, 'top'], [/^(جيد جدا|جيد|موافق)$/, 'hi'], [/^(مقبول|جزئيا|جزئي|متوسط|محايد)$/, 'mid'], [/^(ضعيف|لا|✗|×|خطا|لا يوجد|غير متحقق|لم ينفذ|غير موافق)$/, 'low']];
  const lv = sc.levels.map(l => l.v).sort((a, b) => b - a);
  for (const [re, k] of syn) if (re.test(s)) return k === 'top' ? lv[0] : k === 'low' ? lv[lv.length - 1] : k === 'hi' ? lv[Math.min(1, lv.length - 1)] : lv[Math.floor(lv.length / 2)];
  return undefined;
}
const cellStr = v => v == null ? '' : String(v).trim();

/* ---- قالب Excel لنموذج واحد (قابل للتعبئة والإرجاع) ---- */
function recRawVal(f, v) {
  if (f.t === 'teacher') return tName(v); if (f.t === 'circle') return cName(v); if (f.t === 'student') return sName(v);
  if (f.t === 'checks') return (v || []).join('، '); if (f.t === 'circles') return (v || []).map(cName).join('، ');
  if (f.t === 'recref') return ''; return v ?? '';
}
function formSheets(rec) {
  const t = TPL[rec.tpl]; const flds = t.secs.flatMap(s => s.f); const d = rec.data; const out = [];
  out.push({ name: 'البيانات', rows: [['البيان', 'القيمة', 'ملاحظة للتعبئة'], ...flds.filter(f => (SIMPLE.includes(f.t) && f.t !== 'recref') || f.t === 'textarea').map(f => [f.l, recRawVal(f, d[f.k]), f.t === 'date' ? 'تاريخ: 2026-12-03 أو 03/12/2026 أو هجري 1448/06/12' : f.o ? 'من: ' + f.o.join(' / ') : f.t === 'teacher' ? 'اسم المعلم كما في التطبيق' : f.t === 'circle' ? 'اسم الحلقة كما في التطبيق' : f.t === 'student' ? 'اسم الطالب كما في التطبيق' : ''])] });
  flds.forEach(f => {
    if (f.t === 'rating') {
      const v = ensureRatingSnap(f, rec); const sc = SCALES[v.scale];
      const rows = [['المحور', 'المعيار', 'الدرجة', 'الشاهد']];
      v.snap.forEach((dm, di) => dm.items.forEach((it, ii) => { const s = v.scores[`${di}-${ii}`]; rows.push([dm.name, it, s === 'na' ? 'لا ينطبق' : (s ?? ''), v.ev[`${di}-${ii}`] || '']); }));
      out.push({ name: 'التقييم', rows }); out.push({ name: 'سلم الدرجات', rows: [['الدرجة', 'المعنى'], ...sc.levels.map(l => [l.v, l.l + (l.d ? ' — ' + l.d : '')]), ...(sc.na ? [['لا ينطبق', 'يُستبعد من الحساب']] : [])] });
    }
    if (f.t === 'sample') { const rows = (d[f.k] || []).length ? d[f.k] : (d.circle ? studentsOf(d.circle).map(s => ({ name: s.name, level: s.level || s.track || '' })) : []); out.push({ name: 'الطلاب', rows: [['اسم الطالب', 'المستوى', 'المقدار المسموع', 'أخطاء الحفظ', 'أخطاء التجويد', 'تردد', 'الدرجة (اختياري بدل الأخطاء)', 'ملاحظة'], ...rows.map(r => [r.sid ? sName(r.sid) : r.name, r.level || '', r.portion || '', r.hifz ?? '', r.tajweed ?? '', r.tarad ?? '', '', r.note || ''])] }); }
    if (f.t === 'noor') { const rows = (d[f.k] || []).length ? d[f.k] : (d.circle ? studentsOf(d.circle).map(s => ({ name: s.name })) : []); out.push({ name: 'النورانية', rows: [['اسم الطفل', 'الدرس الحالي', ...NOOR_COLS.map(c => c.l + ' (1-4)'), 'ملاحظة'], ...rows.map(r => [r.sid ? sName(r.sid) : r.name, r.lesson || '', ...NOOR_COLS.map(c => r[c.k] ?? ''), r.note || ''])] }); }
    if (f.t === 'table') out.push({ name: (f.l || 'جدول').slice(0, 28), rows: [f.cols.map(c => c.l), ...(d[f.k] || []).map(r => f.cols.map(c => recRawVal(c, r[c.k])))] });
    if (f.t === 'recs') out.push({ name: 'التوصيات', rows: [[...(f.obs ? ['الملاحظة'] : []), 'التوصية', 'المسؤول', 'تاريخ الاستحقاق', 'الحالة'], ...(d[f.k] || []).map(r => [...(f.obs ? [r.obs || ''] : []), r.text || '', r.owner || '', r.due || '', r.status || 'جديدة'])] });
    if (f.t === 'beforeafter') out.push({ name: 'قبل وبعد', rows: [['المؤشر', 'الوحدة', 'قبل', 'بعد'], ...(d[f.k] || []).map(r => [r.ind, r.unit, r.before, r.after])] });
    if (f.t === 'models') out.push({ name: 'نماذج الطلاب', rows: [['النموذج', 'اسم الطالب / المقطع', 'الحفظ (من 3)', 'التجويد (من 2)'], ...(d[f.k] || [{}, {}]).map((m, i) => [i ? 'الثاني' : 'الأول', m.name || '', m.hifz ?? '', m.tajweed ?? ''])] });
    if (f.t === 'matrix') { const v = d[f.k] || {}; out.push({ name: 'التصنيف', rows: [['التصنيف', ...f.cols], ...f.rows.map((r, ri) => [r, ...f.cols.map((_, ci) => v[ri + '-' + ci] ?? '')])] }); }
  });
  return out;
}
function edTemplate() { if (!ED) return; exportExcel(formSheets(ED.rec), 'قالب تعبئة - ' + TPL[ED.rec.tpl].title); }

/* ---- تعبئة نموذج مفتوح من ملف ---- */
async function edImport() {
  if (!ED) return; if (!canEditRec(ED.rec)) return toast('🔒 لا تملك صلاحية تعديل هذا السجل');
  const [f] = await pickFile('.xlsx,.xlsm,.csv,.txt,.json'); if (!f) return;
  let sheets; try { sheets = await readTableFile(f); } catch (e) { return toast('تعذر قراءة الملف: ' + e.message, 4000); }
  sheets = sheets.flatMap(s => s.json ? jsonToSheets(s.json) : [s]).filter(s => s.rows && s.rows.length);
  const rep = fillRecordFromSheets(ED.rec, sheets);
  ED.dirty = true; renderEditor();
  audit('استيراد', 'سجل', recTitle(ED.rec), 'تعبئة من ملف: ' + f.name, ED.rec.id);
  modal(`<h3>⤵ نتيجة التعبئة من الملف</h3><ul>${rep.done.map(x => `<li>✅ ${esc(x)}</li>`).join('')}${rep.warn.map(x => `<li>⚠️ ${esc(x)}</li>`).join('')}</ul>${!rep.done.length ? '<p class="muted">لم يُعثر على بيانات مطابقة. نزّل «قالب Excel لهذا النموذج» واملأه ثم أعد المحاولة.</p>' : '<p class="muted small">راجع النموذج ثم اضغط حفظ.</p>'}<div class="mbtns"><button class="btn" onclick="closeModal()">تم</button></div>`);
}
const FIELD_SYN = { teacher: ['المعلم', 'اسم المعلم', 'المعلمه', 'المعلم/ه', 'teacher'], circle: ['الحلقه', 'اسم الحلقه', 'الفصل', 'المجموعه', 'class', 'circle'], student: ['الطالب', 'اسم الطالب', 'الدارس', 'student'], date: ['التاريخ', 'تاريخ', 'date'] };
function fieldForHeader(h, flds) {
  const n = norm(h); if (!n) return null;
  return flds.find(f => f.l && norm(f.l) === n) || flds.find(f => f.l && n.length > 3 && (norm(f.l).startsWith(n) || n.startsWith(norm(f.l)))) || flds.find(f => (FIELD_SYN[f.t] || FIELD_SYN[f.k] || []).some(x => norm(x) === n));
}
/* يبحث عن صف العناوين الحقيقي في أول 15 صفًا (يتجاوز العناوين والشعارات أعلى الملف) */
function findHeader(rows, score) { let best = -1, bi = 0; rows.slice(0, 15).forEach((r, i) => { const sc = score(r || []); if (sc > best) { best = sc; bi = i; } }); return best > 0 ? { i: bi, sc: best } : null; }
function sheetWithHead(sheets, score) { let best = null; sheets.forEach(s => { const h = findHeader(s.rows, score); if (h && (!best || h.sc > best.h.sc)) best = { s, h }; }); return best ? { name: best.s.name, rows: best.s.rows.slice(best.h.i) } : null; }
function headIdx(row, ...names) { const H = row.map(x => norm(x)); for (const n of names) { const i = H.findIndex(h => h === norm(n) || h.startsWith(norm(n))); if (i >= 0) return i; } return -1; }
function fillRecordFromSheets(rec, sheets) {
  const t = TPL[rec.tpl]; const flds = t.secs.flatMap(s => s.f); const d = rec.data; const done = [], warn = [];
  const byName = n => sheets.find(s => norm(s.name).startsWith(norm(n)));
  // 1) البيانات (البيان | القيمة) — أو صف عناوين واحد مع صف قيم
  let info = byName('البيانات'); const labelMap = Object.fromEntries(flds.filter(f => f.l).map(f => [norm(f.l), f]));
  const setField = (f, val) => {
    const s = cellStr(val); if (!s) return false;
    if (f.t === 'date') { const iso = parseDateAny(s); if (!iso) { warn.push(`تاريخ غير مفهوم في «${f.l}»: ${s}`); return false; } d[f.k] = iso; }
    else if (f.t === 'teacher') { const x = findByName(S.teachers, s); if (!x) { warn.push(`لم يُعثر على المعلم: ${s}`); return false; } d[f.k] = x.id; }
    else if (f.t === 'circle') { const x = findByName(S.circles, s); if (!x) { warn.push(`لم يُعثر على الحلقة: ${s}`); return false; } d[f.k] = x.id; }
    else if (f.t === 'student') { const x = findByName(S.students, s); if (!x) { warn.push(`لم يُعثر على الطالب: ${s}`); return false; } d[f.k] = x.id; }
    else if (f.t === 'number') d[f.k] = num(s) ?? s;
    else if (f.t === 'checks') d[f.k] = s.split(/[،,]/).map(x => x.trim()).filter(Boolean);
    else if (f.t === 'circles') d[f.k] = s.split(/[،,]/).map(x => findByName(S.circles, x)?.id).filter(Boolean);
    else if (f.t === 'select') { const o = f.o.find(x => norm(x) === norm(s)) || f.o.find(x => norm(x).includes(norm(s))); d[f.k] = o || s; }
    else d[f.k] = s;
    return true;
  };
  let nInfo = 0, skipped = 0; const simpleF = flds.filter(f => f.l && ((SIMPLE.includes(f.t) && f.t !== 'recref') || f.t === 'textarea'));
  if (!info) info = sheets.find(s => s.rows.filter(r => r && fieldForHeader(r[0], simpleF)).length >= 2);
  if (info) info.rows.forEach(r => { if (!r) return; const f = fieldForHeader(r[0], simpleF); if (f) { if (setField(f, r[1])) nInfo++; } else if (cellStr(r[0])) skipped++; });
  else {
    const hs = sheetWithHead(sheets, r => r.filter(h => fieldForHeader(h, simpleF)).length);
    if (hs && hs.rows.length >= 2) {
      // إن كان الملف يحوي صفوفًا كثيرة: اختر الصف المطابق لمعلم/حلقة/طالب هذا النموذج إن وُجد
      const head = hs.rows[0]; const fmap = head.map(h => fieldForHeader(h, simpleF));
      const keyCols = fmap.map((f, i) => f && ['teacher', 'circle', 'student'].includes(f.t) && d[f.k] ? i : -1).filter(i => i >= 0);
      let row = hs.rows.slice(1).find(r => r && keyCols.length && keyCols.every(i => { const f = fmap[i]; const want = f.t === 'teacher' ? tName(d[f.k]) : f.t === 'circle' ? cName(d[f.k]) : sName(d[f.k]); return norm(r[i]) === norm(want); })) || hs.rows.slice(1).find(r => r && r.some(x => cellStr(x)));
      if (row) head.forEach((h, i) => { const f = fmap[i]; if (f) { if (setField(f, row[i])) nInfo++; } else if (cellStr(h)) skipped++; });
      if (hs.rows.length > 2) warn.push(`الملف فيه ${hs.rows.length - 1} صفًا، أُخذ منها الصف المطابق لهذا النموذج فقط`);
    }
  }
  if (skipped) warn.push(`تم تجاهل ${skipped} معلومة/عمودًا لا تخص هذا النموذج`);
  if (nInfo) { done.push(`${nInfo} حقل من البيانات`); ['circle', 'teacher', 'student', 'date'].forEach(k => { if (d[k]) applyAutos(rec, k); }); }
  // 2) التقييم
  const rf = flds.find(f => f.t === 'rating'); const rs = byName('التقييم') || sheetWithHead(sheets, r => (headIdx(r, 'المعيار', 'المؤشر', 'البند') >= 0 ? 1 : 0) + (headIdx(r, 'الدرجة', 'التقدير') >= 0 ? 1 : 0) > 1 ? 2 : 0);
  if (rf && rs) {
    const v = ensureRatingSnap(rf, rec); const h = rs.rows[0]; const iC = headIdx(h, 'المعيار', 'المؤشر', 'البند'), iS = headIdx(h, 'الدرجة', 'التقدير', 'القيمة'), iE = headIdx(h, 'الشاهد');
    let n = 0, miss = 0;
    rs.rows.slice(1).forEach(r => {
      const txt = norm(r[iC]); if (!txt) return;
      let key = null; v.snap.some((dm, di) => dm.items.some((it, ii) => { const a = norm(it); if (a === txt || a.includes(txt) || txt.includes(a) || norm(splitSkill(it).t) === txt) { key = `${di}-${ii}`; return true; } }));
      if (!key) { miss++; return; }
      const sc = parseScore(r[iS], v.scale); if (sc !== undefined) { v.scores[key] = sc; n++; }
      if (iE >= 0 && cellStr(r[iE])) v.ev[key] = cellStr(r[iE]);
    });
    if (n) done.push(`${n} درجة في التقييم`); if (miss) warn.push(`${miss} معيارًا في الملف لم يُطابق معايير النموذج`);
  }
  // 3) الطلاب (السبر)
  const sf = flds.find(f => f.t === 'sample'); const ss = sf && (sheetWithHead(sheets, r => headIdx(r, 'اسم الطالب', 'الطالب', 'الاسم', 'اسم الدارس') >= 0 && headIdx(r, 'أخطاء الحفظ', 'الدرجة', 'درجة', 'النتيجه', 'المقدار') >= 0 ? 2 + (headIdx(r, 'أخطاء الحفظ') >= 0 ? 1 : 0) : 0));
  if (sf && ss) {
    const h = ss.rows[0]; const ix = { name: headIdx(h, 'اسم الطالب', 'الطالب', 'الاسم', 'اسم الدارس'), level: headIdx(h, 'المستوى'), portion: headIdx(h, 'المقدار'), hifz: headIdx(h, 'أخطاء الحفظ'), tajweed: headIdx(h, 'أخطاء التجويد'), tarad: headIdx(h, 'تردد', 'التردد'), score: headIdx(h, 'الدرجة', 'درجة', 'النتيجه'), note: headIdx(h, 'ملاحظة', 'ملاحظات'), circle: headIdx(h, 'الحلقة', 'اسم الحلقة', 'الفصل') };
    const rows = []; let unk = 0, other = 0;
    const mine = d.circle ? studentsOf(d.circle) : null; const fileHasMine = mine && ss.rows.slice(1).some(r => findByName(mine, r[ix.name]));
    ss.rows.slice(1).forEach(r => {
      const nm = cellStr(r[ix.name]); if (!nm) return;
      if (d.circle && ix.circle >= 0 && cellStr(r[ix.circle]) && norm(r[ix.circle]) !== norm(cName(d.circle))) { other++; return; }
      if (fileHasMine && ix.circle < 0 && !findByName(mine, nm)) { other++; return; } const st = findByName(d.circle ? studentsOf(d.circle) : S.students, nm) || findByName(S.students, nm); if (!st) unk++;
      const row = { sid: st?.id || '', name: st?.name || nm, level: cellStr(r[ix.level]) || st?.level || '', portion: cellStr(r[ix.portion]), hifz: cellStr(r[ix.hifz]), tajweed: cellStr(r[ix.tajweed]), tarad: cellStr(r[ix.tarad]), note: cellStr(r[ix.note]) };
      const direct = ix.score >= 0 ? num(r[ix.score]) : null; row.score = direct != null && row.hifz === '' && row.tajweed === '' ? direct : sampleScore(row);
      if (row.score != null || row.portion) rows.push(row);
    });
    if (rows.length) { d[sf.k] = rows; done.push(`نتائج ${rows.length} طالبًا`); } if (unk) warn.push(`${unk} طالبًا غير مسجلين في التطبيق (أُضيفوا بأسمائهم)`); if (other) warn.push(`تم تجاهل ${other} طالبًا من حلقات أخرى`);
  }
  // 4) النورانية
  const nf = flds.find(f => f.t === 'noor'); const ns = nf && (byName('النورانية') || sheetWithHead(sheets, r => headIdx(r, 'اسم الطفل', 'اسم الطالب', 'الاسم') >= 0 ? NOOR_COLS.filter(c => headIdx(r, c.l) >= 0).length : 0));
  if (nf && ns) {
    const h = ns.rows[0]; const iN = headIdx(h, 'اسم الطفل', 'اسم الطالب', 'الاسم'), iL = headIdx(h, 'الدرس'), iNote = headIdx(h, 'ملاحظة'); const cix = NOOR_COLS.map(c => headIdx(h, c.l));
    const mineN = d.circle ? studentsOf(d.circle) : null; const hasMineN = mineN && ns.rows.slice(1).some(r => findByName(mineN, r[iN]));
    const rows = ns.rows.slice(1).filter(r => cellStr(r[iN]) && (!hasMineN || findByName(mineN, r[iN]))).map(r => { const st = findByName(S.students, r[iN]); const o = { sid: st?.id || '', name: st?.name || cellStr(r[iN]), lesson: cellStr(r[iL]), note: cellStr(r[iNote]) }; NOOR_COLS.forEach((c, i) => { const n = num(r[cix[i]]); if (n >= 1 && n <= 4) o[c.k] = String(n); }); return o; });
    if (rows.length) { d[nf.k] = rows; done.push(`تقييم ${rows.length} طفلًا في النورانية`); }
  }
  // 5) الجداول والتوصيات وغيرها
  flds.forEach(f => {
    if (f.t === 'table') { const s = byName((f.l || 'جدول').slice(0, 28)) || sheetWithHead(sheets, r => { const n = f.cols.filter(c => headIdx(r, c.l) >= 0).length; return n >= Math.min(2, f.cols.length) ? n : 0; }); if (!s) return; const h = s.rows[0]; const ci = f.cols.map(c => headIdx(h, c.l));
      const rows = s.rows.slice(1).filter(r => r.some(x => cellStr(x))).map(r => Object.fromEntries(f.cols.map((c, i) => { let v = cellStr(r[ci[i]]); if (c.t === 'date') v = parseDateAny(v); if (c.t === 'teacher') v = findByName(S.teachers, v)?.id || ''; if (c.t === 'circle') v = findByName(S.circles, v)?.id || ''; return [c.k, v]; })));
      if (rows.length) { d[f.k] = rows; done.push(`${rows.length} صفًا في «${f.l}»`); } }
    if (f.t === 'recs') { const s = byName('التوصيات') || sheetWithHead(sheets, r => headIdx(r, 'التوصية', 'التوصيات') >= 0 ? 1 : 0); if (!s) return; const h = s.rows[0]; const ix = { obs: headIdx(h, 'الملاحظة'), text: headIdx(h, 'التوصية', 'الإجراء'), owner: headIdx(h, 'المسؤول'), due: headIdx(h, 'تاريخ الاستحقاق', 'الاستحقاق'), status: headIdx(h, 'الحالة') };
      const rows = s.rows.slice(1).filter(r => cellStr(r[ix.text]) || cellStr(r[ix.obs])).map(r => ({ id: uid(), obs: cellStr(r[ix.obs]), text: cellStr(r[ix.text]), owner: cellStr(r[ix.owner]), due: parseDateAny(r[ix.due]), status: REC_STATUS.find(x => norm(x) === norm(r[ix.status])) || 'جديدة' }));
      if (rows.length) { d[f.k] = rows; done.push(`${rows.length} توصية`); } }
    if (f.t === 'beforeafter') { const s = byName('قبل وبعد'); if (!s) return; const rows = s.rows.slice(1).filter(r => cellStr(r[0])).map(r => ({ ind: cellStr(r[0]), unit: cellStr(r[1]), before: cellStr(r[2]), after: cellStr(r[3]) })); if (rows.length) { d[f.k] = rows; done.push(`${rows.length} مؤشرًا قبل وبعد`); } }
    if (f.t === 'models') { const s = byName('نماذج الطلاب'); if (!s) return; const rows = s.rows.slice(1, 3).map(r => ({ name: cellStr(r[1]), hifz: cellStr(r[2]), tajweed: cellStr(r[3]) })); if (rows.length) { while (rows.length < 2) rows.push({}); d[f.k] = rows; done.push('نماذج الطالبين'); } }
    if (f.t === 'matrix') { const s = byName('التصنيف'); if (!s) return; const v = {}; f.rows.forEach((rn, ri) => { const r = s.rows.find(x => norm(x[0]) === norm(rn)); if (r) f.cols.forEach((_, ci) => { if (cellStr(r[ci + 1])) v[ri + '-' + ci] = cellStr(r[ci + 1]); }); }); d[f.k] = v; done.push('جدول التصنيف'); }
  });
  return { done, warn };
}

/* ---- استيراد سجلات كثيرة دفعة واحدة (كل صف = سجل) ---- */
function bulkColumns(tplId) {
  const t = TPL[tplId]; const flds = t.secs.flatMap(s => s.f); const cols = [];
  flds.forEach(f => { if ((SIMPLE.includes(f.t) && f.t !== 'recref') || f.t === 'textarea') cols.push({ l: f.l, f }); });
  const rf = flds.find(f => f.t === 'rating');
  if (rf) { const tmp = { tpl: tplId, data: {} }; const v = ensureRatingSnap(rf, tmp); const all = v.snap.flatMap(dm => dm.items.map(it => splitSkill(it).s)); v.snap.forEach((dm, di) => dm.items.forEach((it, ii) => { const sk = splitSkill(it).s; cols.push({ l: (splitSkill(it).t || it), crit: `${di}-${ii}`, rf, alt: [it, ...(sk && all.filter(x => x === sk).length === 1 ? [sk] : [])] }); })); }
  if (flds.some(f => f.t === 'recs')) cols.push({ l: 'التوصيات (كل توصية في سطر)', recs: flds.find(f => f.t === 'recs') });
  return cols;
}
function bulkDialog() {
  if (!need('rec_add') || !need('import')) return;
  const tpls = TEMPLATES.filter(t => t.secs.some(s => s.f.some(f => f.t === 'rating' || f.t === 'textarea')));
  modal(`<h3>⤵ استيراد سجلات ونتائج من ملف</h3>
  <p class="muted small">طريقتان للتعبئة من البيانات والنتائج:</p>
  <div class="card" style="box-shadow:none"><b>1) سجلات كثيرة دفعة واحدة</b> — كل صف في ملف Excel يصبح سجلًا (مثل: تقييمات كل المعلمين، أو تقارير كل الطلاب).
  <div class="fgrid" style="margin-top:.5rem"><div class="fld wide"><label>نوع النموذج</label><select id="blkT">${[6, 1, 2, 3, 4, 5, 0].map(b => `<optgroup label="${esc(BND_NAMES[b])}">${tpls.filter(t => t.b === b).map(t => `<option value="${t.id}">${esc(t.title)}</option>`).join('')}</optgroup>`).join('')}</select></div></div>
  <div class="acts" style="margin-top:.5rem"><button class="btn ghost" onclick="bulkTemplate($('#blkT').value)">⬇️ تنزيل قالب Excel لهذا النموذج</button><button class="btn" onclick="bulkImport($('#blkT').value)">⤵ اختيار الملف واستيراده</button></div></div>
  <div class="card" style="box-shadow:none"><b>2) تعبئة نموذج واحد بالتفصيل</b> — مثل سبر طلاب حلقة كاملة بنتائجهم، أو زيارة بكل معاييرها وتوصياتها: افتح النموذج ثم اضغط <b>«⤵ تعبئة من ملف»</b> في أعلاه، ومنه تنزّل قالبه الخاص.</div>
  <p class="muted small">يقبل: Excel (xlsx) أو CSV أو ملف JSON مُصدَّر من منصة متابعة الحلقات. الأسماء تُطابَق مع المعلمين والحلقات والطلاب المسجلين، والتواريخ تُقبل ميلادية أو هجرية.</p>
  <div id="blkOut"></div><div class="mbtns"><button class="btn ghost" onclick="closeModal()">إغلاق</button></div>`, true);
}
function bulkTemplate(tplId) {
  const cols = bulkColumns(tplId); const t = TPL[tplId];
  const ex = cols.map(c => c.f?.t === 'date' ? todayISO() : c.f?.t === 'teacher' ? (S.teachers[0]?.name || 'اسم المعلم') : c.f?.t === 'circle' ? (S.circles[0]?.name || 'اسم الحلقة') : c.f?.t === 'student' ? (S.students[0]?.name || 'اسم الطالب') : c.f?.o ? c.f.o[0] : c.crit ? SCALES[c.rf ? ensureRatingSnap(c.rf, { tpl: tplId, data: {} }).scale : 'r4'].levels[0].v : '');
  exportExcel([{ name: 'السجلات', rows: [cols.map(c => c.l)] }, { name: 'مثال', rows: [cols.map(c => c.l), ex] }, { name: 'تعليمات', rows: [['التعليمات'], ['اكتب بياناتك في ورقة «السجلات» — كل صف = سجل واحد. ورقة «مثال» للاسترشاد فقط ولا تُستورد.'], ['الدرجات: أرقام السلم أو كلمات مثل متميز / جيد جدًا / مقبول / ضعيف / يوجد / لا يوجد / لا ينطبق.'], ['التواريخ: 2026-12-03 أو 03/12/2026 أو هجري 1448/06/12.'], ['أسماء المعلمين والحلقات والطلاب تكتب كما هي مسجلة في التطبيق.'], ['النموذج: ' + t.title]] }], 'قالب استيراد - ' + t.title);
}
async function bulkImport(tplId) {
  const [file] = await pickFile('.xlsx,.xlsm,.csv,.txt,.json'); if (!file) return;
  let sheets; try { sheets = await readTableFile(file); } catch (e) { return toast('تعذر قراءة الملف: ' + e.message, 4000); }
  sheets = sheets.flatMap(s => s.json ? jsonToSheets(s.json) : [s]).filter(s => s.rows && s.rows.length > 1 && !/^(مثال|تعليمات|سلم)/.test(s.name));
  const cols = bulkColumns(tplId); const t = TPL[tplId];
  const flds = t.secs.flatMap(s => s.f).filter(f => f.l);
  const colFor = h => { const n = norm(h); if (!n) return null; const f = fieldForHeader(h, flds); const byF = f && cols.find(c => c.f === f); return byF || cols.find(c => norm(c.l) === n) || cols.find(c => (c.alt || []).some(a => norm(a) === n)) || cols.find(c => (c.crit || c.recs) && n.length > 6 && (norm(c.l).includes(n) || n.includes(norm(c.l)))) || null; };
  const shH = sheetWithHead(sheets, r => r.filter(h => colFor(h)).length);
  if (!shH) return toast('لم تُطابق أعمدة الملف حقول النموذج — استخدم القالب', 4000);
  const sh = shH; const head = sh.rows[0]; const map = head.map(h => colFor(h));
  const used = map.filter(Boolean).length; if (!used) return toast('لم تُطابق أعمدة الملف حقول النموذج — استخدم القالب', 4000);
  let made = 0; const warns = new Set();
  for (const r of sh.rows.slice(1)) {
    if (!map.some((c, i) => c && cellStr(r[i]))) continue;
    const rec = { id: uid(), tpl: tplId, status: 'مسودة', data: {}, createdAt: new Date().toISOString(), isNew: true };
    t.secs.forEach(s => s.f.forEach(f => { if (f.def && rec.data[f.k] == null) rec.data[f.k] = f.def === 'org' ? S.settings.orgLeft : f.def === 'term' ? S.settings.term : f.def === 'me' ? curName() : f.def; }));
    const infoRows = [['البيان', 'القيمة']]; const rateRows = [['المعيار', 'الدرجة']]; let recsTxt = '';
    map.forEach((c, i) => { if (!c) return; if (c.f) infoRows.push([c.f.l, r[i]]); else if (c.crit) { const [di, ii] = c.crit.split('-').map(Number); rateRows.push([ensureRatingSnap(c.rf, rec).snap[di].items[ii], r[i]]); } else if (c.recs) recsTxt = cellStr(r[i]); });
    const res = fillRecordFromSheets(rec, [{ name: 'البيانات', rows: infoRows }, { name: 'التقييم', rows: rateRows }]); res.warn.forEach(w => warns.add(w));
    const rf = t.secs.flatMap(s => s.f).find(f => f.t === 'recs'); if (rf && recsTxt) rec.data[rf.k] = recsTxt.split(/\n|؛/).map(x => x.trim()).filter(Boolean).map(x => ({ id: uid(), text: x, owner: tName(rec.data.teacher), status: 'جديدة', due: '' }));
    if (!rec.data.date) rec.data.date = todayISO();
    delete rec.isNew; rec.createdBy = CUR?.id || ''; rec.createdByName = curName(); rec.updatedAt = new Date().toISOString(); rec.importedFrom = file.name;
    S.records.push(rec); made++;
  }
  audit('استيراد', 'سجل', t.title, `${made} سجل من ${file.name}`); persist(); render();
  const ignored = head.filter((h, i) => cellStr(h) && !map[i]);
  $('#blkOut').innerHTML = `<div class="hintbar">✅ تم إنشاء <b>${made}</b> سجل «${esc(t.title)}» كمسودات. أُخذ من الملف <b>${used}</b> عمودًا تخص النموذج${ignored.length ? ` وتم تجاهل <b>${ignored.length}</b> عمودًا غير مطلوبة (${ignored.slice(0, 6).map(esc).join('، ')}${ignored.length > 6 ? '…' : ''})` : ''}.${warns.size ? `<br>⚠️ ${[...warns].slice(0, 8).map(esc).join('<br>⚠️ ')}` : ''}<br><a href="#" onclick="closeModal();go('records',{tpl:'${tplId}',b:''});return false">عرض السجلات المستوردة ←</a></div>`;
  toast(`تم استيراد ${made} سجل`);
}
