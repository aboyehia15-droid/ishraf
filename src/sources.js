/* ===================== مصادر البيانات المرتبطة (أكثر من رابط/منصة) ===================== */
const SRC_TYPES = {
  halaqat: { l: 'منصة متابعة الحلقات (رابط الخادم /exec)', ic: '🕌' },
  gsheet: { l: 'جدول Google Sheets منشور (CSV)', ic: '📗' },
  json: { l: 'رابط JSON (أي منصة)', ic: '🧩' },
  csv: { l: 'رابط ملف CSV', ic: '📄' }
};
const KIND_NAMES = { teachers: 'المعلمون', circles: 'الحلقات', students: 'الطلاب ومستوياتهم' };
const srcList = () => (S.settings.sources = S.settings.sources || []);
function migrateHalaqat() { if (S.settings.halaqatUrl && !srcList().some(x => x.url === S.settings.halaqatUrl)) { srcList().push({ id: uid(), name: 'منصة متابعة الحلقات الصباحية', type: 'halaqat', url: S.settings.halaqatUrl, kinds: ['teachers', 'circles', 'students'], auto: true, maps: {} }); } }

/* جلب البيانات من المصدر → جداول */
async function fetchSourceSheets(src) {
  const tryUrls = src.type === 'halaqat' ? [src.url, src.url + (src.url.includes('?') ? '&' : '?') + 'action=getAll', src.url + (src.url.includes('?') ? '&' : '?') + 'action=export'] : [src.url];
  let lastErr = null;
  for (const u of tryUrls) {
    try {
      const r = await fetch(u); if (!r.ok) throw new Error('HTTP ' + r.status); const txt = (await r.text()).replace(/^﻿/, '');
      if (/^\s*[\[{]/.test(txt)) { const sh = jsonToSheets(JSON.parse(txt)).filter(s => s.rows.length > 1); if (sh.length) return sh; lastErr = new Error('لا توجد جداول في البيانات'); continue; }
      if (/^\s*</.test(txt)) { lastErr = new Error('الرابط يعيد صفحة وليس بيانات — تأكد أنه منشور بصيغة CSV أو JSON'); continue; }
      const rows = parseCSV(txt); if (rows.length > 1) return [{ name: src.name, rows }];
    } catch (e) { lastErr = e; }
  }
  throw lastErr || new Error('تعذر الجلب');
}
/* اختيار الجدول الأنسب لكل نوع ومطابقة أعمدته */
function pickSheetFor(kind, sheets, saved) {
  let best = null;
  sheets.forEach((s, si) => {
    const h = findHeader(s.rows, r => { const m = autoMap(kind, r.map(String)); return m.name != null ? Object.keys(m).length + 3 : 0; }); if (!h) return;
    let sc = h.sc + (kind === 'students' && /طلاب|طالب|student/i.test(s.name) ? 4 : 0) + (kind === 'teachers' && /معلم|teacher/i.test(s.name) ? 4 : 0) + (kind === 'circles' && /حلق|class|circle/i.test(s.name) ? 4 : 0);
    if (saved && saved.sheet && saved.sheet === s.name) sc += 50;
    if (!best || sc > best.sc) best = { s, si, hr: h.i, sc };
  });
  if (!best) return null;
  const head = best.s.rows[best.hr].map(String); let map = autoMap(kind, head);
  if (saved && saved.cols) { map = {}; Object.entries(saved.cols).forEach(([k, hn]) => { const i = head.findIndex(h => norm(h) === norm(hn)); if (i >= 0) map[k] = i; }); }
  return { sheet: best.s, head, rows: best.s.rows.slice(best.hr + 1), map };
}
async function syncSource(id, silent) {
  const src = srcList().find(x => x.id === id); if (!src) return;
  if (!silent) toast('جارٍ الجلب من «' + src.name + '»…');
  try {
    const sheets = await fetchSourceSheets(src); const res = []; let total = 0;
    for (const kind of ['circles', 'teachers', 'students'].filter(k => (src.kinds || []).includes(k))) {
      const p = pickSheetFor(kind, sheets, (src.maps || {})[kind]); if (!p || p.map.name == null) { res.push(`${KIND_NAMES[kind]}: لم يُعثر عليها`); continue; }
      const { add, up } = peopleApply(kind, p.rows, p.map, { upd: true, mk: src.mk !== false }); total += add + up;
      res.push(`${KIND_NAMES[kind]}: ${add} جديد، ${up} محدث`);
    }
    src.last = new Date().toISOString(); src.lastResult = res.join(' — '); src.err = '';
    audit('استيراد', 'مصدر بيانات', src.name, src.lastResult); persist(); if (!ED) render();
    if (!silent || total) toast(`«${src.name}»: ${src.lastResult}`, 5000);
  } catch (e) { src.err = e.message; src.lastTry = new Date().toISOString(); persist(); if (!silent) toast(`تعذر الجلب من «${src.name}»: ${e.message}`, 5000); if (!ED) render(); }
}
async function syncAllSources(silent) { for (const s of srcList()) await syncSource(s.id, silent); }
function autoSyncSources() {
  if (!can('import')) return; migrateHalaqat();
  srcList().filter(s => s.auto && (!s.last || Date.now() - Date.parse(s.last) > 6 * 3600e3)).forEach((s, i) => setTimeout(() => syncSource(s.id, true), 8000 + i * 3000));
}

/* بطاقة الإعدادات */
function sourcesCard() {
  migrateHalaqat(); const L = srcList();
  return `<div class="card"><div class="card-h"><h3>🔗 مصادر البيانات المرتبطة (معلمون، حلقات، طلاب ومستوياتهم)</h3>${L.length > 1 ? `<button class="btn sm ghost" onclick="syncAllSources()">🔄 تحديث من الكل</button>` : ''}<button class="btn sm" onclick="sourceForm()">＋ إضافة مصدر</button></div>
  <p class="muted small">اربط أي عدد من المنصات والروابط: منصة متابعة الحلقات، وجداول Google Sheets، وأي رابط JSON أو CSV. لكل مصدر تحدد ما يُؤخذ منه، فيُضاف الجديد ويُحدَّث الموجود (المستوى والمحفوظ والحلقة…) دون حذف شيء. ومن يتكرر في أكثر من مصدر يُدمج في سجل واحد بالاسم أو رقم الهوية.</p>
  ${L.length ? `<div class="tblwrap"><table class="ltbl"><thead><tr><th>المصدر</th><th>يُؤخذ منه</th><th>آخر تحديث</th><th></th></tr></thead><tbody>${L.map(s => `<tr><td>${SRC_TYPES[s.type]?.ic || '🔗'} <b>${esc(s.name)}</b><div class="muted small" dir="ltr" style="text-align:right;max-width:260px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(s.url)}</div></td>
    <td>${(s.kinds || []).map(k => `<span class="tag">${KIND_NAMES[k]}</span>`).join(' ')}${s.auto ? '<div class="muted small">🔄 تلقائي</div>' : ''}</td>
    <td class="small">${s.last ? new Date(s.last).toLocaleString('ar-SA') + '<div class="muted">' + esc(s.lastResult || '') + '</div>' : '—'}${s.err ? `<div style="color:#c0392b">⚠️ ${esc(s.err)}</div>` : ''}</td>
    <td class="nowrap"><button class="btn xs" onclick="syncSource('${s.id}')">🔄 تحديث الآن</button><button class="btn xs ghost" onclick="sourceMap('${s.id}')">مطابقة الأعمدة</button><button class="btn xs ghost" onclick="sourceForm('${s.id}')">✎</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">لا توجد مصادر مرتبطة بعد.</p>'}</div>`;
}
function sourceForm(id) {
  if (!need('import')) return;
  const s = id ? srcList().find(x => x.id === id) : { type: 'gsheet', kinds: ['students'], auto: true, mk: true };
  modal(`<h3>${id ? 'تعديل مصدر' : 'إضافة مصدر بيانات'}</h3>
  <div class="fgrid"><div class="fld"><label>اسم المصدر *</label><input id="sfN" value="${esc(s.name || '')}" placeholder="مثل: منصة الحلقات الصباحية"></div>
  <div class="fld"><label>النوع</label><select id="sfT" onchange="$('#sfHelp').innerHTML=SRC_HELP[this.value]">${Object.entries(SRC_TYPES).map(([k, v]) => `<option value="${k}" ${s.type === k ? 'selected' : ''}>${v.ic} ${v.l}</option>`).join('')}</select></div>
  <div class="fld wide"><label>الرابط *</label><input id="sfU" dir="ltr" value="${esc(s.url || '')}" placeholder="https://..."></div></div>
  <p id="sfHelp" class="muted small">${SRC_HELP[s.type]}</p>
  <div class="fld"><label>ماذا يُؤخذ من هذا المصدر؟</label><div class="checks">${Object.entries(KIND_NAMES).map(([k, l]) => `<label class="ck"><input type="checkbox" name="sfK" value="${k}" ${(s.kinds || []).includes(k) ? 'checked' : ''}> ${l}</label>`).join('')}</div></div>
  <div class="checks" style="margin-top:.5rem"><label class="ck"><input type="checkbox" id="sfA" ${s.auto ? 'checked' : ''}> تحديث تلقائي عند فتح التطبيق (مرة كل 6 ساعات)</label><label class="ck"><input type="checkbox" id="sfM" ${s.mk !== false ? 'checked' : ''}> إنشاء الحلقات والمعلمين غير الموجودين تلقائيًا</label></div>
  <div id="sfOut"></div>
  <div class="mbtns"><button class="btn" onclick="saveSource('${id || ''}')">حفظ</button><button class="btn ghost" onclick="testSource()">🧪 اختبار الرابط</button>${id ? `<button class="btn danger" onclick="delSource('${id}')">حذف</button>` : ''}<button class="btn ghost" onclick="closeModal()">إلغاء</button></div>`, true);
}
const SRC_HELP = {
  halaqat: 'رابط خادم منصة متابعة الحلقات (Apps Script) الذي ينتهي بـ /exec. يُجلب منه المعلمون والحلقات والطلاب ومستوياتهم إن كان الخادم يتيحها.',
  gsheet: 'في Google Sheets: ملف ← مشاركة ← النشر على الويب ← اختر الورقة وصيغة «قيم مفصولة بفواصل (CSV)» ← نشر، ثم انسخ الرابط. لكل ورقة رابط، فأضف مصدرًا لكل ورقة (المعلمون، الطلاب…).',
  json: 'أي رابط يعيد بيانات JSON (قائمة طلاب أو معلمين). يتعرف التطبيق على الجداول بداخله تلقائيًا.',
  csv: 'رابط مباشر لملف CSV على الإنترنت.'
};
function readSourceForm() { return { name: $('#sfN').value.trim(), type: $('#sfT').value, url: $('#sfU').value.trim(), kinds: $$('input[name=sfK]:checked').map(i => i.value), auto: $('#sfA').checked, mk: $('#sfM').checked }; }
async function testSource() {
  const s = readSourceForm(); if (!s.url) return toast('أدخل الرابط'); $('#sfOut').innerHTML = '<p class="muted">جارٍ الاختبار…</p>';
  try { const sh = await fetchSourceSheets(s); $('#sfOut').innerHTML = `<div class="hintbar">✅ يعمل. الجداول المكتشفة:<br>${sh.map(x => `• ${esc(x.name)} — ${x.rows.length - 1} صف — ${['students', 'teachers', 'circles'].filter(k => pickSheetFor(k, [x])?.map.name != null).map(k => KIND_NAMES[k]).join('، ') || 'لم يُتعرف على نوعه'}`).join('<br>')}</div>`; }
  catch (e) { $('#sfOut').innerHTML = `<div class="hintbar" style="background:#fdecea;border-color:#f3b3ac">⚠️ ${esc(e.message)}</div>`; }
}
function saveSource(id) {
  const s = readSourceForm(); if (!s.name || !s.url) return toast('الاسم والرابط مطلوبان'); if (!s.kinds.length) return toast('اختر ما يُؤخذ من المصدر');
  if (id) Object.assign(srcList().find(x => x.id === id), s); else srcList().push(Object.assign({ id: uid(), maps: {} }, s));
  S.settings._at = new Date().toISOString(); audit(id ? 'تعديل' : 'إضافة', 'مصدر بيانات', s.name, s.url); persist(); closeModal(); render();
  if (!id) setTimeout(() => syncSource(srcList()[srcList().length - 1].id), 300);
}
async function delSource(id) { if (!(await confirmBox('حذف هذا المصدر؟ (لا تُحذف البيانات المستوردة منه)', 'حذف'))) return; const s = srcList().find(x => x.id === id); audit('حذف', 'مصدر بيانات', s?.name || ''); S.settings.sources = srcList().filter(x => x.id !== id); S.settings._at = new Date().toISOString(); persist(); closeModal(); render(); }

/* مطابقة الأعمدة لكل نوع وحفظها للمصدر */
let SMAP = null;
async function sourceMap(id) {
  const src = srcList().find(x => x.id === id); toast('جارٍ قراءة المصدر…');
  try { const sheets = await fetchSourceSheets(src); SMAP = { src, sheets, kind: (src.kinds || ['students'])[0] }; drawSourceMap(); } catch (e) { toast('تعذر الجلب: ' + e.message, 4000); }
}
function drawSourceMap() {
  const { src, sheets, kind } = SMAP; const saved = (src.maps || {})[kind]; const p = pickSheetFor(kind, sheets, saved);
  const head = p ? p.head : []; const map = p ? p.map : {};
  modal(`<h3>مطابقة أعمدة «${esc(src.name)}»</h3>
  <div class="checks">${(src.kinds || []).map(k => `<label class="ck"><input type="radio" name="smk" ${k === kind ? 'checked' : ''} onchange="SMAP.kind='${k}';drawSourceMap()"> ${KIND_NAMES[k]}</label>`).join('')}</div>
  ${p ? `<p class="muted small">الجدول: <b>${esc(p.sheet.name)}</b> — ${p.rows.length} صف. اختر لكل حقل العمود المقابل، والأعمدة الأخرى تُتجاهل.</p>
  <div class="fgrid">${Object.entries(FIELD_LABELS[kind]).map(([k, l]) => `<div class="fld sm"><label>${l}</label><select data-smf="${k}"><option value="">— لا يوجد —</option>${head.map((h, i) => `<option value="${esc(h)}" ${map[k] === i ? 'selected' : ''}>${esc(h)}</option>`).join('')}</select></div>`).join('')}</div>
  <p class="muted small">معاينة:</p><div class="tblwrap"><table class="ltbl"><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr>${p.rows.slice(0, 4).map(r => `<tr>${head.map((_, i) => `<td>${esc(r[i] ?? '')}</td>`).join('')}</tr>`).join('')}</table></div>`
  : '<p>لم يُعثر على جدول يناسب هذا النوع في المصدر.</p>'}
  <div class="mbtns">${p ? `<button class="btn" onclick="saveSourceMap()">حفظ المطابقة</button>` : ''}<button class="btn ghost" onclick="closeModal()">إغلاق</button></div>`, true);
}
function saveSourceMap() {
  const { src, kind } = SMAP; const p = pickSheetFor(kind, SMAP.sheets, (src.maps || {})[kind]);
  src.maps = src.maps || {}; src.maps[kind] = { sheet: p.sheet.name, cols: Object.fromEntries($$('[data-smf]').filter(s => s.value).map(s => [s.dataset.smf, s.value])) };
  if (!src.maps[kind].cols.name) return toast('حقل الاسم مطلوب');
  S.settings._at = new Date().toISOString(); persist(); toast('تم حفظ المطابقة'); closeModal(); syncSource(src.id);
}
