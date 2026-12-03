/* ===================== إضافات: بنك العبارات + التوليد التلقائي ===================== */
const PHRASES = {
  strengths: ['إتقان التلاوة وسلامة مخارج الحروف', 'حسن التعامل مع الطلاب والرفق بهم', 'ضبط الحلقة بأسلوب إيجابي', 'التزام بوقت الحلقة بداية ونهاية', 'تنويع أساليب التسميع والتصحيح', 'تحفيز الطلاب ولوحة تميّز فعالة', 'دقة تحديث منصة المتابعة', 'متابعة المراجعة القريبة والبعيدة', 'توظيف الوسائل التعليمية المناسبة', 'تواصل منتظم مع أولياء الأمور', 'ربط التلاوة بالمعاني والتدبر', 'مراعاة الفروق الفردية بين الطلاب', 'خطة واضحة للحلقة موزعة زمنيًا'],
  improve: ['تقسيم وقت الحلقة إلى فترات أقصر متنوعة', 'تحديث منصة المتابعة يوميًا', 'تصحيح الأخطاء الخفية في حينها', 'إعداد خطة فردية لكل طالب حسب مستواه', 'زيادة نصيب المراجعة البعيدة', 'تفعيل التسميع الثنائي لاستثمار الوقت', 'متابعة الطلاب المتغيبين والتواصل مع أسرهم', 'تنويع أساليب التحفيز', 'إجراء اختبار شهري وتحليل نتائجه', 'تحسين تنظيم مكان الحلقة وجلسة الطلاب', 'الاهتمام بالتلقين الجماعي للصغار', 'إشراك أولياء الأمور في المراجعة المنزلية']
};
function phraseBank(k) {
  const list = PHRASES[k]; if (!list) return '';
  return `<details class="pbank"><summary>📚 بنك العبارات</summary><div class="chips">${list.map(c => `<span class="chip" data-chip="${k}">${esc(c)}</span>`).join('')}</div></details>`;
}
function addDays(iso, n) { const d = new Date((iso || todayISO()) + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }
async function genFromRating() {
  const rec = ED.rec; const d = rec.data; const t = TPL[rec.tpl];
  const rf = t.secs.flatMap(s => s.f).find(f => f.t === 'rating'); const v = rf && d[rf.k];
  if (!v || !v.snap || !Object.keys(v.scores).length) return toast('قيّم المعايير أولًا ثم اضغط التوليد', 3500);
  const mx = scaleMax(v.scale); const lows = SCALES[v.scale].levels.map(l => l.v).sort((a, b) => a - b); const lowCut = v.scale === 'ynp' ? 1 : 2;
  const str = [], imp = [];
  v.snap.forEach((dm, di) => { if (v.pick && !v.pick.includes(di)) return; dm.items.forEach((it, ii) => { const s = v.scores[`${di}-${ii}`]; if (s === 'na' || s == null) return; const ev = (v.ev[`${di}-${ii}`] || '').trim(); if (s === mx) str.push(it + (ev ? ` (${ev})` : '')); else if (s <= lowCut) imp.push({ it, ev, s }); }); });
  const has = (k, x) => (d[k] || '').includes(x);
  if (str.length && t.secs.some(s => s.f.some(f => f.k === 'strengths'))) d.strengths = [d.strengths, ...str.filter(x => !has('strengths', x)).map(x => '• ' + x)].filter(Boolean).join('\n');
  if (imp.length && t.secs.some(s => s.f.some(f => f.k === 'improve'))) d.improve = [d.improve, ...imp.filter(x => !has('improve', x.it)).map(x => '• ' + x.it + (x.ev ? ` (${x.ev})` : ''))].filter(Boolean).join('\n');
  const rk = t.secs.flatMap(s => s.f).find(f => f.t === 'recs');
  let added = 0;
  if (rk && imp.length && await confirmBox(`أُضيفت ${str.length} نقطة قوة و${imp.length} جانب تحسين.\nهل تريد إنشاء توصية متابعة لكل جانب تحسين (موعدها بعد أسبوعين)؟`, 'نعم، أنشئ التوصيات')) {
    d[rk.k] = d[rk.k] || [];
    imp.forEach(x => { if (!d[rk.k].some(r => (r.text || '').includes(x.it))) { d[rk.k].push({ id: uid(), text: 'العمل على: ' + x.it, owner: tName(d.teacher), due: addDays(d.date, 14), status: 'جديدة' }); added++; } });
  }
  ED.dirty = true; renderEditor(); toast(`تم التوليد: ${str.length} قوة، ${imp.length} تحسين${added ? '، ' + added + ' توصية' : ''}`, 3500);
  const res = ratingResult(v); if (res?.pct != null && res.pct < 65) setTimeout(() => toast('⚠️ النتيجة أقل من 65% — يُقترح إعداد خطة علاجية ومتابعة لاحقة قريبة', 5000), 3600);
}

/* ===================== التوقيع الإلكتروني ===================== */
function signPad(title) {
  return new Promise(res => {
    const d = $('#dlg');
    d.innerHTML = `<div class="mbox"><h3 style="margin:0 0 .5rem">✍️ ${esc(title)}</h3><p class="muted small">وقّع بإصبعك أو بالفأرة داخل المربع</p><canvas id="sigc" width="600" height="220" style="width:100%;border:2px dashed #b8c9c4;border-radius:10px;background:#fff;touch-action:none"></canvas>
    <div class="mbtns"><button class="btn" id="sgOk">اعتماد التوقيع</button><button class="btn ghost" id="sgClr">مسح</button><button class="btn ghost" id="sgNo">إلغاء</button></div></div>`;
    d.classList.add('show');
    const c = $('#sigc'), x = c.getContext('2d'); x.lineWidth = 3.2; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#0b2a6b';
    let draw = false, any = false; const pos = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height]; };
    c.onpointerdown = e => { draw = true; any = true; c.setPointerCapture(e.pointerId); x.beginPath(); x.moveTo(...pos(e)); };
    c.onpointermove = e => { if (!draw) return; x.lineTo(...pos(e)); x.stroke(); };
    c.onpointerup = c.onpointercancel = () => draw = false;
    const done = v => { d.classList.remove('show'); res(v); };
    $('#sgClr').onclick = () => { x.clearRect(0, 0, c.width, c.height); any = false; };
    $('#sgNo').onclick = () => done(null);
    $('#sgOk').onclick = () => {
      if (!any) return done(null);
      const im = x.getImageData(0, 0, c.width, c.height).data; let minX = c.width, minY = c.height, maxX = 0, maxY = 0;
      for (let yy = 0; yy < c.height; yy++) for (let xx = 0; xx < c.width; xx++) if (im[(yy * c.width + xx) * 4 + 3] > 10) { if (xx < minX) minX = xx; if (xx > maxX) maxX = xx; if (yy < minY) minY = yy; if (yy > maxY) maxY = yy; }
      const w = maxX - minX + 12, h = maxY - minY + 12; const o = document.createElement('canvas'); o.width = w; o.height = h; const ox = o.getContext('2d'); ox.fillStyle = '#fff'; ox.fillRect(0, 0, w, h); ox.drawImage(c, minX - 6, minY - 6, w, h, 0, 0, w, h);
      done(o.toDataURL('image/png'));
    };
  });
}
function sigFor(role, rec) {
  if (rec?.signs?.[role]) return rec.signs[role];
  if (role.startsWith('المشرف') && S.settings.autoSign) { const u = UOBJ(rec?.createdBy) || CUR; if (u?.sig) return u.sig; if (S.settings.sigSup) return S.settings.sigSup; }
  if (role.startsWith('مدير') && S.settings.autoSignDir && S.settings.sigDir) return S.settings.sigDir;
  return null;
}
function signsEditor() {
  const rec = ED.rec; const t = TPL[rec.tpl]; if (!t.sign?.length) return '';
  return `<section class="fsec"><h4>✍️ التوقيعات الإلكترونية</h4><div class="sigrow">${t.sign.map(r => { const s = sigFor(r, rec); return `<div class="sigbox"><b>${esc(r)}</b>${s ? `<img src="${s}">` : '<div class="muted small">لا يوجد توقيع</div>'}<div class="acts"><button type="button" class="btn xs" onclick="doSign('${esc(r)}')">${s ? 'إعادة التوقيع' : 'توقيع'}</button>${rec.signs?.[r] ? `<button type="button" class="btn xs ghost" onclick="delete ED.rec.signs['${esc(r)}'];ED.dirty=true;renderEditor()">حذف</button>` : ''}</div></div>`; }).join('')}</div>
  <p class="muted small">يمكن للمعلم التوقيع على جوالك مباشرة بعد الزيارة. توقيعك وتوقيع المدير يُدرجان تلقائيًا إن فعّلت ذلك من الإعدادات.</p></section>`;
}
async function doSign(role) { const s = await signPad('توقيع: ' + role + (role.startsWith('المعلم') && ED.rec.data.teacher ? ' — ' + tName(ED.rec.data.teacher) : '')); if (!s) return; ED.rec.signs = ED.rec.signs || {}; ED.rec.signs[role] = s; ED.rec.signedAt = ED.rec.signedAt || {}; ED.rec.signedAt[role] = new Date().toISOString(); ED.dirty = true; renderEditor(); toast('تم التوقيع'); }
async function setSig(k) { if (!need('settings')) return; const s = await signPad(k === 'sigSup' ? 'توقيع المشرف' : 'توقيع مدير المجمع'); if (!s) return; audit('تعديل', 'إعدادات', SETTING_LABELS[k]); S.settings._at = new Date().toISOString(); S.settings[k] = s; persist(); render(); }

/* ===================== أجندة الأسبوع ===================== */
function agendaItems() {
  const today = todayISO(), wk = addDays(today, 7); const items = [];
  REC().filter(r => r.tpl === '1-2').forEach(r => (r.data.rows || []).forEach(row => {
    if (row.st === 'مجدولة' && row.date && row.date <= wk) {
      const done = REC().some(v => v.tpl === '3-1' && v.data.circle === row.circle && recDate(v) >= row.date);
      if (!done) items.push({ k: row.date < today ? 'late' : row.date === today ? 'today' : 'soon', d: row.date, t: `زيارة ${row.type || ''} — ${cName(row.circle) || tName(row.teacher)}`, act: `newRecord('3-1',{circle:'${row.circle || ''}',teacher:'${row.teacher || ''}',type:${JSON.stringify(row.type || '').replace(/"/g, '&quot;')}})`, btn: 'ابدأ الزيارة' });
    }
  }));
  REC().filter(r => r.tpl === '3-2' && r.data.nextDate && r.data.nextDate <= wk).forEach(r => {
    const done = REC().some(x => x.tpl === '3-3' && x.data.teacher === r.data.teacher && recDate(x) >= recDate(r));
    if (!done) items.push({ k: r.data.nextDate < today ? 'late' : r.data.nextDate === today ? 'today' : 'soon', d: r.data.nextDate, t: `متابعة لاحقة — ${tName(r.data.teacher)}`, act: `newRecord('3-3',{teacher:'${r.data.teacher}',ref:'${r.data.ref || ''}'})`, btn: 'متابعة لاحقة' });
  });
  S.teachers.forEach(t => {
    const vs = REC().filter(r => ['3-1', '2-1'].includes(r.tpl) && r.data.teacher === t.id).sort((a, b) => recDate(b).localeCompare(recDate(a)));
    const last = vs[0]; const sc = last && recScore(last);
    if (sc?.pct != null && sc.pct < 65 && !REC().some(x => x.tpl === '3-3' && x.data.teacher === t.id && recDate(x) >= recDate(last))) items.push({ k: 'late', d: recDate(last), t: `${t.name}: نتيجة ${round1(sc.pct)}% — يحتاج خطة علاجية ومتابعة`, act: `newRecord('3-3',{teacher:'${t.id}',ref:'${last.id}'})`, btn: 'خطة متابعة' });
    if (!last) items.push({ k: 'soon', d: '', t: `${t.name}: لم يُزر بعد`, act: `newRecord('3-1',{teacher:'${t.id}'})`, btn: 'زيارة' });
    else { const days = Math.round((new Date(today) - new Date(recDate(last))) / 864e5); if (days > (S.settings.visitGap || 30)) items.push({ k: 'soon', d: recDate(last), t: `${t.name}: آخر زيارة قبل ${days} يومًا`, act: `newRecord('3-1',{teacher:'${t.id}'})`, btn: 'زيارة' }); }
  });
  const od = allRecs().filter(x => isOverdue(x.r)).length; if (od) items.push({ k: 'late', d: '', t: `${od} توصية تجاوزت موعدها`, act: `go('recs',{rs:'متأخرة'})`, btn: 'عرض' });
  const ord = { late: 0, today: 1, soon: 2 };
  return items.sort((a, b) => ord[a.k] - ord[b.k] || (a.d || '9').localeCompare(b.d || '9'));
}
function agendaCard() {
  const it = agendaItems(); if (!it.length) return `<div class="card agenda"><h3>🗓️ مهامي هذا الأسبوع</h3><p class="muted">لا توجد مهام عاجلة — أحسنت 🌟</p></div>`;
  return `<div class="card agenda"><h3>🗓️ مهامي هذا الأسبوع <span class="muted small">(${it.length})</span></h3>${it.slice(0, 10).map(x => `<div class="ag ${x.k}"><span class="agd">${x.k === 'late' ? 'متأخر' : x.k === 'today' ? 'اليوم' : x.d ? fmtDate(x.d, false) : 'قريبًا'}</span><span class="agt">${esc(x.t)}</span><button class="btn xs" onclick="${x.act}">${x.btn}</button></div>`).join('')}${it.length > 10 ? `<p class="muted small">و${it.length - 10} مهام أخرى…</p>` : ''}</div>`;
}

/* ===================== التقرير الشهري للإدارة ===================== */
function reportMonthlyDlg() {
  const m = todayISO().slice(0, 7);
  modal(`<h3>🗓️ التقرير الشهري للإدارة</h3><div class="fld"><label>الشهر</label><input type="month" id="mm" value="${m}"></div><div class="mbtns"><button class="btn" onclick="const v=$('#mm').value;closeModal();reportMonthly(v)">إنشاء</button><button class="btn ghost" onclick="closeModal()">إلغاء</button></div>`);
}
function reportMonthly(ym) {
  const from = ym + '-01', to = ym + '-31'; const inM = r => recDate(r) >= from && recDate(r) <= to;
  const rs = REC().filter(inM); const vs = rs.filter(r => r.tpl === '3-1'); const sc = rs.map(recScore).filter(x => x?.pct != null);
  const recs = allRecs(); const opened = recs.filter(x => inM(x.rec)); const closed = recs.filter(x => x.r.doneDate && x.r.doneDate >= from && x.r.doneDate <= to);
  const label = new Date(from + 'T12:00:00').toLocaleDateString('ar-SA-u-ca-gregory', { month: 'long', year: 'numeric' });
  let hij = ''; try { hij = new Date(ym + '-15T12:00:00').toLocaleDateString('ar-SA-u-ca-islamic-umalqura', { month: 'long', year: 'numeric' }); } catch (e) { }
  const per = S.teachers.map(t => { const tr = rs.filter(r => r.data.teacher === t.id); const ts = tr.map(recScore).filter(x => x?.pct != null); return { t, v: tr.filter(r => r.tpl === '3-1').length, n: tr.length, avg: ts.length ? ts.reduce((a, b) => a + b.pct, 0) / ts.length : null, op: recs.filter(x => x.rec.data.teacher === t.id && x.r.status !== 'عولجت').length }; });
  const inits = rs.filter(r => r.tpl === '4-1'); const smp = rs.filter(r => ['S-1', 'S-2'].includes(r.tpl));
  const fs = freqLines(rs.map(r => r.data.strengths)).slice(0, 5), fi = freqLines(rs.map(r => r.data.improve)).slice(0, 5);
  const h = `<div class="doc-title">التقرير الشهري للمتابعة الإشرافية</div><div class="doc-sub">شهر ${esc(label)}${hij ? ' — ' + esc(hij) : ''}</div>
  <div class="kpis"><div><b>${vs.length}</b>زيارة إشرافية</div><div><b>${rs.length}</b>سجل وشاهد</div><div><b>${sc.length ? round1(sc.reduce((a, b) => a + b.pct, 0) / sc.length) + '%' : '—'}</b>متوسط النتائج</div><div><b>${opened.length}</b>توصية جديدة</div><div><b>${closed.length}</b>توصية عولجت</div><div><b>${inits.length}</b>مبادرة</div></div>
  <div class="dsec"><div class="dsec-t">المعلمون خلال الشهر</div><table class="dtbl"><thead><tr><th>المعلم</th><th>الزيارات</th><th>السجلات</th><th>متوسط النتيجة</th><th>التقدير</th><th>توصيات مفتوحة</th></tr></thead><tbody>${per.map(x => `<tr><td>${esc(x.t.name)}</td><td>${x.v}</td><td>${x.n}</td><td>${x.avg != null ? round1(x.avg) + '%' : '—'}</td><td>${x.avg != null ? gradeOf(x.avg).l : ''}</td><td>${x.op || '—'}</td></tr>`).join('') || '<tr><td colspan="6">—</td></tr>'}</tbody></table></div>
  ${fs.length || fi.length ? `<div class="dsec"><div class="dsec-t">أبرز الملاحظات المتكررة</div><table class="dtbl"><tr><th style="width:50%">أبرز نقاط القوة</th><th>أبرز جوانب التحسين</th></tr><tr><td>${fs.map(x => '• ' + esc(x.t)).join('<br>') || '—'}</td><td>${fi.map(x => '• ' + esc(x.t)).join('<br>') || '—'}</td></tr></table></div>` : ''}
  ${smp.length ? `<div class="dsec"><div class="dsec-t">سبر الطلاب</div><table class="dtbl"><tr><th>التاريخ</th><th>الحلقة</th><th>عدد الطلاب</th><th>المتوسط</th></tr>${smp.map(r => { const rows = [...(r.data.sample || []).map(x => x.score), ...(r.data.noor || []).map(noorScore)].filter(x => x != null); return `<tr><td>${fmtDate(recDate(r), false)}</td><td>${esc(cName(r.data.circle))}</td><td>${rows.length}</td><td>${rows.length ? round1(rows.reduce((a, b) => a + b, 0) / rows.length) + '%' : '—'}</td></tr>`; }).join('')}</table></div>` : ''}
  ${inits.length ? `<div class="dsec"><div class="dsec-t">المبادرات</div>${inits.map(r => `<div class="dblock"><b>${esc(r.data.name || '')}</b>: ${esc(r.data.problem || '')}</div>`).join('')}</div>` : ''}
  <div class="dsec"><div class="dsec-t">ملاحظات المشرف وخطة الشهر القادم</div><div class="dtext lines"></div></div>${signBlock(['المشرف', 'مدير المجمع'], {})}`;
  showReport({ title: 'التقرير الشهري ' + ym, body: h, text: `التقرير الشهري للمتابعة الإشرافية — ${label}\nالزيارات: ${vs.length}\nالسجلات: ${rs.length}\nمتوسط النتائج: ${sc.length ? round1(sc.reduce((a, b) => a + b.pct, 0) / sc.length) + '%' : '—'}\nتوصيات عولجت: ${closed.length}`, excel: () => [sheetRecords(rs)] });
}

/* ===================== قفل التطبيق برمز ===================== */
async function hashPin(p) { try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ishraf:' + p)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); } catch (e) { return 'p:' + p; } }
function lockScreen() {
  return new Promise(res => {
    const d = $('#lock'); d.innerHTML = `<div class="lockbox"><img src="${logoL()}" height="90"><h2>${esc(S.settings.appName)}</h2><p class="muted">أدخل رمز الدخول</p><input id="pinIn" type="password" inputmode="numeric" autocomplete="off" style="text-align:center;font-size:1.4rem;letter-spacing:.4em"><button class="btn big" id="pinGo" style="width:100%;margin-top:.6rem">دخول</button><p id="pinErr" class="small" style="color:#c0392b"></p></div>`;
    d.classList.add('show'); setTimeout(() => $('#pinIn').focus(), 100);
    const go = async () => { if (await hashPin($('#pinIn').value) === S.settings.pinHash) { d.classList.remove('show'); res(); } else { $('#pinErr').textContent = 'رمز غير صحيح'; $('#pinIn').value = ''; } };
    $('#pinGo').onclick = go; $('#pinIn').onkeydown = e => { if (e.key === 'Enter') go(); };
  });
}
async function setPin() {
  const p = await askText('اكتب رمز دخول جديد (4 أرقام أو أكثر)، أو اتركه فارغًا لإلغاء القفل:', ''); if (p == null) return;
  if (!p) { S.settings.pinHash = ''; persist(); render(); return toast('أُلغي القفل'); }
  if (p.length < 4) return toast('الرمز قصير');
  const p2 = await askText('أعد كتابة الرمز للتأكيد:', ''); if (p2 !== p) return toast('الرمزان غير متطابقين');
  S.settings.pinHash = await hashPin(p); persist(); render(); toast('تم تفعيل قفل التطبيق');
}

/* ===================== المزامنة السحابية (Google Drive عبر Apps Script) ===================== */
const SYNC_SCRIPT = `// خادم مزامنة «سجل المتابعة الإشرافية» — الإصدار 3 (الدخول باسم الدخول والرمز دون إظهار الأسماء)
const KEY = 'ضع-هنا-كلمة-سر-خاصة'; // كلمة سر المدير (احتياطية)
const FILE = 'ishraf-data.json';
function file_() { const it = DriveApp.getFilesByName(FILE); return it.hasNext() ? it.next() : DriveApp.createFile(FILE, '{}', 'application/json'); }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function read_() { return JSON.parse(file_().getBlob().getDataAsString() || '{}'); }
function users_(st) { return ((st.settings || {}).users || []).filter(function (u) { return u.active !== false; }); }
function nm_(x) { return String(x || '').trim().replace(/\\s+/g, ' ').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase(); }
function dg_(x) { return String(x || '').replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/\\D/g, '').replace(/^(00)?966/, '').replace(/^0/, ''); }
function auth_(p, st) {
  if (p.key && p.key === KEY) return true;
  if (p.uid && p.ph) { var u = users_(st).filter(function (x) { return x.id === p.uid; })[0]; return !!u && u.pinHash === p.ph; }
  return false;
}
function login_(p, st) {
  var c = CacheService.getScriptCache(), ck = 'f_' + nm_(p.login).slice(0, 40), n = +(c.get(ck) || 0);
  if (n >= 10) return out_({ ok: false, error: 'locked' });
  var n2 = nm_(p.login), d2 = dg_(p.login);
  var u = users_(st).filter(function (x) { return (x.login && nm_(x.login) === n2) || (d2.length >= 8 && x.phone && dg_(x.phone) === d2) || nm_(x.name) === n2; })[0];
  if (!u || u.pinHash !== p.ph) { c.put(ck, String(n + 1), 900); return out_({ ok: false, error: 'login' }); }
  c.remove(ck); return out_({ ok: true, uid: u.id, state: st });
}
function doGet(e) {
  var p = e.parameter, st = read_();
  if (p.status) return out_({ ok: true, v: 3, hasUsers: users_(st).length > 0 });
  if (p.login) return login_(p, st);
  if (!auth_(p, st)) return out_({ ok: false, error: 'key' });
  if (p.meta) { var f = file_(); return out_({ ok: true, at: f.getLastUpdated().toISOString(), size: f.getSize() }); }
  return out_({ ok: true, state: st });
}
function doPost(e) {
  var j = JSON.parse(e.postData.contents);
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var st = read_(); var first = !users_(st).length && j.key === KEY;
    if (!first && !auth_(j, st)) return out_({ ok: false, error: 'key' });
    file_().setContent(JSON.stringify(j.state)); return out_({ ok: true, at: new Date().toISOString() });
  } finally { lock.releaseLock(); }
}`;
let syncTimer = null, syncBusy = false;
function syncReady() { return !!(S.settings.syncUrl && (S.settings.syncKey || (CUR && AUTH.ph && AUTH.id === CUR.id))); }
function authQS() { return S.settings.syncKey ? 'key=' + encodeURIComponent(S.settings.syncKey) : 'uid=' + encodeURIComponent(AUTH.id) + '&ph=' + encodeURIComponent(AUTH.ph); }
function authBody() { return S.settings.syncKey ? { key: S.settings.syncKey } : { uid: AUTH.id, ph: AUTH.ph }; }
const syncGetUrl = () => S.settings.syncUrl + (S.settings.syncUrl.includes('?') ? '&' : '?') + authQS();
async function syncFetchRemote() { const r = await fetch(syncGetUrl()); const j = await r.json(); if (!j.ok) throw new Error(j.error === 'key' ? 'كلمة السر غير صحيحة' : 'فشل'); return j.state; }
function adoptState(st) { const keepCur = CUR?.id; S = Object.assign({ teachers: [], circles: [], students: [], records: [], recipients: [], deleted: {}, audit: [] }, st); if (keepCur) CUR = UOBJ(keepCur) || CUR; DB.set('state', S); }
async function syncPush(silent) {
  if (!syncReady() || syncBusy) return false; syncBusy = true; setSyncBadge('⏳');
  try {
    let remote = null; try { remote = await syncFetchRemote(); } catch (e) { if (/كلمة السر/.test(e.message)) throw e; }
    const merged = mergeStates(remote, S); merged.savedAt = new Date().toISOString();
    const r = await fetch(S.settings.syncUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign(authBody(), { state: merged })) });
    const j = await r.json(); if (!j.ok) throw new Error(j.error || 'فشل');
    merged.settings.lastSync = j.at; adoptState(merged); if (CUR && !S.settings.syncKey && CUR.pinHash !== AUTH.ph) { AUTH.ph = CUR.pinHash; DB.set('session', { id: CUR.id, at: Date.now(), ph: AUTH.ph }); } if (!ED && !$('#modal').classList.contains('show')) render();
    setSyncBadge('☁️✓'); if (!silent) toast('تمت المزامنة مع السحابة'); return true;
  } catch (e) { setSyncBadge('☁️✗'); if (!silent) toast('تعذرت المزامنة: ' + e.message, 4000); return false; } finally { syncBusy = false; }
}
async function syncPull(ask = true) {
  if (!syncReady()) return toast('أدخل رابط الخادم وكلمة السر أولًا');
  try {
    setSyncBadge('⏳'); const st = await syncFetchRemote();
    if (!st || !st.settings) { setSyncBadge('☁️'); return toast('لا توجد بيانات في السحابة بعد — استخدم «رفع»'); }
    adoptState(mergeStates(st, S)); setSyncBadge('☁️✓'); toast('تم جلب البيانات ودمجها');
    if (usersOn() && !CUR) await loginScreen(); afterLogin();
  } catch (e) { setSyncBadge('☁️✗'); toast('تعذر الجلب: ' + e.message, 4000); }
}
async function syncAutoPull() {
  if (!syncReady() || !S.settings.autoSync || syncBusy) return;
  try { const st = await syncFetchRemote(); if (st?.settings && (st.savedAt || '') > (S.settings.lastSync || '')) { adoptState(mergeStates(st, S)); S.settings.lastSync = st.savedAt; if (usersOn() && !CUR) { await loginScreen(); afterLogin(); } else if (!ED && !$('#modal').classList.contains('show')) { applyPermClasses(); render(); } } setSyncBadge('☁️✓'); }
  catch (e) { setSyncBadge('☁️✗'); }
}
function scheduleSync() { if (!syncReady() || !S.settings.autoSync) return; clearTimeout(syncTimer); syncTimer = setTimeout(() => syncPush(true), 4000); }
function setSyncBadge(t) { const b = $('#syncBadge'); if (b) { b.textContent = t; b.style.display = syncReady() ? '' : 'none'; } }
function copyScript() { try { navigator.clipboard.writeText(SYNC_SCRIPT).then(() => toast('تم نسخ كود الخادم')); } catch (e) { toast('انسخه يدويًا من المربع'); } }
function syncSettingsCard() {
  const s = S.settings;
  return `<div class="card"><h3>☁️ المزامنة السحابية بين الأجهزة (Google Drive)</h3>
  <p class="muted small">تحفظ كل البيانات في ملف داخل Google Drive الخاص بالمجمع، فتعمل على الجوال والكمبيوتر بنفس البيانات، وتبقى نسخة آمنة لو ضاع الجهاز.</p>
  <div class="fgrid"><div class="fld wide"><label>رابط خادم المزامنة (Apps Script /exec)</label><input dir="ltr" value="${esc(s.syncUrl || '')}" onchange="setS('syncUrl',this.value.trim());setSyncBadge('☁️')" placeholder="https://script.google.com/macros/s/.../exec"></div>
  <div class="fld"><label>كلمة السر (نفسها في الخادم)</label><input type="password" value="${esc(s.syncKey || '')}" onchange="setS('syncKey',this.value.trim())"></div>
  <label class="ck"><input type="checkbox" ${s.autoSync ? 'checked' : ''} onchange="setS('autoSync',this.checked)"> مزامنة تلقائية (رفع بعد كل حفظ وجلب عند الفتح)</label></div>
  <div class="acts" style="margin-top:.6rem"><button class="btn" onclick="syncPush()">🔄 مزامنة الآن</button>${syncReady() ? `<button class="btn wa" onclick="linkDevice()">📱 ربط جهاز آخر (جوال / لابتوب)</button>` : ''}<button class="btn ghost" onclick="syncPull()">⬇️ جلب ودمج من السحابة</button>${s.lastSync ? `<span class="muted small">آخر مزامنة: ${new Date(s.lastSync).toLocaleString('ar-SA')}</span>` : ''}</div>
  <details style="margin-top:.7rem"><summary><b>طريقة الإعداد (مرة واحدة — 3 دقائق)</b></summary><ol class="small"><li>من حساب المجمع على Google افتح <b>script.google.com</b> ← مشروع جديد.</li><li>الصق الكود التالي، وغيّر كلمة السر في السطر الثاني.</li><li>نشر ← نشر جديد ← النوع: تطبيق ويب ← التنفيذ باسم: <b>أنا</b> ← من يمكنه الوصول: <b>أي شخص</b> ← نشر، ثم وافق على الصلاحيات.</li><li>انسخ رابط تطبيق الويب (ينتهي بـ /exec) والصقه أعلاه مع كلمة السر، ثم اضغط «رفع إلى السحابة».</li><li>على الجهاز الآخر: أدخل الرابط وكلمة السر نفسيهما ثم «جلب من السحابة».</li></ol>
  <button class="btn sm ghost" onclick="copyScript()">📋 نسخ كود الخادم</button><textarea readonly rows="10" dir="ltr" style="font-family:monospace;font-size:.75rem;margin-top:.4rem">${esc(SYNC_SCRIPT)}</textarea></details></div>`;
}

/* ربط جهاز جديد بالبيانات نفسها */
function linkDevice() {
  const link = inviteLink();
  modal(`<h3>📱 ربط جهاز آخر بالبيانات نفسها</h3><p>افتح هذا الرابط على الجهاز الآخر (جوالك مثلًا)، ثم اكتب اسم الدخول والرمز، فتظهر كل البيانات.</p>
  <textarea id="lnkT" rows="4" dir="ltr" readonly>${esc(link)}</textarea>
  <div class="mbtns"><a class="btn wa" target="_blank" href="https://wa.me/?text=${encodeURIComponent('رابط ربط جهازي بتطبيق المتابعة الإشرافية:\n' + link)}">إرساله لنفسي بالواتساب</a><button class="btn ghost" onclick="try{navigator.clipboard.writeText($('#lnkT').value).then(()=>toast('تم النسخ'))}catch(e){}">📋 نسخ</button><button class="btn ghost" onclick="closeModal()">إغلاق</button></div>
  `);
}
function connectCard() {
  if (DEFAULT_SYNC_URL || syncReady() || S.records.length || S.teachers.length || (S.settings.users || []).length) return '';
  return `<div class="card" style="border-right:4px solid var(--acc)"><h3>☁️ هل بيانات المجمع موجودة على جهاز آخر؟</h3><p class="muted small">إن كنت تستخدم التطبيق على اللابتوب مثلًا، فاربط هذا الجهاز بالسحابة لتظهر البيانات نفسها هنا. <b>لا تُدخل اسمك من جديد.</b></p>
  <div class="fgrid"><div class="fld wide"><label>رابط خادم المزامنة (ينتهي بـ /exec)</label><input id="cnU" dir="ltr" placeholder="https://script.google.com/macros/s/.../exec"></div><div class="fld"><label>كلمة السر</label><input id="cnK" type="password"></div></div>
  <div class="acts" style="margin-top:.6rem"><button class="btn" onclick="connectNow()">🔗 ربط وجلب البيانات</button></div><p class="muted small">أو الأسهل: من الجهاز الأول افتح الإعدادات ← المزامنة ← «📱 ربط جهاز آخر» وأرسل الرابط لنفسك.</p></div>`;
}
async function connectNow() { const u = $('#cnU').value.trim(), k = $('#cnK').value.trim(); if (!u || !k) return toast('أدخل الرابط وكلمة السر'); S.settings.syncUrl = u; S.settings.syncKey = k; S.settings.autoSync = true; await DB.set('state', S); await syncPull(false); }
