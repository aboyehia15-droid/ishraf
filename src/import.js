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
  for (const [re, k] of syn) if (re.test(s)) return k === 'top' ? lv[0] : k === 'low' ? (scale === 's5' ? 1 : lv[lv.length - 1]) : k === 'hi' ? lv[Math.min(1, lv.length - 1)] : lv[Math.floor(lv.length / 2)];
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

/* ===================== الاستيراد من عدة مصادر ودمجها ===================== */
const FIELD_SYN = { teacher: ['المعلم', 'اسم المعلم', 'المعلمه', 'المعلم/ه', 'teacher'], circle: ['الحلقه', 'اسم الحلقه', 'الفصل', 'المجموعه', 'class', 'circle'], student: ['الطالب', 'اسم الطالب', 'الدارس', 'student'], date: ['التاريخ', 'تاريخ', 'date'] };
function fieldForHeader(h, flds) {
  const n = norm(h); if (!n) return null;
  return flds.find(f => f.l && norm(f.l) === n) || flds.find(f => f.l && n.length > 3 && (norm(f.l).startsWith(n) || n.startsWith(norm(f.l)))) || flds.find(f => (FIELD_SYN[f.t] || FIELD_SYN[f.k] || []).some(x => norm(x) === n));
}
/* يبحث عن صف العناوين الحقيقي في أول 15 صفًا (يتجاوز العناوين والشعارات أعلى الملف) */
function findHeader(rows, score) { let best = -1, bi = 0; rows.slice(0, 15).forEach((r, i) => { const sc = score(r || []); if (sc > best) { best = sc; bi = i; } }); return best > 0 ? { i: bi, sc: best } : null; }
function sheetWithHead(sheets, score) { let best = null; sheets.forEach(s => { const h = findHeader(s.rows, score); if (h && (!best || h.sc > best.h.sc)) best = { s, h }; }); return best ? { name: best.s.name, rows: best.s.rows.slice(best.h.i) } : null; }
function headIdx(row, ...names) { const H = row.map(x => norm(x)); for (const n of names) { const i = H.findIndex(h => h === norm(n) || h.startsWith(norm(n))); if (i >= 0) return i; } return -1; }

const emptyVal = v => v == null || v === '' || (Array.isArray(v) && !v.length) || (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length);
/* تعبئة سجل من جداول مصدر واحد — mode: 'fill' يكمل الناقص فقط، 'update' يحدّث بما في المصدر */
function fillRecordFromSheets(rec, sheets, mode = 'update') {
  const t = TPL[rec.tpl]; const flds = t.secs.flatMap(s => s.f); const d = rec.data; const done = [], warn = []; let kept = 0;
  const byName = n => sheets.find(s => norm(s.name).startsWith(norm(n)));
  const can = (cur) => mode === 'update' || emptyVal(cur) || (kept++, false);
  let info = byName('البيانات');
  const setField = (f, val) => {
    const s = cellStr(val); if (!s) return false; if (!can(d[f.k])) return false;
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
  // 1) البيانات
  let nInfo = 0, skipped = 0; const simpleF = flds.filter(f => f.l && ((SIMPLE.includes(f.t) && f.t !== 'recref') || f.t === 'textarea'));
  if (!info) info = sheets.find(s => s.rows.filter(r => r && fieldForHeader(r[0], simpleF)).length >= 2);
  if (info) info.rows.forEach(r => { if (!r) return; const f = fieldForHeader(r[0], simpleF); if (f) { if (setField(f, r[1])) nInfo++; } else if (cellStr(r[0])) skipped++; });
  else {
    const hs = sheetWithHead(sheets, r => r.filter(h => fieldForHeader(h, simpleF)).length);
    if (hs && hs.rows.length >= 2) {
      const head = hs.rows[0]; const fmap = head.map(h => fieldForHeader(h, simpleF));
      const keyCols = fmap.map((f, i) => f && ['teacher', 'circle', 'student'].includes(f.t) && d[f.k] ? i : -1).filter(i => i >= 0);
      const row = hs.rows.slice(1).find(r => r && keyCols.length && keyCols.every(i => { const f = fmap[i]; const want = f.t === 'teacher' ? tName(d[f.k]) : f.t === 'circle' ? cName(d[f.k]) : sName(d[f.k]); return norm(r[i]) === norm(want); })) || (keyCols.length ? null : hs.rows.slice(1).find(r => r && r.some(x => cellStr(x))));
      if (row) head.forEach((h, i) => { const f = fmap[i]; if (f) { if (setField(f, row[i])) nInfo++; } else if (cellStr(h)) skipped++; });
      else if (keyCols.length) warn.push('لم يوجد في هذا المصدر صف يخص هذا المعلم/الحلقة/الطالب');
      if (hs.rows.length > 2 && row) warn.push(`المصدر فيه ${hs.rows.length - 1} صفًا، أُخذ منها الصف المطابق فقط`);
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
      let key = null; v.snap.some((dm, di) => dm.items.some((it, ii) => { const a = norm(it); if (a === txt || a.includes(txt) || txt.includes(a) || norm(splitSkill(it).t) === txt || norm(splitSkill(it).s) === txt) { key = `${di}-${ii}`; return true; } }));
      if (!key) { miss++; return; }
      const sc = parseScore(r[iS], v.scale); if (sc !== undefined && can(v.scores[key])) { v.scores[key] = sc; n++; }
      if (iE >= 0 && cellStr(r[iE]) && can(v.ev[key])) v.ev[key] = cellStr(r[iE]);
    });
    if (n) done.push(`${n} درجة في التقييم`); if (miss) warn.push(`${miss} معيارًا في المصدر لم يُطابق معايير النموذج`);
  }
  // 3) نتائج الطلاب (السبر) — دمج حسب الطالب: كل مصدر يكمل أعمدته
  const sf = flds.find(f => f.t === 'sample'); const ss = sf && (sheetWithHead(sheets, r => headIdx(r, 'اسم الطالب', 'الطالب', 'الاسم', 'اسم الدارس') >= 0 && headIdx(r, 'أخطاء الحفظ', 'أخطاء التجويد', 'الدرجة', 'درجة', 'النتيجه', 'المقدار', 'تردد') >= 0 ? 2 + (headIdx(r, 'أخطاء الحفظ') >= 0 ? 1 : 0) : 0));
  if (sf && ss) {
    const list = d[sf.k] = d[sf.k] || [];
    const h = ss.rows[0]; const ix = { name: headIdx(h, 'اسم الطالب', 'الطالب', 'الاسم', 'اسم الدارس'), level: headIdx(h, 'المستوى'), portion: headIdx(h, 'المقدار'), hifz: headIdx(h, 'أخطاء الحفظ'), tajweed: headIdx(h, 'أخطاء التجويد'), tarad: headIdx(h, 'تردد', 'التردد'), score: headIdx(h, 'الدرجة', 'درجة', 'النتيجه'), note: headIdx(h, 'ملاحظة', 'ملاحظات'), circle: headIdx(h, 'الحلقة', 'اسم الحلقة', 'الفصل') };
    let added = 0, upd = 0, unk = 0, other = 0;
    const mine = d.circle ? studentsOf(d.circle) : null; const fileHasMine = mine && ss.rows.slice(1).some(r => findByName(mine, r[ix.name]));
    ss.rows.slice(1).forEach(r => {
      const nm = cellStr(r[ix.name]); if (!nm) return;
      if (d.circle && ix.circle >= 0 && cellStr(r[ix.circle]) && norm(r[ix.circle]) !== norm(cName(d.circle))) { other++; return; }
      if (fileHasMine && ix.circle < 0 && !findByName(mine, nm)) { other++; return; }
      const st = findByName(mine || S.students, nm) || findByName(S.students, nm); if (!st) unk++;
      let row = list.find(x => (st && x.sid === st.id) || norm(x.name) === norm(st?.name || nm)); const isNew = !row;
      if (isNew) row = { sid: st?.id || '', name: st?.name || nm, level: st?.level || '', portion: '', hifz: '', tajweed: '', tarad: '', note: '', score: null };
      let ch = false; ['level', 'portion', 'hifz', 'tajweed', 'tarad', 'note'].forEach(k => { if (ix[k] >= 0 && cellStr(r[ix[k]]) && (mode === 'update' || !cellStr(row[k]))) { row[k] = cellStr(r[ix[k]]); ch = true; } });
      const direct = ix.score >= 0 ? num(r[ix.score]) : null;
      if (direct != null && row.hifz === '' && row.tajweed === '' && row.tarad === '') { if (mode === 'update' || row.score == null) { row.score = direct; ch = true; } } else if (ch) row.score = sampleScore(row);
      if (isNew && ch) { list.push(row); added++; } else if (ch) upd++;
    });
    if (added || upd) done.push(`نتائج الطلاب: ${added} مضاف${upd ? '، ' + upd + ' أُكملت بياناته' : ''}`); if (unk) warn.push(`${unk} طالبًا غير مسجلين في التطبيق (أُضيفوا بأسمائهم)`); if (other) warn.push(`تم تجاهل ${other} طالبًا من حلقات أخرى`);
  }
  // 4) النورانية — دمج حسب الطفل
  const nf = flds.find(f => f.t === 'noor'); const ns = nf && (byName('النورانية') || sheetWithHead(sheets, r => headIdx(r, 'اسم الطفل', 'اسم الطالب', 'الاسم') >= 0 ? NOOR_COLS.filter(c => headIdx(r, c.l) >= 0).length : 0));
  if (nf && ns) {
    const list = d[nf.k] = d[nf.k] || [];
    const h = ns.rows[0]; const iN = headIdx(h, 'اسم الطفل', 'اسم الطالب', 'الاسم'), iL = headIdx(h, 'الدرس'), iNote = headIdx(h, 'ملاحظة'); const cix = NOOR_COLS.map(c => headIdx(h, c.l));
    const mineN = d.circle ? studentsOf(d.circle) : null; const hasMineN = mineN && ns.rows.slice(1).some(r => findByName(mineN, r[iN])); let n = 0;
    ns.rows.slice(1).filter(r => cellStr(r[iN]) && (!hasMineN || findByName(mineN, r[iN]))).forEach(r => {
      const st = findByName(S.students, r[iN]); let o = list.find(x => (st && x.sid === st.id) || norm(x.name) === norm(st?.name || r[iN])); if (!o) { o = { sid: st?.id || '', name: st?.name || cellStr(r[iN]) }; list.push(o); }
      if (iL >= 0 && cellStr(r[iL]) && (mode === 'update' || !o.lesson)) o.lesson = cellStr(r[iL]); if (iNote >= 0 && cellStr(r[iNote]) && (mode === 'update' || !o.note)) o.note = cellStr(r[iNote]);
      NOOR_COLS.forEach((c, i) => { const v = num(r[cix[i]]); if (cix[i] >= 0 && v >= 1 && v <= 4 && (mode === 'update' || !o[c.k])) o[c.k] = String(v); }); n++;
    });
    if (n) done.push(`النورانية: ${n} طفلًا`);
  }
  // 5) الجداول والتوصيات وغيرها — إضافة دون تكرار
  flds.forEach(f => {
    if (f.t === 'table') { const s = byName((f.l || 'جدول').slice(0, 28)) || sheetWithHead(sheets, r => { const n = f.cols.filter(c => headIdx(r, c.l) >= 0).length; return n >= Math.min(2, f.cols.length) ? n : 0; }); if (!s) return; const h = s.rows[0]; const ci = f.cols.map(c => headIdx(h, c.l));
      const list = d[f.k] = d[f.k] || []; const seen = new Set(list.map(x => JSON.stringify(x))); let n = 0;
      s.rows.slice(1).filter(r => r.some(x => cellStr(x))).forEach(r => { const o = Object.fromEntries(f.cols.map((c, i) => { let v = cellStr(r[ci[i]]); if (c.t === 'date') v = parseDateAny(v); if (c.t === 'teacher') v = findByName(S.teachers, v)?.id || ''; if (c.t === 'circle') v = findByName(S.circles, v)?.id || ''; return [c.k, v]; })); const k = JSON.stringify(o); if (!seen.has(k)) { seen.add(k); list.push(o); n++; } });
      if (n) done.push(`${n} صفًا في «${f.l}»`); }
    if (f.t === 'recs') { const s = byName('التوصيات') || sheetWithHead(sheets, r => headIdx(r, 'التوصية', 'التوصيات') >= 0 ? 1 : 0); if (!s) return; const h = s.rows[0]; const ix = { obs: headIdx(h, 'الملاحظة'), text: headIdx(h, 'التوصية', 'الإجراء'), owner: headIdx(h, 'المسؤول'), due: headIdx(h, 'تاريخ الاستحقاق', 'الاستحقاق'), status: headIdx(h, 'الحالة') };
      const list = d[f.k] = d[f.k] || []; let n = 0;
      s.rows.slice(1).filter(r => cellStr(r[ix.text]) || cellStr(r[ix.obs])).forEach(r => { const text = cellStr(r[ix.text]); if (list.some(x => norm(x.text) === norm(text) && norm(x.obs || '') === norm(cellStr(r[ix.obs])))) return; list.push({ id: uid(), obs: cellStr(r[ix.obs]), text, owner: cellStr(r[ix.owner]), due: parseDateAny(r[ix.due]), status: REC_STATUS.find(x => norm(x) === norm(r[ix.status])) || 'جديدة' }); n++; });
      if (n) done.push(`${n} توصية`); }
    if (f.t === 'beforeafter') { const s = byName('قبل وبعد'); if (!s) return; const list = d[f.k] = d[f.k] || []; let n = 0; s.rows.slice(1).filter(r => cellStr(r[0])).forEach(r => { let o = list.find(x => norm(x.ind) === norm(r[0])); if (!o) { o = { ind: cellStr(r[0]) }; list.push(o); } ['unit', 'before', 'after'].forEach((k, i) => { if (cellStr(r[i + 1]) && (mode === 'update' || !cellStr(o[k]))) o[k] = cellStr(r[i + 1]); }); n++; }); if (n) done.push(`${n} مؤشرًا قبل وبعد`); }
    if (f.t === 'models') { const s = byName('نماذج الطلاب'); if (!s) return; const list = d[f.k] = d[f.k] || [{}, {}]; s.rows.slice(1, 3).forEach((r, i) => { list[i] = list[i] || {}; [['name', 1], ['hifz', 2], ['tajweed', 3]].forEach(([k, c]) => { if (cellStr(r[c]) && (mode === 'update' || !cellStr(list[i][k]))) list[i][k] = cellStr(r[c]); }); }); done.push('نماذج الطالبين'); }
    if (f.t === 'matrix') { const s = byName('التصنيف'); if (!s) return; const v = d[f.k] = d[f.k] || {}; f.rows.forEach((rn, ri) => { const r = s.rows.find(x => norm(x[0]) === norm(rn)); if (r) f.cols.forEach((_, ci) => { if (cellStr(r[ci + 1]) && (mode === 'update' || !cellStr(v[ri + '-' + ci]))) v[ri + '-' + ci] = cellStr(r[ci + 1]); }); }); done.push('جدول التصنيف'); }
  });
  if (kept) warn.push(`${kept} قيمة موجودة سابقًا بقيت كما هي (وضع: إكمال الناقص)`);
  return { done, warn };
}

/* ---- نافذة المصادر المتعددة ---- */
let IMS = { list: [], onRun: null, allowRecord: false };
function sourcesModal(o) {
  IMS = { list: [], onRun: o.onRun, allowRecord: o.allowRecord, title: o.title, extra: o.extra || '' };
  drawSources();
}
function drawSources() {
  modal(`<h3>⤵ ${esc(IMS.title)}</h3>
  <p class="muted small">أضف مصدرًا أو أكثر: جزء من ملف، وتكملة من ملف آخر، أو من لصق جدول، أو رابط، أو سجل سابق في التطبيق. يُطبَّق كل مصدر بالترتيب ويُدمج مع ما قبله دون أن يمسحه.</p>
  <div class="impopts">
    <button class="tcard" onclick="srcFiles()"><span>📁</span><b>ملف أو أكثر</b><small>Excel / CSV / JSON — يمكن اختيار عدة ملفات معًا</small></button>
    <button class="tcard" onclick="srcPaste()"><span>📋</span><b>لصق جدول</b><small>انسخ من Excel أو Google Sheets والصق</small></button>
    <button class="tcard" onclick="srcUrl()"><span>🔗</span><b>رابط</b><small>Google Sheets منشور CSV، أو رابط JSON، أو خادم منصة الحلقات</small></button>
    ${IMS.allowRecord ? `<button class="tcard" onclick="srcRecord()"><span>📄</span><b>من سجل في التطبيق</b><small>خذ بيانات أو نتائج من زيارة/سبر/تقييم سابق</small></button>` : ''}
  </div>
  <div id="srcIn"></div>
  <div class="srclist">${IMS.list.length ? IMS.list.map((x, i) => `<div class="srcrow"><span class="srcn">${i + 1}</span><span class="srct"><b>${esc(x.name)}</b><small class="muted"> — ${x.sheets.length} جدول، ${x.sheets.reduce((a, s) => a + Math.max(0, s.rows.length - 1), 0)} صف</small></span>${i ? `<button class="btn xs ghost" onclick="IMS.list.splice(${i - 1},0,IMS.list.splice(${i},1)[0]);drawSources()" title="تقديم">↑</button>` : ''}<button class="x" onclick="IMS.list.splice(${i},1);drawSources()">✕</button></div>`).join('') : '<p class="muted small" style="text-align:center">لم تُضف مصادر بعد</p>'}</div>
  ${IMS.extra}
  <div class="fld" style="margin-top:.6rem"><label>عند وجود قيمة سابقة في النموذج</label><div class="checks"><label class="ck"><input type="radio" name="imMode" value="fill" checked> إكمال الناقص فقط (لا يُغيَّر ما عُبّئ)</label><label class="ck"><input type="radio" name="imMode" value="update"> تحديث بما في المصادر (المصدر الأخير يغلب)</label></div></div>
  <div class="mbtns"><button class="btn" ${IMS.list.length ? '' : 'disabled'} onclick="runSources()">⤵ استيراد ودمج ${IMS.list.length ? '(' + IMS.list.length + ' مصدر)' : ''}</button><button class="btn ghost" onclick="closeModal()">إلغاء</button></div><div id="blkOut"></div>`, true);
}
const normSheets = sh => sh.flatMap(s => s.json ? jsonToSheets(s.json) : [s]).filter(s => s.rows && s.rows.length);
async function srcFiles() {
  const files = await pickFile('.xlsx,.xlsm,.csv,.txt,.tsv,.json', true); if (!files.length) return;
  for (const f of files) { try { IMS.list.push({ name: f.name, sheets: normSheets(await readTableFile(f)) }); } catch (e) { toast('تعذر قراءة ' + f.name + ': ' + e.message, 4000); } }
  drawSources();
}
function srcPaste() { $('#srcIn').innerHTML = `<div class="fld"><label>الصق الجدول هنا (مع صف العناوين)</label><textarea id="srcP" rows="6"></textarea></div><div class="acts"><input id="srcPN" placeholder="اسم لهذا المصدر (اختياري)" style="max-width:260px"><button class="btn sm" onclick="const t=$('#srcP').value;if(!t.trim())return;IMS.list.push({name:$('#srcPN').value||'جدول ملصوق',sheets:[{name:'لصق',rows:parseCSV(t)}]});drawSources()">إضافة</button></div>`; }
function srcUrl() { $('#srcIn').innerHTML = `<div class="fld"><label>الرابط</label><input id="srcU" dir="ltr" placeholder="https://docs.google.com/spreadsheets/d/e/.../pub?output=csv"></div><div class="acts"><button class="btn sm" onclick="srcUrlGo()">جلب وإضافة</button><span class="muted small">في Google Sheets: ملف ← مشاركة ← النشر على الويب ← CSV</span></div>`; }
async function srcUrlGo() {
  const u = $('#srcU').value.trim(); if (!u) return; toast('جارٍ الجلب…');
  try { const r = await fetch(u); const txt = await r.text(); let sheets; try { sheets = normSheets([{ name: 'json', json: JSON.parse(txt) }]); } catch (e) { sheets = [{ name: 'رابط', rows: parseCSV(txt.replace(/^﻿/, '')) }]; }
    IMS.list.push({ name: u.replace(/^https?:\/\//, '').slice(0, 50), sheets }); drawSources(); } catch (e) { toast('تعذر الجلب من الرابط — نزّل الملف وأضفه كملف', 4500); }
}
function srcRecord() {
  const list = REC().filter(r => !ED || r.id !== ED.rec.id).sort((a, b) => recDate(b).localeCompare(recDate(a))).slice(0, 300);
  $('#srcIn').innerHTML = `<div class="fld"><label>اختر السجل</label><select id="srcR">${list.map(r => `<option value="${r.id}">${esc(recDate(r))} — ${esc(recTitle(r))}</option>`).join('')}</select></div><button class="btn sm" onclick="const r=R($('#srcR').value);if(r){IMS.list.push({name:'سجل: '+recTitle(r),sheets:formSheets(JSON.parse(JSON.stringify(r)))});drawSources()}">إضافة</button>`;
}
async function runSources() { const mode = $('input[name=imMode]:checked')?.value || 'fill'; await IMS.onRun(IMS.list, mode); }

/* ---- تعبئة نموذج مفتوح من مصدر أو أكثر ---- */
function edImport() {
  if (!ED) return; if (!canEditRec(ED.rec)) return toast('🔒 لا تملك صلاحية تعديل هذا السجل');
  sourcesModal({ title: 'تعبئة «' + TPL[ED.rec.tpl].title + '» من مصادر', allowRecord: true, onRun: async (list, mode) => {
    const reps = list.map(src => ({ src: src.name, ...fillRecordFromSheets(ED.rec, src.sheets, mode) }));
    ED.dirty = true; renderEditor();
    audit('استيراد', 'سجل', recTitle(ED.rec), 'دمج من: ' + list.map(x => x.name).join('، '), ED.rec.id);
    modal(`<h3>⤵ نتيجة الدمج من ${list.length} مصدر</h3>${reps.map((r, i) => `<div class="card" style="box-shadow:none;padding:.6rem"><b>${i + 1}) ${esc(r.src)}</b><ul style="margin:.3rem 0">${r.done.map(x => `<li>✅ ${esc(x)}</li>`).join('') || '<li class="muted">لا شيء جديد من هذا المصدر</li>'}${r.warn.map(x => `<li>⚠️ ${esc(x)}</li>`).join('')}</ul></div>`).join('')}<p class="muted small">راجع النموذج ثم اضغط حفظ. يمكنك إضافة مصادر أخرى لاحقًا لإكمال ما بقي.</p><div class="mbtns"><button class="btn" onclick="closeModal()">تم</button><button class="btn ghost" onclick="edImport()">＋ إكمال من مصدر آخر</button></div>`, true);
  }});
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
  sourcesModal({ title: 'استيراد سجلات ونتائج من مصدر أو أكثر', allowRecord: false,
    extra: `<div class="card" style="box-shadow:none;margin-top:.6rem"><div class="fgrid"><div class="fld wide"><label>نوع النموذج الذي تُنشأ منه السجلات</label><select id="blkT" onchange="IMS.tpl=this.value">${[6, 1, 2, 3, 4, 5, 0].map(b => `<optgroup label="${esc(BND_NAMES[b])}">${tpls.filter(t => t.b === b).map(t => `<option value="${t.id}" ${IMS.tpl === t.id ? 'selected' : ''}>${esc(t.title)}</option>`).join('')}</optgroup>`).join('')}</select></div></div>
    <label class="ck" style="margin-top:.4rem"><input type="checkbox" id="blkEx" checked> إكمال السجلات الموجودة في التطبيق إن طابقت (نفس المعلم/الطالب ونفس التاريخ) بدل إنشاء سجل جديد</label>
    <div class="acts" style="margin-top:.5rem"><button class="btn sm ghost" onclick="bulkTemplate($('#blkT').value)">⬇️ قالب Excel لهذا النموذج</button></div>
    <p class="muted small">الصفوف التي تخص نفس المعلم (أو الطالب) ونفس التاريخ في مصادر مختلفة تُدمج في سجل واحد: مثلًا الدرجات من ملف، والملاحظات من ملف آخر.</p></div>`,
    onRun: (list, mode) => bulkRun($('#blkT').value, list, mode, $('#blkEx').checked) });
  IMS.tpl = IMS.tpl || 'T-3';
  setTimeout(() => { if ($('#blkT')) $('#blkT').value = IMS.tpl; }, 0);
}
function bulkTemplate(tplId) {
  const cols = bulkColumns(tplId); const t = TPL[tplId];
  const ex = cols.map(c => c.f?.t === 'date' ? todayISO() : c.f?.t === 'teacher' ? (S.teachers[0]?.name || 'اسم المعلم') : c.f?.t === 'circle' ? (S.circles[0]?.name || 'اسم الحلقة') : c.f?.t === 'student' ? (S.students[0]?.name || 'اسم الطالب') : c.f?.o ? c.f.o[0] : c.crit ? SCALES[c.rf ? ensureRatingSnap(c.rf, { tpl: tplId, data: {} }).scale : 'r4'].levels[0].v : '');
  exportExcel([{ name: 'السجلات', rows: [cols.map(c => c.l)] }, { name: 'مثال', rows: [cols.map(c => c.l), ex] }, { name: 'تعليمات', rows: [['التعليمات'], ['اكتب بياناتك في ورقة «السجلات» — كل صف = سجل واحد. ورقة «مثال» للاسترشاد فقط ولا تُستورد.'], ['الدرجات: أرقام السلم أو كلمات مثل متميز / جيد جدًا / مقبول / ضعيف / يوجد / لا يوجد / لا ينطبق.'], ['التواريخ: 2026-12-03 أو 03/12/2026 أو هجري 1448/06/12.'], ['أسماء المعلمين والحلقات والطلاب تكتب كما هي مسجلة في التطبيق.'], ['النموذج: ' + t.title]] }], 'قالب استيراد - ' + t.title);
}
function bulkRun(tplId, list, mode, completeExisting) {
  const cols = bulkColumns(tplId); const t = TPL[tplId]; const flds = t.secs.flatMap(s => s.f).filter(f => f.l);
  const colFor = h => { const n = norm(h); if (!n) return null; const f = fieldForHeader(h, flds); const byF = f && cols.find(c => c.f === f); return byF || cols.find(c => norm(c.l) === n) || cols.find(c => (c.alt || []).some(a => norm(a) === n)) || cols.find(c => (c.crit || c.recs) && n.length > 6 && (norm(c.l).includes(n) || n.includes(norm(c.l)))) || null; };
  const keyOf = rec => { const d = rec.data; const p = d.teacher || d.student || d.circle || d.entity || d.supName || ''; return p ? norm(p) + '|' + (d.date || '') : ''; };
  const pool = new Map(); let made = 0, merged = 0, completed = 0; const notes = [];
  if (completeExisting) S.records.filter(r => r.tpl === tplId && canEditRec(r)).forEach(r => { const k = keyOf(r); if (k) pool.set(k, { rec: r, existing: true }); });
  for (const src of list) {
    const sh = sheetWithHead(src.sheets.filter(s => !/^(مثال|تعليمات|سلم)/.test(s.name)), r => r.filter(h => colFor(h)).length);
    if (!sh) { notes.push(`«${src.name}»: لم تُطابق أعمدته حقول النموذج`); continue; }
    const head = sh.rows[0]; const map = head.map(h => colFor(h)); const ignored = head.filter((h, i) => cellStr(h) && !map[i]).length; let rowsUsed = 0;
    for (const r of sh.rows.slice(1)) {
      if (!map.some((c, i) => c && cellStr(r[i]))) continue;
      const tmp = { id: uid(), tpl: tplId, status: 'مسودة', data: {}, createdAt: new Date().toISOString(), isNew: true };
      const infoRows = [['البيان', 'القيمة']]; const rateRows = [['المعيار', 'الدرجة']]; let recsTxt = '';
      map.forEach((c, i) => { if (!c) return; if (c.f) infoRows.push([c.f.l, r[i]]); else if (c.crit) { const [di, ii] = c.crit.split('-').map(Number); rateRows.push([ensureRatingSnap(c.rf, tmp).snap[di].items[ii], r[i]]); } else if (c.recs) recsTxt = cellStr(r[i]); });
      fillRecordFromSheets(tmp, [{ name: 'البيانات', rows: infoRows }], 'update');
      const k = keyOf(tmp); let slot = k && pool.get(k);
      if (!slot) { const rec = tmp; t.secs.forEach(s => s.f.forEach(f => { if (f.def && rec.data[f.k] == null) rec.data[f.k] = f.def === 'org' ? S.settings.orgLeft : f.def === 'term' ? S.settings.term : f.def === 'me' ? curName() : f.def; })); slot = { rec, existing: false }; pool.set(k || uid(), slot); made++; }
      else if (slot.existing && !slot.touched) completed++; else merged++;
      slot.touched = true;
      const rec = slot.rec; const sheets = [{ name: 'البيانات', rows: infoRows }, { name: 'التقييم', rows: rateRows }];
      fillRecordFromSheets(rec, sheets, mode);
      const rf = t.secs.flatMap(s => s.f).find(f => f.t === 'recs'); if (rf && recsTxt) { rec.data[rf.k] = rec.data[rf.k] || []; recsTxt.split(/\n|؛/).map(x => x.trim()).filter(Boolean).forEach(x => { if (!rec.data[rf.k].some(y => norm(y.text) === norm(x))) rec.data[rf.k].push({ id: uid(), text: x, owner: tName(rec.data.teacher), status: 'جديدة', due: '' }); }); }
      rowsUsed++;
    }
    notes.push(`«${src.name}»: ${rowsUsed} صفًا${ignored ? `، وتم تجاهل ${ignored} عمودًا غير مطلوب` : ''}`);
  }
  let saved = 0;
  pool.forEach(slot => { if (!slot.touched) return; const rec = slot.rec; if (!rec.data.date) rec.data.date = todayISO(); rec.updatedAt = new Date().toISOString(); if (slot.existing) return saved++;
    delete rec.isNew; rec.createdBy = CUR?.id || ''; rec.createdByName = curName(); rec.importedFrom = list.map(x => x.name).join('، '); S.records.push(rec); saved++; });
  audit('استيراد', 'سجل', t.title, `${made} جديد، ${completed} أُكمل، من ${list.length} مصدر`); persist(); render();
  $('#blkOut').innerHTML = `<div class="hintbar">✅ <b>${made}</b> سجل جديد${completed ? ` — <b>${completed}</b> سجل موجود أُكمل` : ''}${merged ? ` — <b>${merged}</b> صفًا دُمج في سجلات من مصادر أخرى` : ''}<br>${notes.map(esc).join('<br>')}<br><a href="#" onclick="closeModal();go('records',{tpl:'${tplId}',b:''});return false">عرض السجلات ←</a></div>`;
  toast(`تم: ${made} جديد${completed ? '، ' + completed + ' أُكمل' : ''}`);
}
