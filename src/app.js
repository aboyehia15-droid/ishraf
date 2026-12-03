/* ===================== واجهة التطبيق ===================== */
let VIEW = 'home'; let ED = null; let FIL = { b: '', tpl: '', t: '', c: '', q: '', from: '', to: '' };
function toast(m, ms = 2400) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), ms); }
function modal(html, wide) { $('#modalBox').innerHTML = html; $('#modalBox').className = 'mbox' + (wide ? ' wide' : ''); $('#modal').classList.add('show'); setTimeout(() => $('#modalBox input:not([type=checkbox]):not([type=radio]), #modalBox textarea')?.focus(), 60); }
function closeModal() { $('#modal').classList.remove('show'); }
function confirmBox(msg, ok = 'نعم', input) {
  return new Promise(res => {
    const d = $('#dlg'); d.innerHTML = `<div class="mbox"><p style="white-space:pre-line;font-size:1rem">${esc(msg)}</p>${input != null ? `<input id="dlgIn" value="${esc(input)}">` : ''}<div class="mbtns"><button class="btn" id="dlgOk">${ok}</button><button class="btn ghost" id="dlgNo">إلغاء</button></div></div>`;
    d.classList.add('show'); setTimeout(() => ($('#dlgIn') || $('#dlgOk')).focus(), 50);
    const done = v => { d.classList.remove('show'); res(v); };
    $('#dlgOk').onclick = () => done(input != null ? $('#dlgIn').value : true); $('#dlgNo').onclick = () => done(input != null ? null : false);
  });
}
const askText = (msg, def = '') => confirmBox(msg, 'موافق', def);

const NAV = [
  ['home', '🏠', 'الرئيسية'], ['records', '🗂️', 'السجلات والشواهد'], ['teachers', '👥', 'المعلمون'], ['circles', '🕌', 'الحلقات'],
  ['students', '🧒', 'الطلاب'], ['recs', '📌', 'متابعة التوصيات'], ['reports', '📊', 'التقارير'], ['recipients', '📇', 'الجهات والمستلمون'], ['audit', '📜', 'سجل العمليات'], ['settings', '⚙️', 'الإعدادات']
];
function renderNav() {
  $('#nav').innerHTML = NAV.filter(n => n[0] !== 'audit' || can('audit')).map(([k, i, l]) => `<a href="#" class="${VIEW === k ? 'on' : ''}" onclick="go('${k}');return false"><span>${i}</span>${l}</a>`).join('');
  $('#bnav').innerHTML = NAV.filter(n => ['home', 'records', 'teachers', 'recs', 'reports'].includes(n[0])).map(([k, i, l]) => `<a href="#" class="${VIEW === k ? 'on' : ''}" onclick="go('${k}');return false"><span>${i}</span>${l.split(' ')[0]}</a>`).join('') + `<a href="#" onclick="toggleMenu();return false"><span>☰</span>المزيد</a>`;
}
function toggleMenu() { document.body.classList.toggle('menu'); }
function go(v, opt) { if ($('#preview').classList.contains('show')) closePreview(); VIEW = v; document.body.classList.remove('menu'); if (opt) Object.assign(FIL, opt); renderNav(); render(); window.scrollTo(0, 0); }
function render() { const f = PAGES[VIEW] || PAGES.home; $('#main').innerHTML = f(); applyBrand(); }
function applyBrand() {
  document.documentElement.style.setProperty('--acc', S.settings.accent || '#0e6b5c');
  document.documentElement.style.fontSize = (16 * (S.settings.fontScale || 1)) + 'px';
  $('#brandR').src = logoR(); $('#brandL').src = logoL(); $('#appTitle').textContent = S.settings.appName;
  $('#appSub').textContent = `${S.settings.orgLeft} — ${S.settings.year}`;
}

/* ===================== التوصيات المجمعة ===================== */
function allRecs() {
  const out = [];
  REC().forEach(rec => { const t = TPL[rec.tpl]; t && t.secs.forEach(s => s.f.forEach(f => { if (f.t === 'recs') (rec.data[f.k] || []).forEach((r, i) => { if (!r.id) r.id = uid(); out.push({ rec, f, r, i }); }); })); });
  return out;
}
const isOverdue = r => r.due && r.status !== 'عولجت' && r.due < todayISO();
function lastStudentScore(sid) {
  let best = null, bd = '';
  REC().forEach(r => { ['sample', 'noor'].forEach(k => (r.data[k] || []).forEach(x => { if (x.sid === sid) { const sc = k === 'sample' ? x.score : noorScore(x); if (sc != null && recDate(r) >= bd) { bd = recDate(r); best = sc; } } })); if (r.tpl === 'S-3' && r.data.student === sid) { const sc = recScore(r); if (sc?.pct != null && recDate(r) >= bd) { bd = recDate(r); best = sc.pct; } } });
  return best;
}
function evCount(ev) {
  if (ev.tpl.includes('@recs')) { const a = allRecs(); return { n: a.filter(x => x.r.status === 'عولجت').length, of: a.length, ok: a.length > 0 && a.some(x => x.r.status === 'عولجت') }; }
  const n = REC().filter(r => ev.tpl.includes(r.tpl)).length; return { n, ok: n > 0 };
}

/* ===================== الصفحات ===================== */
const PAGES = {};
PAGES.home = () => {
  const visits = REC().filter(r => r.tpl === '3-1'); const recs = allRecs(); const open = recs.filter(x => x.r.status !== 'عولجت');
  const evs = BNOD.flatMap(b => b.ev); const covered = evs.filter(e => evCount(e).ok).length; const cov = Math.round(covered / evs.length * 100);
  const lastByT = visibleTeachers().map(t => { const rs = REC().filter(r => r.data.teacher === t.id && recScore(r)?.pct != null).sort((a, b) => recDate(b).localeCompare(recDate(a))); return { t, s: rs[0] ? recScore(rs[0]).pct : null, n: REC().filter(r => r.tpl === '3-1' && r.data.teacher === t.id).length }; });
  return `
  <div class="hero"><div><h2>مرحبًا ${esc(curName() || 'بالمشرف')} 👋</h2><p>سجل المتابعة الإشرافية للحلقات والمعلمين والطلاب — كل بند وشاهد في مكانه، جاهز للتعبئة والطباعة والإرسال.</p></div>
  <div class="hero-act"><button class="btn big" onclick="newRecord('3-1')">👁️ زيارة إشرافية جديدة</button><button class="btn big ghost2" onclick="newRecord('2-1')">⭐ تقييم معلم</button><button class="btn big ghost2" onclick="chooseTemplate()">＋ سجل آخر</button></div></div>
  <div class="kpis">
    ${kpi('👥', S.teachers.length, 'معلم', "go('teachers')")}${kpi('🕌', S.circles.length, 'حلقة', "go('circles')")}${kpi('🧒', S.students.length, 'طالب', "go('students')")}
    ${kpi('👁️', visits.length, 'زيارة إشرافية', "go('records',{tpl:'3-1',b:''})")}${kpi('🗂️', REC().length, 'سجل وشاهد', "go('records',{tpl:'',b:''})")}${kpi('📌', open.length, 'توصية مفتوحة', "go('recs')", open.filter(x => isOverdue(x.r)).length ? `<em>${open.filter(x => isOverdue(x.r)).length} متأخرة</em>` : '')}
  </div>
  ${connectCard()}
  <div class="card tacard"><div class="card-h"><h3>📑 استمارات تقييم جمعية تعلم</h3><span class="muted small">${REC().filter(r => TPL[r.tpl]?.b === 6).length} استمارة</span></div><div class="acts"><button class="btn" onclick="newRecord('T-3')">📗 قياس أداء معلم (القرآن)</button><button class="btn ghost" onclick="newRecord('T-1')">🏛️ تقييم جهة تعليمية</button><button class="btn ghost" onclick="newRecord('T-2')">🧭 تقييم أداء المشرف التربوي</button><button class="btn ghost" onclick="go('records',{b:'6',tpl:''})">عرض المعبّأة</button></div></div>
  ${tipCard()}
  ${agendaCard()}
  <div class="card"><div class="card-h"><h3>📋 سجل المتابعة الإشرافية — اكتمال البنود والشواهد</h3><div class="prog"><div style="width:${cov}%"></div><span>${cov}% (${covered} من ${evs.length} شاهدًا)</span></div><button class="btn sm" onclick="reportPortfolio()">🖨️ طباعة السجل كاملًا</button></div>
  <div class="bnod">${BNOD.map(b => `<div class="bnd" style="--bc:${b.color}"><div class="bnd-h"><span class="bn">${b.n}</span>${esc(b.title)}</div>${b.example ? `<div class="ex">${esc(b.example)}</div>` : ''}
    ${b.ev.map(e => { const c = evCount(e); const tpl = e.tpl[0]; return `<div class="evr ${c.ok ? 'ok' : ''}"><span class="evi">${c.ok ? '✔' : '○'}</span><span class="evt">${esc(e.t)}</span><span class="evc">${tpl === '@recs' ? `${c.n}/${c.of} عولجت` : c.n}</span>
      ${tpl === '@recs' ? `<button class="btn xs" onclick="go('recs')">فتح</button>` : `<button class="btn xs" onclick="newRecord('${tpl}')">＋ تعبئة</button>${c.n ? `<button class="btn xs ghost" onclick="go('records',{tpl:'${tpl}',b:''})">عرض</button>` : ''}`}</div>`; }).join('')}
  </div>`).join('')}</div></div>
  <div class="grid2">
    <div class="card"><h3>📈 آخر نتيجة لكل معلم</h3>${lastByT.length ? `<div class="hbars">${lastByT.sort((a, b) => (b.s ?? -1) - (a.s ?? -1)).map(x => `<div class="hb" onclick="reportTeacher('${x.t.id}')"><span class="hbl">${esc(x.t.name)}</span><div class="hbt"><div style="width:${x.s ?? 0}%;background:${x.s != null ? gradeOf(x.s).c : '#ccc'}"></div></div><span class="hbv">${x.s != null ? round1(x.s) + '%' : '—'}</span><span class="muted small">${x.n} زيارة</span></div>`).join('')}</div>` : emptyHint('أضف المعلمين أولًا', "go('teachers')")}</div>
    <div class="card"><h3>🕒 آخر السجلات</h3>${REC().length ? REC().slice().sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '')).slice(0, 7).map(recRow).join('') : emptyHint('ابدأ بأول سجل', 'chooseTemplate()')}</div>
  </div>
  ${open.filter(x => isOverdue(x.r)).length ? `<div class="card warn"><h3>⏰ توصيات تجاوزت موعدها</h3>${open.filter(x => isOverdue(x.r)).slice(0, 6).map(x => `<div class="lrow"><b>${esc(x.r.text || x.r.obs)}</b><span class="muted">${esc(tName(x.rec.data.teacher) || cName(x.rec.data.circle))} — حتى ${fmtDate(x.r.due, false)}</span></div>`).join('')}<button class="btn sm" onclick="go('recs')">متابعة التوصيات</button></div>` : ''}`;
};
const kpi = (i, n, l, on, extra = '') => `<div class="kpi" onclick="${on}"><span class="ki">${i}</span><b>${n}</b><span>${l}</span>${extra}</div>`;
const emptyHint = (t, on) => `<div class="empty"><p>${t}</p><button class="btn sm" onclick="${on}">ابدأ</button></div>`;
function recRow(r) {
  const t = TPL[r.tpl]; const sc = recScore(r);
  return `<div class="lrow rec" onclick="openRecord('${r.id}')"><span class="ri">${t.icon}</span><div class="rt"><b>${esc(recTitle(r))}</b><span class="muted small">${esc(fmtDate(recDate(r), false))} · ${t.b === 6 ? 'جمعية تعلم' : t.b ? 'البند ' + t.b : 'الطلاب'} · ${esc(r.status || 'مسودة')}${r.sent?.length ? ' · أُرسل ' + r.sent.length : ''}${usersOn() && r.createdByName ? ' · ' + esc(r.createdByName) : ''}</span></div>${sc?.pct != null ? `<span class="pill" style="background:${sc.grade.c}">${round1(sc.pct)}%</span>` : ''}</div>`;
}

PAGES.records = () => {
  const list = REC().filter(r => { const t = TPL[r.tpl]; if (!t) return false;
    if (FIL.b !== '' && String(t.b) !== String(FIL.b)) return false; if (FIL.tpl && r.tpl !== FIL.tpl) return false;
    if (FIL.t && r.data.teacher !== FIL.t) return false; if (FIL.c && r.data.circle !== FIL.c) return false;
    if (FIL.from && recDate(r) < FIL.from) return false; if (FIL.to && recDate(r) > FIL.to) return false;
    if (FIL.q && !norm(recTitle(r) + ' ' + JSON.stringify(r.data).slice(0, 3000)).includes(norm(FIL.q))) return false; return true; })
    .sort((a, b) => recDate(b).localeCompare(recDate(a)));
  return `<div class="ph"><h2>🗂️ السجلات والشواهد</h2><div class="acts"><button class="btn" onclick="chooseTemplate()">＋ سجل جديد</button><button class="btn ghost p-import" onclick="bulkDialog()">⤵ استيراد سجلات ونتائج</button><button class="btn ghost" onclick="chooseTemplate(true)">🖨️ نموذج فارغ للطباعة</button><button class="btn ghost" onclick="exportExcel([sheetRecords(curList())],'السجلات')">📗 Excel</button></div></div>
  <div class="filters card">
    <select onchange="FIL.b=this.value;FIL.tpl='';render()"><option value="">كل البنود</option>${[6, 1, 2, 3, 4, 5, 0].map(b => `<option value="${b}" ${String(FIL.b) === String(b) ? 'selected' : ''}>${b && b < 6 ? 'البند ' + b + ': ' : ''}${BND_NAMES[b]}</option>`).join('')}</select>
    <select onchange="FIL.tpl=this.value;render()"><option value="">كل النماذج</option>${TEMPLATES.filter(t => FIL.b === '' || String(t.b) === String(FIL.b)).map(t => `<option value="${t.id}" ${FIL.tpl === t.id ? 'selected' : ''}>${t.id} ${esc(t.title)}</option>`).join('')}</select>
    <select onchange="FIL.t=this.value;render()">${teacherOpts(FIL.t).replace('— اختر المعلم —', 'كل المعلمين')}</select>
    <select onchange="FIL.c=this.value;render()">${circleOpts(FIL.c).replace('— اختر الحلقة —', 'كل الحلقات')}</select>
    <input type="date" value="${FIL.from}" onchange="FIL.from=this.value;render()" title="من"><input type="date" value="${FIL.to}" onchange="FIL.to=this.value;render()" title="إلى">
    <div class="inmic"><input placeholder="بحث…" value="${esc(FIL.q)}" onchange="FIL.q=this.value;render()">${MIC}</div>
    <button class="btn sm ghost" onclick="FIL={b:'',tpl:'',t:'',c:'',q:'',from:'',to:''};render()">مسح</button>
  </div>
  <div class="card">${list.length ? `<p class="muted small">${list.length} سجل</p>` + list.map(r => `<div class="rrow">${recRow(r)}<div class="racts">
    <button class="btn xs ghost" onclick="previewRecord('${r.id}')">👁 معاينة</button><button class="btn xs ghost" onclick="exportWord(recDocOpts('${r.id}'))">Word</button><button class="btn xs ghost" onclick="exportPDF(recDocOpts('${r.id}'))">PDF</button>
    <button class="btn xs ghost" onclick="exportExcel(recordToSheets(R('${r.id}')),recTitle(R('${r.id}')))">Excel</button><button class="btn xs wa p-send" onclick="sendRecord('${r.id}')">إرسال</button>
    <button class="btn xs ghost" onclick="dupRecord('${r.id}')">نسخ</button><button class="btn xs danger p-rec_delete" onclick="delRecord('${r.id}')">حذف</button></div></div>`).join('') : emptyHint('لا توجد سجلات مطابقة', 'chooseTemplate()')}</div>`;
};
function curList() { return REC().filter(r => (!FIL.tpl || r.tpl === FIL.tpl) && (FIL.b === '' || String(TPL[r.tpl].b) === String(FIL.b)) && (!FIL.t || r.data.teacher === FIL.t)); }

function chooseTemplate(blank) {
  modal(`<h3>${blank ? '🖨️ اختر النموذج لطباعته فارغًا للتعبئة الورقية' : '＋ اختر نوع السجل / الشاهد'}</h3>
  ${[6, 1, 2, 3, 4, 5, 0].map(b => `<div class="tgrp"><div class="tgh" style="--bc:${b === 6 ? '#b8892c' : BNOD[b - 1]?.color || '#555'}">${b && b < 6 ? 'البند ' + b + ': ' : ''}${BND_NAMES[b]}</div><div class="tgrid">${TEMPLATES.filter(t => t.b === b).map(t => `<button class="tcard" onclick="closeModal();${blank ? `printBlank('${t.id}')` : `newRecord('${t.id}')`}"><span>${t.icon}</span><b>${esc(t.title)}</b><small>${t.id}</small></button>`).join('')}</div></div>`).join('')}
  <div class="mbtns"><button class="btn ghost" onclick="closeModal()">إغلاق</button></div>`, true);
}

/* ===================== محرر السجل ===================== */
function newRecord(tplId, preset = {}) {
  if (!need('rec_add')) return;
  const t = TPL[tplId]; if (!t) return;
  const rec = { id: uid(), tpl: tplId, status: 'مسودة', data: Object.assign({}, preset), createdAt: new Date().toISOString(), isNew: true };
  t.secs.forEach(s => s.f.forEach(f => { if (f.t === 'date' && (f.k === 'date') && !rec.data.date) rec.data.date = todayISO(); if (f.def && rec.data[f.k] == null) rec.data[f.k] = f.def === 'org' ? S.settings.orgLeft : f.def === 'term' ? S.settings.term : f.def === 'me' ? curName() : f.def; }));
  if (tplId === '2-3') { rec.data.tpl = 'تقييم أداء المعلم (2-1)'; }
  if (tplId === '1-2') { rec.data.term = `${S.settings.term} ${S.settings.year}`; }
  openEditor(rec);
}
function openRecord(id) { const r = R(id); if (r) openEditor(JSON.parse(JSON.stringify(r))); }
function openEditor(rec) {
  ED = { rec, dirty: false }; const t = TPL[rec.tpl];
  if (rec.isNew) ['student', 'circle', 'teacher'].forEach(k => { if (rec.data[k]) applyAutos(rec, k); });
  $('#edTitle').innerHTML = `${t.icon} ${esc(t.title)} <small>${t.b && t.b < 6 ? 'البند ' + t.b + ' — ' + BND_NAMES[t.b] : BND_NAMES[t.b]}</small>`;
  $('#edStatus').value = rec.status || 'مسودة';
  $('#edRO').style.display = canEditRec(rec) ? 'none' : '';
  $('#edWho').textContent = rec.createdByName ? `أنشأه: ${rec.createdByName}${rec.updatedByName && rec.updatedByName !== rec.createdByName ? ' — آخر تعديل: ' + rec.updatedByName : ''}` : '';
  renderEditor(); $('#editor').classList.add('show'); if (rec.isNew) contextTip(rec.tpl); document.body.classList.add('noscroll'); $('#edBody').scrollTop = 0;
}
function renderEditor() {
  const rec = ED.rec; const t = TPL[rec.tpl];
  applyAutos(rec, null);
  $('#edForm').innerHTML = (t.tools?.includes('exampleInit') ? `<div class="hintbar">💡 ${esc(BNOD[3].example)} <button type="button" class="btn xs" onclick="fillExample()">تعبئة المثال للاسترشاد</button></div>` : '') +
    t.secs.map((s, si) => `<section class="fsec"><h4>${esc(s.title)}${(s.tools || []).map(x => toolBtn(x)).join('')}</h4><div class="fgrid">${s.f.map(f => fieldEdit(f, rec)).join('')}</div></section>`).join('') +
    signsEditor() + `<section class="fsec"><h4>سجل الإرسال</h4><div class="muted small">${(rec.sent || []).map(x => `${new Date(x.at).toLocaleString('ar-SA')} — ${x.via === 'wa' ? 'واتساب' : x.via === 'mail' ? 'بريد' : 'مشاركة'} (${x.fmt}) إلى: ${esc(x.to || '—')}`).join('<br>') || 'لم يُرسل بعد'}</div></section>`;
}
const TOOLS = { genSchedule: '⚙️ توليد جدول مقترح', pullVisits: '⤵ سحب الزيارات المسجلة', pullEvidence: '⤵ سحب المعايير والشواهد من التقييم', genFromRating: '✨ توليد نقاط القوة والتحسين والتوصيات من التقييم' };
const toolBtn = x => TOOLS[x] ? `<button type="button" class="btn xs ghost" onclick="runTool('${x}')">${TOOLS[x]}</button>` : '';
function refreshField(k) {
  if (!ED) return;
  const t = TPL[ED.rec.tpl]; const f = t.secs.flatMap(s => s.f).find(x => x.k === k); const w = $(`#edForm [data-wrap="${k}"]`);
  if (!f || !w) return renderEditor();
  const html = fieldEdit(f, ED.rec); const tmp = document.createElement('div'); tmp.innerHTML = html;
  const nw = tmp.querySelector(`[data-wrap="${k}"]`); w.innerHTML = nw ? nw.innerHTML : html;
}
function applyAutos(rec, changed) {
  const d = rec.data; const t = TPL[rec.tpl]; const flds = t.secs.flatMap(s => s.f); let re = []; let circleChanged = changed === 'circle';
  if (changed === 'circle' && d.circle) { const c = C(d.circle); if (c?.teacherId && flds.some(f => f.k === 'teacher') && !d.teacher) { d.teacher = c.teacherId; re.push('teacher'); } }
  if (changed === 'teacher' && d.teacher && flds.some(f => f.k === 'circle') && !d.circle) { const cs = circlesOfTeacher(d.teacher); if (cs.length === 1) { d.circle = cs[0].id; re.push('circle'); circleChanged = true; } }
  if (changed === 'student' && d.student) { const s = ST(d.student); if (s) { if (flds.some(f => f.k === 'circle')) { d.circle = s.circleId; re.push('circle'); circleChanged = true; } if ('level' in d || flds.some(f => f.k === 'level')) { d.level = s.level || d.level; re.push('level'); } if (flds.some(f => f.k === 'memo')) { d.memo = s.memo || d.memo; re.push('memo'); } } }
  flds.forEach(f => {
    if (f.auto === 'circleType' && (circleChanged || changed == null) && d.circle && C(d.circle)?.ctype && (circleChanged || !d[f.k])) { if (d[f.k] !== C(d.circle).ctype) { d[f.k] = C(d.circle).ctype; re.push(f.k); } }
    if (f.auto === 'visitNo' && (changed === 'teacher' || changed == null) && d.teacher && !d[f.k]) { d[f.k] = REC().filter(r => r.tpl === '3-1' && r.data.teacher === d.teacher && r.id !== rec.id).length + 1; re.push(f.k); }
    if (f.auto === 'dayName' && (changed === 'date' || changed == null) && d.date && (changed === 'date' || !d[f.k])) { d[f.k] = dayName(d.date); re.push(f.k); }
    if (f.auto === 'visitNoTpl' && (changed === 'teacher' || changed == null) && !d[f.k]) { d[f.k] = REC().filter(r => r.tpl === rec.tpl && r.id !== rec.id && (!d.teacher || r.data.teacher === d.teacher)).length + 1; re.push(f.k); }
    if (f.auto === 'circleCount' && circleChanged && d.circle) { d[f.k] = studentsOf(d.circle).length || d[f.k]; re.push(f.k); }
    if (f.calc === 'reg-pres') { const a = num(d.reg), b = num(d.pres); if (a != null && b != null) { if (b > a && (changed === 'pres' || changed === 'reg')) toast('تنبيه: عدد الحاضرين أكبر من المسجلين — صحّح عدد المسجلين', 3500); d[f.k] = Math.max(0, a - b); re.push(f.k); } }
    if (f.calc === 'pres/reg') { const a = num(d.reg), b = num(d.pres); if (a && b != null) { d[f.k] = Math.min(100, round1(b / a * 100)); re.push(f.k); } }
  });
  if (re.includes('ctype')) { const rf = flds.find(f => f.t === 'rating' && f.setBy === 'ctype'); if (rf) { const v = d[rf.k]; if (!v || !Object.keys(v.scores || {}).length) { delete d[rf.k]; re.push(rf.k); } else if (v.setId !== ratingSetFor(rf, rec)) toast('تنبيه: نوع الحلقة تغيّر بعد بدء التقييم — احتُفظ بالمعايير الحالية'); } }
  return re;
}
function syncField(el) {
  const d = ED.rec.data; ED.dirty = true;
  if (el.dataset.f) {
    const k = el.dataset.f; d[k] = el.type === 'number' ? (el.value === '' ? '' : num(el.value)) : el.value;
    if (el.type === 'date') { const h = el.parentElement.querySelector('.hij'); if (h) h.textContent = el.value ? fmtDate(el.value) : ''; }
    const re = applyAutos(ED.rec, k);
    re.forEach(x => { const inp = $(`#edForm [data-f="${x}"]`); if (inp) inp.value = d[x] ?? ''; });
    if (re.some(x => $(`#edForm [data-wrap="${x}"]`)) || ['circle', 'teacher', 'ref', 'ctype', 'student'].includes(k)) {
      const t = TPL[ED.rec.tpl]; t.secs.flatMap(s => s.f).forEach(f => { if (['rating', 'sample', 'noor', 'followprev', 'scorecmp', 'consistency'].includes(f.t)) refreshField(f.k); if (f.t === 'recref' && k !== f.k) { const s = $(`#edForm [data-f="${f.k}"]`); if (s) { const tmp = document.createElement('div'); tmp.innerHTML = fieldEdit(f, ED.rec); s.innerHTML = tmp.querySelector('select').innerHTML; } } if (f.t === 'student' && k === 'circle') { const s = $(`#edForm [data-f="${f.k}"]`); if (s) s.innerHTML = studentOpts(d[f.k], d.circle); } });
      if (k === 'ref') pullFromRef();
    }
    if (['from', 'to', 'tpl'].includes(k) && ED.rec.tpl === '2-3') refreshField('matrix');
    return;
  }
  const r = +el.dataset.r, c = el.dataset.c;
  if (el.dataset.tbl) { d[el.dataset.tbl][r][c] = el.value; return; }
  if (el.dataset.rec) { const row = d[el.dataset.rec][r]; row[c] = el.value; if (c === 'status' && el.value === 'عولجت' && !row.doneDate) { row.doneDate = todayISO(); refreshField(el.dataset.rec); } if (c === 'status') el.closest('.reccard').className = 'reccard st-' + REC_STATUS.indexOf(el.value); return; }
  if (el.dataset.smp) { const row = d[el.dataset.smp][r]; row[c] = el.value; row.score = sampleScore(row); const tr = el.closest('tr'); const g = gradeOf(row.score); tr.querySelector('.score').textContent = row.score ?? ''; tr.children[8].innerHTML = g ? `<span class="pill" style="background:${g.c}">${g.l}</span>` : ''; return; }
  if (el.dataset.noor) { d[el.dataset.noor][r][c] = el.value; if (el.tagName === 'SELECT') refreshField(el.dataset.noor); return; }
  if (el.dataset.ba) { d[el.dataset.ba][r][c] = el.value; if (['before', 'after'].includes(c)) { clearTimeout(el._t); el._t = setTimeout(() => { refreshField(el.dataset.ba); }, 600); } return; }
  if (el.dataset.fp) { d[el.dataset.fp].items[r][c] = el.value; return; }
  if (el.dataset.cmp) { d[el.dataset.cmp][c] = el.value; refreshField(el.dataset.cmp); return; }
  if (el.dataset.rtev) { d[el.dataset.rtev].ev[el.dataset.key] = el.value; el.classList.remove('need'); return; }
  if (el.dataset.fcap) { d[el.dataset.fcap][r].cap = el.value; return; }
  if (el.dataset.chk) { const k = el.dataset.chk; d[k] = $$(`#edForm [data-chk="${k}"]:checked`).map(x => x.value); return; }
  if (el.dataset.chkall) { const k = el.dataset.chkall; $$(`#edForm [data-chk="${k}"]`).forEach(x => x.checked = el.checked); d[k] = el.checked ? S.circles.map(c => c.id) : []; return; }
  if (el.dataset.rtpick) { const v = d[el.dataset.rtpick]; v.pick = $$(`#edForm [data-rtpick="${el.dataset.rtpick}"]:checked`).map(x => +x.value); refreshField(el.dataset.rtpick); return; }
  if (el.dataset.mx) { d[el.dataset.mx][el.dataset.r + '-' + el.dataset.c] = el.value; clearTimeout(el._t); el._t = setTimeout(() => refreshField(el.dataset.mx), 700); return; }
  if (el.dataset.md) { d[el.dataset.md][r][c] = el.value; if (el.tagName === 'SELECT') refreshTotals(); return; }
  if (el.dataset.smpadd) { const sid = el.value; if (!sid) return; const s = ST(sid); d[el.dataset.smpadd].push({ sid, name: s.name, level: s.level || s.track || '', portion: '', hifz: '', tajweed: '', tarad: '', score: null }); refreshField(el.dataset.smpadd); return; }
}
function pullFromRef() {
  const d = ED.rec.data; const ref = R(d.ref); if (!ref) return; const t = TPL[ED.rec.tpl];
  const f = t.secs.flatMap(s => s.f).find(x => x.k === 'ref');
  (f?.pull || []).forEach(k => { if (!d[k] && ref.data[k]) { d[k] = ref.data[k]; const el = $(`#edForm [data-f="${k}"]`); if (el) el.value = d[k]; } });
  if (!d.teacher && ref.data.teacher) d.teacher = ref.data.teacher;
}
function onEdClick(e) {
  const b = e.target.closest('button, .chip'); if (!b) return; const d = ED.rec.data; const ds = b.dataset; const r = +ds.r;
  if (ds.rt) { const v = d[ds.rt]; const val = ds.v === 'na' ? 'na' : +ds.v; if (v.scores[ds.key] === val) delete v.scores[ds.key]; else v.scores[ds.key] = val; ED.dirty = true; refreshField(ds.rt); if (TPL[ED.rec.tpl].custom) refreshTotals(); setTimeout(() => { const it = $(`#edForm [data-rtitem="${ds.rt}"][data-key="${ds.key}"]`); if (it) { LASTRT = { k: ds.rt, key: ds.key }; } }, 0); return; }
  if (ds.chip) { const el = $(`#edForm [data-f="${ds.chip}"]`); el.value = el.value ? el.value.replace(/\s+$/, '') + '\n' + b.textContent : b.textContent; d[ds.chip] = el.value; ED.dirty = true; return; }
  if (ds.tadd) { const f = fdef(ds.tadd); d[ds.tadd].push(Object.fromEntries(f.cols.map(c => [c.k, '']))); refreshField(ds.tadd); return; }
  if (ds.tdel) { d[ds.tdel].splice(r, 1); refreshField(ds.tdel); return; }
  if (ds.tsample) { const f = fdef(ds.tsample); d[ds.tsample].push(...JSON.parse(JSON.stringify(f.sample))); refreshField(ds.tsample); return; }
  if (ds.recadd) { d[ds.recadd].push({ id: uid(), text: '', owner: tName(d.teacher) || '', due: '', status: 'جديدة', obs: '' }); refreshField(ds.recadd); return; }
  if (ds.recdel) { d[ds.recdel].splice(r, 1); refreshField(ds.recdel); return; }
  if (ds.smpdel) { d[ds.smpdel].splice(r, 1); refreshField(ds.smpdel); return; }
  if (ds.smpall) { if (!d.circle) return toast('اختر الحلقة أولًا'); studentsOf(d.circle).forEach(s => { if (!d[ds.smpall].some(x => x.sid === s.id)) d[ds.smpall].push({ sid: s.id, name: s.name, level: s.level || s.track || '', portion: '', hifz: '', tajweed: '', tarad: '', score: null }); }); refreshField(ds.smpall); return; }
  if (ds.smpman) { d[ds.smpman].push({ name: '', level: '', portion: '', hifz: '', tajweed: '', tarad: '', score: null }); refreshField(ds.smpman); return; }
  if (ds.noorall) { if (!d.circle) return toast('اختر الحلقة أولًا'); studentsOf(d.circle).forEach(s => { if (!d[ds.noorall].some(x => x.sid === s.id)) d[ds.noorall].push({ sid: s.id, name: s.name, lesson: s.level || '' }); }); refreshField(ds.noorall); return; }
  if (ds.noorman) { d[ds.noorman].push({ name: '' }); refreshField(ds.noorman); return; }
  if (ds.noordel) { d[ds.noordel].splice(r, 1); refreshField(ds.noordel); return; }
  if (ds.baadd) { d[ds.baadd].push({ ind: '', unit: '', before: '', after: '' }); refreshField(ds.baadd); return; }
  if (ds.badel) { d[ds.badel].splice(r, 1); refreshField(ds.badel); return; }
  if (ds.fpadd) { askText('اكتب البند:').then(t => { if (t == null) return; d[ds.fpadd].items.push({ kind: 'بند إضافي', text: t, st: '', ev: '' }); refreshField(ds.fpadd); }); return; }
  if (ds.fadd) { addFiles(ds.fadd); return; }
  if (ds.fdel) { d[ds.fdel].splice(r, 1); refreshField(ds.fdel); return; }
  if (ds.gen === 'feedbackMsg') { d[ds.k] = feedbackMsg(); $(`#edForm [data-f="${ds.k}"]`).value = d[ds.k]; return; }
}
let LASTRT = null;
const fdef = k => TPL[ED.rec.tpl].secs.flatMap(s => s.f).find(f => f.k === k);
async function addFiles(k) {
  const files = await pickFile('image/*,application/pdf', true); if (!files.length) return; toast('جارٍ ضغط الصور…');
  for (const f of files) { if (f.size > 4e6 && !f.type.startsWith('image/')) { toast('الملف كبير جدًا: ' + f.name); continue; } ED.rec.data[k].push({ url: await compressImage(f), type: f.type, name: f.name, cap: '' }); }
  refreshField(k);
}
function feedbackMsg() {
  const d = ED.rec.data; const n = tName(d.teacher) || 'المعلم الفاضل';
  const ag = (d.agreed || []).filter(x => x.act).map((x, i) => `${i + 1}) ${x.act}${x.due ? ' — حتى ' + fmtDate(x.due, false) : ''}`).join('\n');
  return `السلام عليكم ورحمة الله وبركاته\nأخي الفاضل الأستاذ/ ${n} — وفقه الله\nشكر الله لك جهدك المبارك في حلقتك، وأسعدني ما لمسته خلال الزيارة.\n\n✅ من أبرز ما تميزتَ به:\n${d.strengths || '—'}\n\n🔧 وأقترح عليك للتطوير:\n${d.improve || '—'}${ag ? `\n\n📌 ما اتفقنا عليه:\n${ag}` : ''}${d.nextDate ? `\n\n📅 موعد المتابعة القادمة بإذن الله: ${fmtDate(d.nextDate)}` : ''}\n\nأنا في خدمتك لأي دعم تحتاجه، جزاك الله خيرًا.\n${curName() ? 'المشرف: ' + curName() : ''}`;
}
function fillExample() {
  const d = ED.rec.data;
  Object.assign(d, { name: d.name || 'آلية متابعة الحضور والانتظام', problem: d.problem || 'لوحظ ضعف انتظام الطلاب في إحدى الحلقات، وتكرار الغياب دون عذر، مما أثّر على الإنجاز في الحفظ والمراجعة.', pEvidence: d.pEvidence || 'متوسط نسبة الحضور خلال الشهر 62% حسب منصة المتابعة، و5 طلاب تجاوز غيابهم 6 أيام.', goal: d.goal || 'رفع نسبة الحضور إلى 85% خلال 6 أسابيع', partners: d.partners || 'معلم الحلقة، أولياء الأمور، إدارة المجمع', learned: d.learned || 'التواصل المبكر مع ولي الأمر في يوم الغياب نفسه أكثر أثرًا من التنبيه المتأخر، والتحفيز الجماعي يرفع الانضباط.', transfer: d.transfer || 'نعم، قابلة للنقل كما هي', how: d.how || 'تعميم نموذج المتابعة اليومية ورسالة ولي الأمر الجاهزة على المشرفين، وعرض النتائج في لقاء المشرفين.' });
  if (!(d.steps || []).length) d.steps = [{ act: 'الاتفاق مع المعلم على تسجيل الحضور في المنصة أول 10 دقائق من الحلقة', date: '', proof: 'تقرير الحضور اليومي من المنصة' }, { act: 'إرسال رسالة واتساب فورية لولي أمر الطالب الغائب', date: '', proof: 'صور الرسائل' }, { act: 'لوحة تميّز أسبوعية للطلاب المنتظمين مع جوائز رمزية', date: '', proof: 'صور اللوحة والتكريم' }];
  if (!(d.ba || []).length) d.ba = [{ ind: 'نسبة حضور الطلاب', unit: '%', before: '62', after: '88' }, { ind: 'عدد الطلاب كثيري الغياب', unit: 'طالب', before: '5', after: '1' }];
  renderEditor();
}
async function runTool(x) {
  if (x === 'genFromRating') return genFromRating();
  const d = ED.rec.data;
  if (x === 'pullVisits') { const vs = REC().filter(r => r.tpl === '3-1' && (!d.from || recDate(r) >= d.from) && (!d.to || recDate(r) <= d.to)).sort((a, b) => recDate(a).localeCompare(recDate(b))); vs.forEach(v => { if (!d.rows.some(r => r.ref === v.id)) d.rows.push({ ref: v.id, date: recDate(v), circle: v.data.circle, teacher: v.data.teacher, type: v.data.type, goal: (v.data.goal || '').split('\n')[0], st: 'منفذة' }); }); d.rows.sort((a, b) => (a.date || '').localeCompare(b.date || '')); refreshField('rows'); toast(`تم سحب ${vs.length} زيارة`); }
  if (x === 'genSchedule') {
    if (!S.circles.length) return toast('أضف الحلقات أولًا');
    const start = d.from || todayISO(); const n1 = await askText('عدد الزيارات لكل حلقة في الفترة؟', '2'); if (n1 == null) return; const g1 = await askText('عدد الأيام بين زيارات الحلقات المتتالية؟', '3'); if (g1 == null) return; const n = +toEnDigits(n1) || 2, gap = +toEnDigits(g1) || 3;
    let dt = new Date(start + 'T12:00:00'); const types = ['استطلاعية (تعارف واطلاع)', 'تقويمية', 'متابعة توصيات', 'مفاجئة'];
    for (let k = 0; k < n; k++) S.circles.forEach(c => { while ([5].includes(dt.getDay())) dt.setDate(dt.getDate() + 1); d.rows.push({ date: dt.toISOString().slice(0, 10), circle: c.id, teacher: c.teacherId || '', type: types[k % types.length], goal: k === 0 ? 'الاطلاع على سير الحلقة وتنظيمها' : k === 1 ? 'تقويم أداء المعلم وفق المعايير' : 'متابعة تنفيذ التوصيات', st: 'مجدولة' }); dt.setDate(dt.getDate() + gap); });
    refreshField('rows'); toast('تم توليد الجدول — عدّل ما تشاء');
  }
  if (x === 'pullEvidence') { const ref = R(d.ref); if (!ref) return toast('اختر التقييم المرتبط أولًا'); const v = ref.data.rating; if (!v?.snap) return toast('لا يحتوي على معايير'); v.snap.forEach((dm, di) => dm.items.forEach((it, ii) => { const s = v.scores[`${di}-${ii}`]; if (s == null) return; const lv = SCALES[v.scale].levels.find(l => l.v === s); d.rows.push({ crit: it, score: s === 'na' ? 'لا ينطبق' : `${s} (${lv?.l || ''})`, ev: v.ev[`${di}-${ii}`] || '', src: ref.tpl === '3-1' ? 'زيارة ميدانية' : '', date: recDate(ref) }); })); refreshField('rows'); }
}
function validateRec(rec) {
  const t = TPL[rec.tpl]; const miss = [];
  t.secs.forEach(s => s.f.forEach(f => { if (f.req && (rec.data[f.k] == null || rec.data[f.k] === '')) miss.push(f.l); }));
  let evMiss = 0;
  if (S.settings.requireEvidence) t.secs.forEach(s => s.f.forEach(f => { if (f.t === 'rating' && f.evidence) { const v = rec.data[f.k]; if (!v) return; const sc = SCALES[v.scale]; const mx = scaleMax(v.scale), mn = Math.min(...sc.levels.map(l => l.v)); Object.entries(v.scores).forEach(([k, s]) => { if ((s === mx || s === mn) && !(v.ev[k] || '').trim()) evMiss++; }); } }));
  return { miss, evMiss };
}
async function saveRecord(close) {
  const rec = ED.rec;
  if (!canEditRec(rec)) { toast('🔒 هذا السجل للاطلاع فقط — لا تملك صلاحية تعديله', 3500); return false; }
  if ($('#edStatus').value === 'معتمد' && rec.status !== 'معتمد' && !can('rec_approve')) { $('#edStatus').value = rec.status || 'مسودة'; toast('🔒 الاعتماد يحتاج صلاحية «اعتماد السجلات» — حُفظ كمسودة', 3500); }
  rec.status = $('#edStatus').value;
  const { miss, evMiss } = validateRec(rec);
  if (rec.status === 'معتمد' && (miss.length || evMiss)) {
    if (!(await confirmBox(`${miss.length ? 'حقول مطلوبة غير مكتملة: ' + miss.join('، ') + '\n' : ''}${evMiss ? `يوجد ${evMiss} درجة طرفية (أعلى/أدنى) بدون شاهد — يُفضل توثيقها لضمان المصداقية.\n` : ''}\nهل تريد الاعتماد مع ذلك؟`))) return false;
  }
  if (rec.isNew || !rec.createdBy) { rec.createdBy = rec.createdBy || CUR?.id || ''; rec.createdByName = rec.createdByName || curName(); }
  if (CUR) { rec.updatedBy = CUR.id; rec.updatedByName = CUR.name; }
  delete rec.isNew; rec.updatedAt = new Date().toISOString();
  const i = S.records.findIndex(r => r.id === rec.id); const old = i >= 0 ? S.records[i] : null;
  if (!old) audit('إضافة', 'سجل', recTitle(rec), `${TPL[rec.tpl].id} — ${rec.status}`, rec.id);
  else { const ch = diffLabels(old.data, rec.data, recFieldLabels(rec.tpl)); if (old.status !== rec.status) ch.push('الحالة: ' + rec.status); if (JSON.stringify(old.signs || {}) !== JSON.stringify(rec.signs || {})) ch.push('التوقيعات'); if (ch.length) audit(old.status !== 'معتمد' && rec.status === 'معتمد' ? 'اعتماد' : 'تعديل', 'سجل', recTitle(rec), ch.join('، '), rec.id); }
  if (i >= 0) S.records[i] = rec; else S.records.push(rec);
  ED.rec = JSON.parse(JSON.stringify(rec)); ED.dirty = false; persist(); toast('✔ تم الحفظ');
  if (close) closeEditor(true); return true;
}
async function closeEditor(force) {
  if (!force && ED?.dirty && !(await confirmBox('هناك تعديلات غير محفوظة. هل تريد الخروج دون حفظ؟', 'خروج دون حفظ'))) return;
  $('#editor').classList.remove('show'); document.body.classList.remove('noscroll'); ED = null; render();
}
const recDocOpts = id => { const r = typeof id === 'string' ? R(id) : id; const t = TPL[r.tpl]; return { title: recTitle(r) + ' ' + recDate(r), body: recordDocBody(r), landscape: !!t.landscape, noHeader: !!t.custom, onePage: !!t.custom, text: recordSummaryText(r), recId: r.id, suggest: suggestFor(r) }; };
function suggestFor(r) { const t = T(r.data.teacher); const s = ST(r.data.student); const out = []; if (t) out.push({ name: t.name, phone: t.phone, email: t.email }); if (s && s.phone) out.push({ name: 'ولي أمر ' + s.name, phone: s.phone }); return out; }
function previewRecord(id) { openPreview(recDocOpts(id)); }
async function edPreview() { if (!(await saveRecord(false))) return; openPreview(recDocOpts(ED.rec.id)); }
async function edSend() { if (!(await saveRecord(false))) return; sendRecord(ED.rec.id); }
function sendRecord(id) { const o = recDocOpts(id); PV = o; openSend(o); }
function printBlank(tplId) { const t = TPL[tplId]; const rec = { tpl: tplId, data: {} }; openPreview({ title: t.title + ' (نموذج فارغ)', body: recordDocBody(rec, true), landscape: !!t.landscape, noHeader: !!t.custom, onePage: !!t.custom, text: '' }); }
function dupRecord(id) { if (!need('rec_add')) return; const r = JSON.parse(JSON.stringify(R(id))); r.id = uid(); r.status = 'مسودة'; r.sent = []; r.isNew = true; delete r.createdBy; delete r.createdByName; delete r.signs; r.data.date = todayISO(); r.createdAt = new Date().toISOString(); delete r.updatedAt; openEditor(r); toast('نسخة جديدة — عدّل واحفظ'); }
async function delRecord(id) { if (!need('rec_delete')) return; if (!(await confirmBox('حذف هذا السجل نهائيًا؟', 'حذف'))) return; audit('حذف', 'سجل', recTitle(R(id)), recDate(R(id)), ''); S.records = S.records.filter(r => r.id !== id); markDeleted(id); persist(); render(); toast('تم الحذف'); }

/* ===================== المعلمون والحلقات والطلاب ===================== */
const PFIELDS = {
  teachers: [['name', 'اسم المعلم', 'text', 1], ['phone', 'الجوال (واتساب)', 'tel'], ['email', 'البريد الإلكتروني', 'email'], ['qual', 'المؤهل العلمي', 'text'], ['spec', 'التخصص', 'text'], ['ijaza', 'الإجازة / السند', 'text'], ['memo', 'مقدار الحفظ', 'text'], ['idno', 'رقم الهوية', 'text'], ['nat', 'الجنسية', 'text'], ['hire', 'تاريخ التعيين', 'date'], ['notes', 'ملاحظات', 'textarea']],
  circles: [['name', 'اسم الحلقة', 'text', 1], ['ctype', 'نوع الحلقة', ['كبار', 'صغار']], ['track', 'المسار / المنهج', ['تحفيظ القرآن الكريم', 'تصحيح التلاوة', 'القاعدة النورانية', 'زاد الطفل المسلم', 'روضة الدروس (الحروف والأرقام)', 'مسار متكامل للصغار (قرآن + نورانية + زاد)', 'التجويد والإقراء', 'المراجعة والتثبيت', 'أخرى']], ['teacherId', 'المعلم', 'teacher'], ['period', 'الفترة', ['صباحية', 'مسائية', 'بعد العصر', 'بعد المغرب', 'نهاية الأسبوع']], ['place', 'المكان', 'text'], ['notes', 'ملاحظات', 'textarea']],
  students: [['name', 'اسم الطالب', 'text', 1], ['circleId', 'الحلقة', 'circle'], ['track', 'المسار', ['قرآن', 'نورانية', 'زاد الطفل', 'تصحيح تلاوة', 'حفظ', 'مراجعة', 'إقراء']], ['level', 'المستوى', 'text'], ['memo', 'المحفوظ', 'text'], ['age', 'العمر', 'number'], ['birth', 'تاريخ الميلاد', 'date'], ['guardian', 'ولي الأمر', 'text'], ['phone', 'جوال ولي الأمر / الطالب', 'tel'], ['idno', 'رقم الهوية', 'text'], ['nat', 'الجنسية', 'text'], ['school', 'المدرسة / الصف', 'text'], ['notes', 'ملاحظات', 'textarea']]
};
const LEVEL_SUGG = ['تمهيدي (روضة)', 'النورانية — المستوى الأول', 'النورانية — المستوى الثاني', 'جزء عم', 'جزء تبارك', 'جزء قد سمع', 'الفاتحة وقصار السور', 'تصحيح تلاوة', '1–5 أجزاء', '6–10 أجزاء', '11–20 جزءًا', '21–29 جزءًا', 'خاتم', 'مجاز'];
function personForm(kind, id) {
  if (!need('people')) return;
  const obj = id ? S[kind].find(x => x.id === id) : {}; const F = PFIELDS[kind];
  const title = { teachers: 'معلم', circles: 'حلقة', students: 'طالب' }[kind];
  modal(`<h3>${id ? 'تعديل' : 'إضافة'} ${title}</h3><form id="pf" class="fgrid" onsubmit="return false">${F.map(([k, l, t, req]) => {
    const v = obj[k] ?? ''; const lab = `<label>${l}${req ? ' <b class="req">*</b>' : ''}</label>`;
    if (Array.isArray(t)) return `<div class="fld">${lab}<input name="${k}" list="dl_${k}" value="${esc(v)}"><datalist id="dl_${k}">${t.map(o => `<option value="${esc(o)}">`).join('')}</datalist></div>`;
    if (t === 'teacher') return `<div class="fld">${lab}<select name="${k}">${teacherOpts(v)}</select></div>`;
    if (t === 'circle') return `<div class="fld">${lab}<select name="${k}">${circleOpts(v || FIL.sc || '')}</select></div>`;
    if (t === 'textarea') return `<div class="fld wide">${lab}<div class="inmic"><textarea name="${k}" rows="2">${esc(v)}</textarea>${MIC}</div></div>`;
    if (k === 'level') return `<div class="fld">${lab}<input name="${k}" list="dl_lv" value="${esc(v)}"><datalist id="dl_lv">${LEVEL_SUGG.map(o => `<option value="${o}">`).join('')}</datalist></div>`;
    return `<div class="fld">${lab}<div class="inmic"><input name="${k}" type="${t}" value="${esc(v)}">${t === 'text' ? MIC : ''}</div></div>`;
  }).join('')}</form><div class="mbtns"><button class="btn" onclick="savePerson('${kind}','${id || ''}')">حفظ</button>${id ? `<button class="btn danger" onclick="delPerson('${kind}','${id}')">حذف</button>` : ''}<button class="btn ghost" onclick="closeModal()">إلغاء</button></div>`);
}
function savePerson(kind, id) {
  const fd = Object.fromEntries(new FormData($('#pf')).entries());
  if (!fd.name?.trim()) return toast('الاسم مطلوب');
  fd.updatedAt = new Date().toISOString();
  if (id) { const ch = diffLabels(S[kind].find(x => x.id === id), fd, PERSON_LABELS(kind)).filter(x => x !== 'updatedAt'); if (ch.length) audit('تعديل', KIND_OF[kind], fd.name, ch.join('، ')); } else audit('إضافة', KIND_OF[kind], fd.name);
  if (id) Object.assign(S[kind].find(x => x.id === id), fd); else S[kind].push(Object.assign({ id: uid() }, fd));
  persist(); closeModal(); render(); toast('تم الحفظ');
}
async function delPerson(kind, id) {
  if (!need('people')) return;
  const used = REC().some(r => r.data.teacher === id || r.data.circle === id || r.data.student === id);
  if (!(await confirmBox(used ? 'يوجد سجلات مرتبطة — سيبقى السجل لكن دون الاسم. متابعة الحذف؟' : 'تأكيد الحذف؟', 'حذف'))) return;
  audit('حذف', KIND_OF[kind], S[kind].find(x => x.id === id)?.name || ''); S[kind] = S[kind].filter(x => x.id !== id); markDeleted(id); if (kind === 'circles') S.students.forEach(s => { if (s.circleId === id) s.circleId = ''; });
  persist(); closeModal(); render();
}
PAGES.teachers = () => `<div class="ph"><h2>👥 المعلمون</h2><div class="acts"><button class="btn p-people" onclick="personForm('teachers')">＋ إضافة معلم</button><button class="btn ghost p-import" onclick="importDialog('teachers')">⤵ استيراد</button><button class="btn ghost" onclick="exportExcel([sheetTeachers()],'المعلمون')">📗 تصدير Excel</button></div></div>
  <div class="card"><div class="tblwrap"><table class="ltbl"><thead><tr><th>المعلم</th><th>الحلقات</th><th>الجوال</th><th>المؤهل / الإجازة</th><th>الزيارات</th><th>آخر نتيجة</th><th>توصيات مفتوحة</th><th></th></tr></thead><tbody>
  ${visibleTeachers().slice().sort((a, b) => a.name.localeCompare(b.name, 'ar')).map(t => { const rs = REC().filter(r => r.data.teacher === t.id); const last = rs.filter(r => recScore(r)?.pct != null).sort((a, b) => recDate(b).localeCompare(recDate(a)))[0]; const ls = last ? recScore(last) : null; const op = allRecs().filter(x => x.rec.data.teacher === t.id && x.r.status !== 'عولجت').length;
    return `<tr><td><b>${esc(t.name)}</b></td><td>${circlesOfTeacher(t.id).map(c => `<span class="tag">${esc(c.name)}</span>`).join(' ')}</td><td dir="ltr">${esc(t.phone || '')}</td><td>${esc([t.qual, t.ijaza].filter(Boolean).join(' / '))}</td><td>${rs.filter(r => r.tpl === '3-1').length}</td><td>${ls ? `<span class="pill" style="background:${ls.grade.c}">${round1(ls.pct)}%</span>` : '—'}</td><td>${op || '—'}</td>
    <td class="nowrap"><button class="btn xs" onclick="newRecord('3-1',{teacher:'${t.id}'})">زيارة</button><button class="btn xs ghost" onclick="newRecord('2-1',{teacher:'${t.id}'})">تقييم</button><button class="btn xs ghost" onclick="reportTeacher('${t.id}')">تقرير</button><button class="btn xs ghost" onclick="personForm('teachers','${t.id}')">✎</button></td></tr>`; }).join('') || `<tr><td colspan="8">${emptyHint('لا يوجد معلمون بعد — أضفهم يدويًا أو استوردهم من Excel أو من منصة متابعة الحلقات', "personForm('teachers')")}</td></tr>`}
  </tbody></table></div></div>`;
PAGES.circles = () => `<div class="ph"><h2>🕌 الحلقات</h2><div class="acts"><button class="btn p-people" onclick="personForm('circles')">＋ إضافة حلقة</button><button class="btn ghost p-import" onclick="importDialog('circles')">⤵ استيراد</button><button class="btn ghost" onclick="exportExcel([sheetCircles()],'الحلقات')">📗 تصدير Excel</button></div></div>
  <div class="cgrid">${visibleCircles().map(c => { const st = studentsOf(c.id); const last = REC().filter(r => r.data.circle === c.id).sort((a, b) => recDate(b).localeCompare(recDate(a)))[0];
    return `<div class="card ccard"><div class="cch"><b>${esc(c.name)}</b><span class="tag ${c.ctype === 'صغار' ? 't2' : ''}">${esc(c.ctype || '—')}</span></div><div class="muted small">${esc(c.track || '')} ${c.period ? '· ' + esc(c.period) : ''}</div>
    <div>👤 ${esc(tName(c.teacherId) || 'بدون معلم')}</div><div>🧒 ${st.length} طالب</div><div class="muted small">آخر سجل: ${last ? esc(fmtDate(recDate(last), false) + ' — ' + TPL[last.tpl].title) : '—'}</div>
    <div class="acts"><button class="btn xs" onclick="newRecord('3-1',{circle:'${c.id}',teacher:'${c.teacherId || ''}'})">زيارة</button><button class="btn xs ghost" onclick="newRecord('${c.ctype === 'صغار' ? 'S-2' : 'S-1'}',{circle:'${c.id}',teacher:'${c.teacherId || ''}'})">سبر الطلاب</button><button class="btn xs ghost" onclick="newRecord('1-5',{circle:'${c.id}',teacher:'${c.teacherId || ''}'})">تقييم الحلقة</button><button class="btn xs ghost" onclick="reportCircle('${c.id}')">تقرير</button><button class="btn xs ghost" onclick="FIL.sc='${c.id}';go('students')">الطلاب</button><button class="btn xs ghost" onclick="personForm('circles','${c.id}')">✎</button></div></div>`; }).join('') || `<div class="card">${emptyHint('لا توجد حلقات بعد', "personForm('circles')")}</div>`}</div>`;
PAGES.students = () => {
  const list = visibleStudents().filter(s => (!FIL.sc || s.circleId === FIL.sc) && (!FIL.sq || norm(s.name + ' ' + s.level).includes(norm(FIL.sq)))).sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  return `<div class="ph"><h2>🧒 الطلاب</h2><div class="acts"><button class="btn p-people" onclick="personForm('students')">＋ إضافة طالب</button><button class="btn ghost p-import" onclick="importDialog('students')">⤵ استيراد (Excel / منصة الحلقات)</button><button class="btn ghost" onclick="exportExcel([sheetStudents(curStudents())],'الطلاب')">📗 تصدير Excel</button><button class="btn ghost" onclick="reportStudents()">🖨️ تقرير المستويات</button></div></div>
  <div class="filters card"><select onchange="FIL.sc=this.value;render()">${circleOpts(FIL.sc).replace('— اختر الحلقة —', 'كل الحلقات')}</select><div class="inmic"><input placeholder="بحث بالاسم أو المستوى" value="${esc(FIL.sq || '')}" onchange="FIL.sq=this.value;render()">${MIC}</div><span class="muted">${list.length} طالب</span></div>
  <div class="card"><div class="tblwrap"><table class="ltbl"><thead><tr><th>#</th><th>الطالب</th><th>الحلقة</th><th>المسار</th><th>المستوى</th><th>المحفوظ</th><th>العمر</th><th>جوال</th><th>آخر تقييم</th><th></th></tr></thead><tbody>
  ${list.map((s, i) => { const ls = lastStudentScore(s.id); const g = gradeOf(ls); return `<tr><td>${i + 1}</td><td><b>${esc(s.name)}</b></td><td>${esc(cName(s.circleId))}</td><td>${esc(s.track || '')}</td><td>${esc(s.level || '')}</td><td>${esc(s.memo || '')}</td><td>${esc(s.age || '')}</td><td dir="ltr">${esc(s.phone || '')}</td><td>${g ? `<span class="pill" style="background:${g.c}">${round1(ls)}%</span>` : '—'}</td><td class="nowrap"><button class="btn xs ghost" onclick="newRecord('S-3',{student:'${s.id}'})">تقييم</button><button class="btn xs ghost" onclick="personForm('students','${s.id}')">✎</button></td></tr>`; }).join('') || `<tr><td colspan="10">${emptyHint('لا يوجد طلاب — استوردهم من Excel أو من منصة متابعة الحلقات', "importDialog('students')")}</td></tr>`}
  </tbody></table></div></div>`;
};
const curStudents = () => S.students.filter(s => !FIL.sc || s.circleId === FIL.sc);

/* ===================== الاستيراد ===================== */
let IMP = null;
function importDialog(kind) {
  if (!need('import')) return;
  modal(`<h3>⤵ استيراد ${{ teachers: 'المعلمين', circles: 'الحلقات', students: 'الطلاب' }[kind]}</h3>
  <div class="impopts">
    <button class="tcard" onclick="impFile('${kind}')"><span>📗</span><b>ملف Excel أو CSV</b><small>xlsx / csv — مع مطابقة الأعمدة تلقائيًا</small></button>
    <button class="tcard" onclick="impFile('${kind}','json')"><span>🔁</span><b>ملف تصدير منصة متابعة الحلقات</b><small>JSON أو Excel مُصدَّر من المنصة</small></button>
    <button class="tcard" onclick="impUrlDlg('${kind}')"><span>🌐</span><b>رابط خادم منصة الحلقات</b><small>جلب مباشر من رابط Apps Script</small></button>
    <button class="tcard" onclick="closeModal();go('settings');setTimeout(()=>document.querySelector('[onclick^=sourceForm]')?.scrollIntoView({behavior:'smooth',block:'center'}),300)"><span>🔗</span><b>المصادر المرتبطة</b><small>ربط دائم بأكثر من منصة ورابط، والتحديث بضغطة</small></button>
    <button class="tcard" onclick="impPaste('${kind}')"><span>📋</span><b>لصق من Excel</b><small>انسخ الجدول والصقه هنا</small></button>
    <button class="tcard" onclick="impTemplate('${kind}')"><span>⬇️</span><b>تنزيل قالب Excel فارغ</b><small>عبّئه ثم استورده</small></button>
  </div><div id="impArea"></div><div class="mbtns"><button class="btn ghost" onclick="closeModal()">إغلاق</button></div>`, true);
}
function impTemplate(kind) { exportExcel([{ name: 'قالب', rows: [Object.values(FIELD_LABELS[kind])] }], 'قالب استيراد ' + { teachers: 'المعلمين', circles: 'الحلقات', students: 'الطلاب' }[kind]); }
async function impFile(kind) {
  const [f] = await pickFile('.xlsx,.xlsm,.csv,.txt,.json'); if (!f) return;
  try { const sheets = await readTableFile(f); handleSheets(kind, sheets); } catch (e) { console.error(e); toast('تعذر قراءة الملف: ' + e.message, 4000); }
}
function impPaste(kind) {
  $('#impArea').innerHTML = `<div class="fld"><label>الصق الجدول (مع صف العناوين)</label><textarea id="pasteBox" rows="8" placeholder="اسم الطالب	الحلقة	المستوى…"></textarea></div><button class="btn" onclick="handleSheets('${kind}',[{name:'لصق',rows:parseCSV($('#pasteBox').value)}])">متابعة</button>`;
}
function impUrlDlg(kind) {
  $('#impArea').innerHTML = `<div class="fld"><label>رابط خادم منصة متابعة الحلقات (Apps Script) أو أي رابط JSON</label><input id="impUrl" dir="ltr" value="${esc(S.settings.halaqatUrl || '')}" placeholder="https://script.google.com/macros/s/.../exec"></div>
  <p class="muted small">سيحاول التطبيق جلب البيانات (الطلاب والمعلمين والحلقات) ويطابق الحقول تلقائيًا. إن لم يسمح الخادم بالجلب المباشر، صدّر البيانات من المنصة كملف Excel أو JSON واستورده.</p><button class="btn" onclick="impUrl('${kind}')">جلب</button>`;
}
async function impUrl(kind) {
  const u = $('#impUrl').value.trim(); if (!u) return; S.settings.halaqatUrl = u; persist();
  const tries = [u, u + (u.includes('?') ? '&' : '?') + 'action=getAll', u + (u.includes('?') ? '&' : '?') + 'action=export', u + (u.includes('?') ? '&' : '?') + 'action=' + kind];
  for (const x of tries) { try { const r = await fetch(x); const txt = await r.text(); const j = JSON.parse(txt); handleSheets(kind, [{ name: 'json', json: j }]); return; } catch (e) { } }
  toast('تعذر الجلب المباشر — صدّر الملف من المنصة واستورده', 5000);
}
function jsonToSheets(j, kind) {
  const found = [];
  const walk = (o, path) => { if (Array.isArray(o)) { if (o.length && typeof o[0] === 'object' && !Array.isArray(o[0])) found.push({ path, arr: o }); else if (o.length && Array.isArray(o[0])) found.push({ path, rows: o }); else o.forEach((x, i) => walk(x, path + '[' + i + ']')); } else if (o && typeof o === 'object') Object.entries(o).forEach(([k, v]) => walk(v, path ? path + '.' + k : k)); };
  walk(j, '');
  return found.map(f => { if (f.rows) return { name: f.path || 'بيانات', rows: f.rows }; const keys = [...new Set(f.arr.flatMap(o => Object.keys(o)))].filter(k => typeof f.arr[0][k] !== 'object' || f.arr[0][k] == null); return { name: f.path || 'بيانات', rows: [keys, ...f.arr.map(o => keys.map(k => o[k] ?? ''))] }; });
}
function handleSheets(kind, sheets) {
  sheets = sheets.flatMap(s => s.json ? jsonToSheets(s.json, kind) : [s]).filter(s => s.rows && s.rows.length > 1);
  if (!sheets.length) return toast('لم يُعثر على بيانات');
  const score = s => { const m = autoMap(kind, (s.rows[0] || []).map(String)); return Object.keys(m).length + (m.name != null ? 5 : 0) + (/طلاب|student/i.test(s.name) && kind === 'students' ? 3 : 0) + (/معلم|teacher/i.test(s.name) && kind === 'teachers' ? 3 : 0) + (/حلق|class|circle/i.test(s.name) && kind === 'circles' ? 3 : 0); };
  sheets.sort((a, b) => score(b) - score(a));
  IMP = { kind, sheets, si: 0 }; impMapUI();
}
function impMapUI() {
  const { kind, sheets, si } = IMP; const s = sheets[si];
  let hr = 0; for (let i = 0; i < Math.min(8, s.rows.length); i++) { if (Object.keys(autoMap(kind, s.rows[i].map(String))).includes('name')) { hr = i; break; } }
  IMP.hr = hr; const headers = s.rows[hr].map(String); const map = IMP.map || autoMap(kind, headers); IMP.map = map;
  const L = FIELD_LABELS[kind];
  $('#impArea').innerHTML = `${sheets.length > 1 ? `<div class="fld"><label>الورقة / الجدول</label><select onchange="IMP.si=+this.value;IMP.map=null;impMapUI()">${sheets.map((x, i) => `<option value="${i}" ${i === si ? 'selected' : ''}>${esc(x.name)} (${x.rows.length - 1} صف)</option>`).join('')}</select></div>` : ''}
  <h4>مطابقة الأعمدة</h4><div class="fgrid">${Object.entries(L).map(([k, l]) => `<div class="fld sm"><label>${l}</label><select onchange="IMP.map['${k}']=this.value===''?undefined:+this.value"><option value="">— لا يوجد —</option>${headers.map((h, i) => `<option value="${i}" ${map[k] === i ? 'selected' : ''}>${esc(h)}</option>`).join('')}</select></div>`).join('')}</div>
  <p class="muted small">معاينة أول 5 صفوف:</p><div class="tblwrap"><table class="ltbl"><tr>${headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr>${s.rows.slice(hr + 1, hr + 6).map(r => `<tr>${headers.map((_, i) => `<td>${esc(r[i] ?? '')}</td>`).join('')}</tr>`).join('')}</table></div>
  <div class="checks"><label class="ck"><input type="checkbox" id="impUpd" checked> تحديث الموجود بنفس الاسم بدل التكرار</label>${kind !== 'circles' ? `<label class="ck"><input type="checkbox" id="impMkC" checked> إنشاء الحلقات والمعلمين غير الموجودين تلقائيًا</label>` : ''}</div>
  <button class="btn" onclick="impRun()">استيراد ${s.rows.length - hr - 1} صف</button>`;
}
function findOrMake(kind, name, extra = {}, make = true) {
  if (!name) return ''; const n = norm(name); let o = S[kind].find(x => norm(x.name) === n);
  if (!o && make) { o = Object.assign({ id: uid(), name: String(name).trim() }, extra); S[kind].push(o); }
  return o?.id || '';
}
function impRun() {
  const { kind, sheets, si, hr, map } = IMP; const rows = sheets[si].rows.slice(hr + 1);
  const { add, up } = peopleApply(kind, rows, map, { upd: $('#impUpd').checked, mk: $('#impMkC')?.checked });
  audit('استيراد', KIND_OF[kind], sheets[si].name || 'ملف', `${add} جديد، ${up} محدث`);
  persist(); closeModal(); render(); toast(`تم الاستيراد: ${add} جديد، ${up} محدث`, 4000);
}
/* تطبيق صفوف معلمين/حلقات/طلاب على البيانات (إضافة الجديد وتحديث الموجود، دون حذف) */
function peopleApply(kind, rows, map, opt = {}) {
  const upd = opt.upd !== false, mk = opt.mk !== false; let add = 0, up = 0;
  rows.forEach(r => {
    if (!r) return; const g = k => map[k] != null && map[k] >= 0 ? String(r[map[k]] ?? '').trim() : ''; const name = g('name'); if (!name) return;
    const obj = {}; Object.keys(FIELD_LABELS[kind]).forEach(k => { const v = g(k); if (v) obj[k] = v; });
    if (kind === 'students') { if (obj.circle) { const tid = obj.teacher ? findOrMake('teachers', obj.teacher, {}, mk) : ''; obj.circleId = findOrMake('circles', obj.circle, { teacherId: tid, ctype: guessType(obj) }, mk); } delete obj.circle; delete obj.teacher; }
    if (kind === 'teachers') { const circ = obj.circle; const ct = obj.ctype; delete obj.circle; delete obj.ctype; obj._c = circ; obj._t = ct; }
    if (kind === 'circles') { if (obj.teacher) obj.teacherId = findOrMake('teachers', obj.teacher); delete obj.teacher; if (obj.ctype) obj.ctype = /صغ|طفل|اطفال|روض/.test(obj.ctype) ? 'صغار' : /كب/.test(obj.ctype) ? 'كبار' : obj.ctype; }
    let ex = upd ? (obj.idno && S[kind].find(x => x.idno && toEnDigits(x.idno) === toEnDigits(obj.idno))) || S[kind].find(x => norm(x.name) === norm(name) && (kind !== 'students' || !obj.circleId || !x.circleId || x.circleId === obj.circleId)) : null;
    const c = obj._c, ct = obj._t; delete obj._c; delete obj._t;
    if (ex) { const changed = Object.keys(obj).some(k => String(ex[k] ?? '') !== String(obj[k])); if (changed) { Object.assign(ex, obj, { updatedAt: new Date().toISOString() }); up++; } }
    else { ex = Object.assign({ id: uid(), updatedAt: new Date().toISOString() }, obj); S[kind].push(ex); add++; }
    if (kind === 'teachers' && c) String(c).split(/[،,]/).map(x => x.trim()).filter(Boolean).forEach(cn => { const cid = findOrMake('circles', cn, { ctype: /صغ/.test(ct || '') ? 'صغار' : /كب/.test(ct || '') ? 'كبار' : '' }, mk); const cc = C(cid); if (cc && !cc.teacherId) cc.teacherId = ex.id; });
  });
  return { add, up };
}
function guessType(o) { const s = (o.track || '') + ' ' + (o.level || '') + ' ' + (o.circle || ''); if (/نوران|زاد|روض|صغ|طفل|تمهيد/.test(s)) return 'صغار'; const a = num(o.age); if (a != null) return a < 13 ? 'صغار' : 'كبار'; return ''; }

/* ===================== متابعة التوصيات ===================== */
PAGES.recs = () => {
  const st = FIL.rs || ''; const list = allRecs().filter(x => (!st || (st === 'متأخرة' ? isOverdue(x.r) : (x.r.status || 'جديدة') === st)) && (!FIL.t || x.rec.data.teacher === FIL.t)).sort((a, b) => (a.r.due || '9').localeCompare(b.r.due || '9'));
  const a = allRecs(); const cnt = s => a.filter(x => (x.r.status || 'جديدة') === s).length;
  return `<div class="ph"><h2>📌 متابعة التوصيات حتى المعالجة</h2><div class="acts"><button class="btn ghost" onclick="reportRecs()">🖨️ تقرير</button><button class="btn ghost" onclick="exportExcel([sheetRecs()],'متابعة التوصيات')">📗 Excel</button></div></div>
  <div class="kpis">${REC_STATUS.map(s => kpi(s === 'عولجت' ? '✅' : s === 'جديدة' ? '🆕' : s === 'قيد التنفيذ' ? '⏳' : '⛔', cnt(s), s, `FIL.rs='${s}';render()`)).join('')}${kpi('⏰', a.filter(x => isOverdue(x.r)).length, 'متأخرة', `FIL.rs='متأخرة';render()`)}${kpi('📊', a.length ? Math.round(cnt('عولجت') / a.length * 100) + '%' : '—', 'نسبة المعالجة', `FIL.rs='';render()`)}</div>
  <div class="filters card"><select onchange="FIL.t=this.value;render()">${teacherOpts(FIL.t).replace('— اختر المعلم —', 'كل المعلمين')}</select><select onchange="FIL.rs=this.value;render()"><option value="">كل الحالات</option>${[...REC_STATUS, 'متأخرة'].map(s => `<option ${st === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
  <div class="card"><div class="tblwrap"><table class="ltbl"><thead><tr><th>التوصية / الإجراء</th><th>المعلم / الحلقة</th><th>المصدر</th><th>الاستحقاق</th><th>الحالة</th><th>دليل المعالجة</th></tr></thead><tbody>
  ${list.map(x => `<tr class="${isOverdue(x.r) ? 'late' : ''}"><td>${x.r.obs ? `<div class="muted small">${esc(x.r.obs)}</div>` : ''}<b>${esc(x.r.text || '')}</b></td><td>${esc(tName(x.rec.data.teacher))}<div class="muted small">${esc(cName(x.rec.data.circle))}</div></td><td><a href="#" onclick="openRecord('${x.rec.id}');return false">${esc(TPL[x.rec.tpl].title)}</a><div class="muted small">${esc(recDate(x.rec))}</div></td><td>${x.r.due ? fmtDate(x.r.due, false) : '—'}</td>
  <td><select onchange="setRec('${x.rec.id}','${x.f.k}',${x.i},'status',this.value)">${optList(REC_STATUS, x.r.status || 'جديدة', '—')}</select>${x.r.doneDate ? `<div class="muted small">${fmtDate(x.r.doneDate, false)}</div>` : ''}</td>
  <td><input value="${esc(x.r.proof || '')}" onchange="setRec('${x.rec.id}','${x.f.k}',${x.i},'proof',this.value)" placeholder="ما يثبت المعالجة"></td></tr>`).join('') || '<tr><td colspan="6"><p class="muted">لا توجد توصيات — تُضاف تلقائيًا من الزيارات والتقييمات والملاحظات.</p></td></tr>'}
  </tbody></table></div></div>`;
};
function setRec(rid, k, i, c, v) { if (!need('recs_update')) return render(); const r = R(rid).data[k][i]; r[c] = v; r.by = curName(); audit('تحديث توصية', 'توصية', (r.text || r.obs || '').slice(0, 80), (c === 'status' ? 'الحالة: ' : 'الدليل: ') + v, rid); if (c === 'status' && v === 'عولجت' && !r.doneDate) r.doneDate = todayISO(); R(rid).updatedAt = new Date().toISOString(); persist(); if (c === 'status') render(); toast('تم التحديث'); }

/* ===================== الجهات ===================== */
PAGES.recipients = () => `<div class="ph"><h2>📇 الجهات والمستلمون</h2><div class="acts"><button class="btn" onclick="rcpForm()">＋ إضافة جهة</button></div></div>
  <p class="muted">الجهات التي تُرسل إليها التقارير والسجلات (الإدارة، مدير المجمع، الجمعية، المشرف العام…). المعلمون وأولياء الأمور يظهرون تلقائيًا عند الإرسال من بياناتهم.</p>
  <div class="card"><table class="ltbl"><thead><tr><th>الاسم</th><th>الصفة / الجهة</th><th>واتساب</th><th>البريد</th><th></th></tr></thead><tbody>${S.recipients.map(r => `<tr><td><b>${esc(r.name)}</b></td><td>${esc(r.role || '')}</td><td dir="ltr">${esc(r.phone || '')}</td><td dir="ltr">${esc(r.email || '')}</td><td><button class="btn xs ghost" onclick="rcpForm('${r.id}')">✎</button></td></tr>`).join('') || '<tr><td colspan="5" class="muted">لا توجد جهات بعد</td></tr>'}</tbody></table></div>`;
function rcpForm(id) {
  const r = id ? S.recipients.find(x => x.id === id) : {};
  modal(`<h3>${id ? 'تعديل' : 'إضافة'} جهة</h3><form id="pf" class="fgrid" onsubmit="return false"><div class="fld"><label>الاسم *</label><input name="name" value="${esc(r.name || '')}"></div><div class="fld"><label>الصفة / الجهة</label><input name="role" list="rl" value="${esc(r.role || '')}"><datalist id="rl">${['مدير المجمع', 'إدارة الجمعية', 'المشرف العام', 'الشؤون التعليمية', 'لجنة الجودة', 'مشرف آخر'].map(x => `<option value="${x}">`).join('')}</datalist></div><div class="fld"><label>واتساب</label><input name="phone" inputmode="tel" value="${esc(r.phone || '')}"></div><div class="fld"><label>البريد</label><input name="email" type="email" value="${esc(r.email || '')}"></div></form>
  <div class="mbtns"><button class="btn" onclick="saveRcp('${id || ''}')">حفظ</button>${id ? `<button class="btn danger" onclick="if(!need('settings'))return;audit('حذف','جهة',S.recipients.find(x=>x.id==='${id}')?.name);markDeleted('${id}');S.recipients=S.recipients.filter(x=>x.id!=='${id}');persist();closeModal();render()">حذف</button>` : ''}<button class="btn ghost" onclick="closeModal()">إلغاء</button></div>`);
}
function saveRcp(id) { if (!need('settings')) return; const fd = Object.fromEntries(new FormData($('#pf')).entries()); if (!fd.name) return toast('الاسم مطلوب'); fd.updatedAt = new Date().toISOString(); audit(id ? 'تعديل' : 'إضافة', 'جهة', fd.name, [fd.role, fd.phone, fd.email].filter(Boolean).join(' — ')); if (id) Object.assign(S.recipients.find(x => x.id === id), fd); else S.recipients.push(Object.assign({ id: uid() }, fd)); persist(); closeModal(); render(); }

/* ===================== الإعدادات ===================== */
PAGES.settings = () => {
  const s = S.settings;
  const full = can('settings');
  return `<div class="ph"><h2>⚙️ الإعدادات</h2>${CUR ? `<button class="btn ghost sm" onclick="userMenu()">👤 حسابي (${esc(CUR.name)})</button>` : ''}</div>
  <div class="card"><div class="card-h"><h3>💡 النصائح الإشرافية</h3><span class="muted small">${TIPPREF.on ? 'رسالة كل ' + TIPPREF.every + ' دقيقة' : 'الرسائل الدورية متوقفة'}${TIPPREF.ctx ? ' — تذكير عند فتح النماذج' : ''}</span><button class="btn sm ghost" onclick="tipsAll()">عرض النصائح</button><button class="btn sm" onclick="tipsPrefs()">الإعدادات</button></div></div>
  ${can('users') || !usersOn() ? usersCard() : ''}
  ${can('audit') ? `<div class="card"><div class="card-h"><h3>📜 سجل العمليات</h3><span class="muted small">${(S.audit || []).length} عملية مسجلة — آخرها: ${(S.audit || []).length ? esc(S.audit[S.audit.length - 1].name + ' — ' + S.audit[S.audit.length - 1].action + ' ' + S.audit[S.audit.length - 1].kind + ' — ' + new Date(S.audit[S.audit.length - 1].at).toLocaleString('ar-SA')) : '—'}</span><button class="btn sm" onclick="go('audit')">فتح السجل</button></div></div>` : ''}
  ${!full ? `<div class="card"><p class="muted">باقي الإعدادات متاحة لمدير النظام فقط. يمكنك تغيير توقيعك ورمز دخولك من «حسابي».</p></div>${syncSettingsCard()}` : `
  <div class="card"><h3>بيانات الجهة والمستندات</h3><div class="fgrid">
    ${setInp('appName', 'اسم التطبيق / عنوان السجل')}${setInp('orgLeft', 'اسم المجمع')}${setInp('orgRight', 'اسم الجمعية')}${setInp('supervisor', 'اسم المشرف')}${setInp('director', 'اسم مدير المجمع')}${setInp('year', 'العام الدراسي')}
    <div class="fld"><label>الفصل الحالي</label><select onchange="setS('term',this.value)">${optList(['الفصل الدراسي الأول', 'الفصل الدراسي الثاني', 'الفصل الدراسي الثالث', 'الفصل الصيفي', ''], s.term, '—')}</select></div>
    <div class="fld sm"><label>رمز الدولة للواتساب</label><input value="${esc(s.waCountry)}" onchange="setS('waCountry',this.value)"></div>
  </div></div>
  <div class="card"><h3>الشعارات</h3><div class="logos-set">
    <div><p>أعلى اليمين (جمعية تعلم)</p><img src="${logoR()}" style="height:${s.logoH}px"><br><button class="btn xs" onclick="setLogo('logoRight')">تغيير</button> ${s.logoRight ? `<button class="btn xs ghost" onclick="setS('logoRight',null);render()">الافتراضي</button>` : ''}</div>
    <div><p>أعلى اليسار (مجمع ابن تيمية)</p><img src="${logoL()}" style="height:${s.logoH * 1.15}px"><br><button class="btn xs" onclick="setLogo('logoLeft')">تغيير</button> ${s.logoLeft ? `<button class="btn xs ghost" onclick="setS('logoLeft',null);render()">الافتراضي</button>` : ''}</div></div>
    <div class="fgrid"><div class="fld"><label>ارتفاع الشعار في المستندات: ${s.logoH}px</label><input type="range" min="40" max="120" value="${s.logoH}" onchange="setS('logoH',+this.value);render()"></div>
    <label class="ck"><input type="checkbox" ${s.showLogos ? 'checked' : ''} onchange="setS('showLogos',this.checked)"> إظهار الشعارات في المستندات</label>
    <label class="ck"><input type="checkbox" ${s.showHijri ? 'checked' : ''} onchange="setS('showHijri',this.checked)"> التاريخ الهجري مع الميلادي</label>
    <label class="ck"><input type="checkbox" ${s.requireEvidence ? 'checked' : ''} onchange="setS('requireEvidence',this.checked)"> طلب شاهد لكل درجة طرفية (ضمان المصداقية)</label>
    <div class="fld sm"><label>لون التطبيق</label><input type="color" value="${s.accent}" onchange="setS('accent',this.value);applyBrand()"></div>
    <div class="fld sm"><label>حجم الخط</label><select onchange="setS('fontScale',+this.value);applyBrand()">${[0.9, 1, 1.1, 1.2].map(x => `<option value="${x}" ${s.fontScale == x ? 'selected' : ''}>${x === 1 ? 'عادي' : x < 1 ? 'صغير' : x === 1.1 ? 'كبير' : 'كبير جدًا'}</option>`).join('')}</select></div></div></div>
  <div class="card"><h3>قواعد السبر (درجة الطالب من 100)</h3><div class="fgrid">${[['hifz', 'خصم خطأ الحفظ'], ['tajweed', 'خصم خطأ التجويد/اللحن'], ['tarad', 'خصم التردد'], ['pass', 'درجة الاجتياز']].map(([k, l]) => `<div class="fld sm"><label>${l}</label><input type="number" value="${s.deduct[k]}" onchange="if(!need('settings'))return;S.settings.deduct.${k}=+this.value;S.settings._at=new Date().toISOString();audit('تعديل','إعدادات','قواعد السبر','${l}: '+this.value);persist()"></div>`).join('')}</div></div>
  <div class="card"><h3>المعايير والبنود (قابلة للتعديل)</h3><p class="muted small">كل سطر معيار، والسطر الذي يبدأ بـ # عنوان محور. التعديل يسري على السجلات الجديدة فقط؛ السجلات السابقة تحتفظ بمعاييرها كما قُيّمت (ضمانًا للمصداقية).</p>
    ${Object.entries(s.criteria).map(([k, c]) => `<details class="crit"><summary><b>${esc(c.title)}</b> <span class="muted small">— ${SCALES[c.scale].name} — ${parseCriteria(c.text).reduce((a, d) => a + d.items.length, 0)} معيارًا</span></summary><textarea rows="14" onchange="if(!need('settings'))return;S.settings.criteria['${k}'].text=this.value;S.settings._at=new Date().toISOString();audit('تعديل','إعدادات','المعايير',S.settings.criteria['${k}'].title);persist();toast('تم حفظ المعايير')">${esc(c.text)}</textarea><button class="btn xs ghost" onclick="confirmBox('استعادة المعايير الافتراضية؟').then(ok=>{if(ok){S.settings.criteria['${k}'].text=DEFAULT_CRITERIA['${k}'].text;audit('تعديل','إعدادات','المعايير','استعادة الافتراضي: '+S.settings.criteria['${k}'].title);persist();render()}})">استعادة الافتراضي</button></details>`).join('')}
  </div>
  <div class="card"><h3>✍️ التوقيعات الإلكترونية</h3><div class="sigrow">
    <div class="sigbox"><b>توقيع المشرف</b>${s.sigSup ? `<img src="${s.sigSup}">` : '<div class="muted small">لا يوجد</div>'}<button class="btn xs" onclick="setSig('sigSup')">${s.sigSup ? 'تغيير' : 'رسم التوقيع'}</button></div>
    <div class="sigbox"><b>توقيع مدير المجمع</b>${s.sigDir ? `<img src="${s.sigDir}">` : '<div class="muted small">لا يوجد</div>'}<button class="btn xs" onclick="setSig('sigDir')">${s.sigDir ? 'تغيير' : 'رسم التوقيع'}</button></div></div>
    <div class="checks"><label class="ck"><input type="checkbox" ${s.autoSign ? 'checked' : ''} onchange="setS('autoSign',this.checked)"> إدراج توقيعي تلقائيًا في كل المستندات</label><label class="ck"><input type="checkbox" ${s.autoSignDir ? 'checked' : ''} onchange="setS('autoSignDir',this.checked)"> إدراج توقيع المدير تلقائيًا</label></div></div>
  <div class="card"><h3>🔒 الخصوصية والتنبيهات</h3>${usersOn() ? '<p class="muted small">الدخول يتم باسم كل مستخدم ورمزه (من «المستخدمون والصلاحيات»).</p>' : `<div class="acts"><button class="btn sm" onclick="setPin()">${s.pinHash ? 'تغيير / إلغاء رمز الدخول' : 'تفعيل رمز دخول للتطبيق'}</button>${s.pinHash ? '<span class="tag">القفل مفعّل</span>' : ''}</div><p class="muted small">أو أضف مستخدمين بأسمائهم ورموزهم من بطاقة «المستخدمون والصلاحيات».</p>`}
    <div class="fld sm" style="margin-top:.6rem;max-width:320px"><label>تنبيهي إذا لم يُزر المعلم منذ (يوم)</label><input type="number" value="${s.visitGap || 30}" onchange="setS('visitGap',+this.value)"></div></div>
  ${syncSettingsCard()}
  ${sourcesCard()}
  <div class="card"><h3>النسخ الاحتياطي والبيانات</h3><div class="acts"><button class="btn" onclick="backup()">💾 نسخة احتياطية كاملة</button><button class="btn ghost" onclick="restore()">♻️ استعادة نسخة</button><button class="btn ghost" onclick="exportAll()">📗 تصدير كل البيانات Excel</button><button class="btn ghost" onclick="loadDemo()">🧪 بيانات تجريبية</button><button class="btn danger" onclick="wipe()">🗑️ مسح كل البيانات</button></div>
  <div class="acts" style="margin-top:.5rem"><button class="btn sm ghost" onclick="checkUpdate(true)">⬆️ التحقق من التحديثات</button><span class="muted small">الإصدار: ${APP_VERSION}</span></div>
  <p class="muted small">البيانات محفوظة على هذا الجهاز داخل المتصفح. احرص على أخذ نسخة احتياطية دوريًا لنقلها إلى جهاز آخر.</p></div>`}`;
};
const setInp = (k, l) => `<div class="fld"><label>${l}</label><input value="${esc(S.settings[k] || '')}" onchange="setS('${k}',this.value)"></div>`;
function setS(k, v) { if (!LOCAL_KEYS.includes(k) && !need('settings')) return render(); S.settings[k] = v; if (!LOCAL_KEYS.includes(k)) { S.settings._at = new Date().toISOString(); audit('تعديل', 'إعدادات', SETTING_LABELS[k] || k, typeof v === 'string' && !/^data:/.test(v) && k !== 'pinHash' ? v : ''); } persist(); applyBrand(); }
async function setLogo(k) { if (!need('settings')) return; const [f] = await pickFile('image/*'); if (!f) return; S.settings[k] = await compressImage(f, 500, 0.9); S.settings._at = new Date().toISOString(); audit('تعديل', 'إعدادات', SETTING_LABELS[k]); persist(); render(); }
function backup() { downloadBlob(new Blob([JSON.stringify(S)], { type: 'application/json' }), `نسخة احتياطية - المتابعة الإشرافية ${todayISO()}.json`); audit('تصدير', 'بيانات', 'نسخة احتياطية كاملة'); persist(); toast('تم حفظ النسخة الاحتياطية'); }
async function restore() { if (!need('settings')) return; const [f] = await pickFile('.json'); if (!f) return; try { const j = JSON.parse(await readAsText(f)); if (!j.settings || !j.records) throw 0; if (!(await confirmBox('ستُستبدل البيانات الحالية بالنسخة. متابعة؟'))) return; const keepAudit = S.audit || []; S = j; S.settings = Object.assign(DEFAULT_SETTINGS(), j.settings); S.audit = mergeArr(j.audit, keepAudit); audit('استعادة', 'بيانات', f.name); persist(); render(); toast('تمت الاستعادة'); } catch (e) { toast('ملف غير صالح'); } }
async function wipe() { if (!need('settings')) return; if (!(await confirmBox('سيتم حذف كل البيانات نهائيًا. هل أخذت نسخة احتياطية؟', 'متابعة')) || !(await confirmBox('تأكيد نهائي: مسح كل البيانات؟', 'مسح'))) return; const st = S.settings; const au = S.audit || []; S = { settings: st, teachers: [], circles: [], students: [], records: [], recipients: [], audit: au }; audit('مسح', 'بيانات', 'مسح كل البيانات'); persist(); render(); }
