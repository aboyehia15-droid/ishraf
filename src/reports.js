/* ===================== صفحة التقارير ===================== */
PAGES.reports = () => `<div class="ph"><h2>📊 التقارير</h2></div>
  <div class="card filters"><label>من</label><input type="date" value="${FIL.rf || ''}" onchange="FIL.rf=this.value"><label>إلى</label><input type="date" value="${FIL.rt || ''}" onchange="FIL.rt=this.value"><span class="muted small">يُطبَّق النطاق على التقارير (اتركه فارغًا للكل)</span></div>
  <div class="rgrid">
    ${rcard('📘', 'سجل المتابعة الإشرافية الكامل', 'غلاف + جدول البنود الخمسة وشواهدها ونسبة الاكتمال + جميع السجلات مرتبة حسب البنود — الملف الذي يُقدَّم للتقييم.', 'reportPortfolioDlg()')}
    ${rcard('🗓️', 'التقرير الشهري للإدارة', 'ملخص الشهر: الزيارات والنتائج والمعلمون والتوصيات والمبادرات وسبر الطلاب، جاهز للرفع لمدير المجمع.', 'reportMonthlyDlg()')}
    ${rcard('👤', 'تقرير معلم شامل', 'بيانات المعلم، تطور نتائجه، الزيارات، نقاط القوة والتحسين المتكررة، وحالة التوصيات.', `pickThen('teacher','reportTeacher')`)}
    ${rcard('🕌', 'تقرير حلقة', 'بيانات الحلقة وطلابها ومستوياتهم وآخر نتائج السبر والزيارات.', `pickThen('circle','reportCircle')`)}
    ${rcard('🧒', 'تقرير مستويات الطلاب', 'كشف الطلاب بمستوياتهم ومحفوظهم وآخر تقييم، لكل الحلقات أو حلقة محددة.', `pickThen('circle','reportStudents',true)`)}
    ${rcard('📌', 'تقرير متابعة التوصيات', 'كل التوصيات وحالتها وتواريخ معالجتها ونسبة الإنجاز.', 'reportRecs()')}
    ${rcard('📅', 'تقرير الزيارات المنفذة', 'جدول الزيارات المنفذة بأنواعها وأهدافها ونتائجها.', 'reportVisits()')}
    ${rcard('⚖️', 'مقارنة المعلمين (الاتساق)', 'مصفوفة نتائج المعلمين على المحاور نفسها والمتوسط والانحراف.', 'reportCompare()')}
    ${rcard('🗳️', 'نتائج استبانة رأي المعلمين', 'متوسط كل عبارة ونسبة الرضا عن الأداء الإشرافي.', 'reportSatisfaction()')}
    ${rcard('📈', 'التقرير الإحصائي العام', 'أرقام شاملة: المعلمون والحلقات والطلاب والسجلات والنتائج حسب البنود.', 'reportStats()')}
    ${rcard('📗', 'تصدير كل البيانات Excel', 'المعلمون، الحلقات، الطلاب، السجلات، التوصيات، درجات المعايير.', 'exportAll()')}
  </div>`;
const rcard = (i, t, d, on) => `<div class="card rcard" onclick="${on}"><span class="ri">${i}</span><b>${t}</b><p class="muted small">${d}</p></div>`;
const inRange = r => (!FIL.rf || recDate(r) >= FIL.rf) && (!FIL.rt || recDate(r) <= FIL.rt);
const rangeTxt = () => FIL.rf || FIL.rt ? `الفترة: ${FIL.rf ? fmtDate(FIL.rf, false) : 'البداية'} — ${FIL.rt ? fmtDate(FIL.rt, false) : 'الآن'}` : '';
function pickThen(kind, fn, allowAll) {
  const opts = kind === 'teacher' ? teacherOpts('') : circleOpts('');
  modal(`<h3>اختر ${kind === 'teacher' ? 'المعلم' : 'الحلقة'}</h3><select id="pk">${allowAll ? opts.replace(/— اختر .* —/, 'كل الحلقات') : opts}</select><div class="mbtns"><button class="btn" onclick="const v=$('#pk').value;${allowAll ? '' : "if(!v)return toast('اختر أولًا');"}closeModal();${fn}(v)">عرض التقرير</button><button class="btn ghost" onclick="closeModal()">إلغاء</button></div>`);
}
function showReport(o) { o.text = o.text || o.title; openPreview(o); }

/* ---------- السجل الكامل ---------- */
function reportPortfolioDlg() {
  modal(`<h3>📘 سجل المتابعة الإشرافية الكامل</h3><div class="fld"><label>البنود المضمنة</label><div class="checks">${[1, 2, 3, 4, 5, 0].map(b => `<label class="ck"><input type="checkbox" name="pb" value="${b}" ${b ? 'checked' : ''}> ${b ? 'البند ' + b + ': ' : ''}${BND_NAMES[b]}</label>`).join('')}</div></div>
  <div class="checks"><label class="ck"><input type="checkbox" id="pOnly" checked> المعتمد فقط (وإلا تُضمَّن المسودات)</label><label class="ck"><input type="checkbox" id="pImgs" checked> تضمين الصور والشواهد المرفقة</label><label class="ck"><input type="checkbox" id="pFull" checked> تضمين السجلات كاملة (وإلا فهرس فقط)</label></div>
  <div class="mbtns"><button class="btn" onclick="reportPortfolio({b:$$('input[name=pb]:checked').map(x=>+x.value),only:$('#pOnly').checked,imgs:$('#pImgs').checked,full:$('#pFull').checked});closeModal()">إنشاء</button><button class="btn ghost" onclick="closeModal()">إلغاء</button></div>`);
}
function reportPortfolio(o = { b: [1, 2, 3, 4, 5], only: false, imgs: true, full: true }) {
  const recs = S.records.filter(r => inRange(r) && (!o.only || r.status === 'معتمد') && o.b.includes(TPL[r.tpl].b)).sort((a, b) => TPL[a.tpl].b - TPL[b.tpl].b || a.tpl.localeCompare(b.tpl) || recDate(a).localeCompare(recDate(b)));
  const evs = BNOD.flatMap(b => b.ev); const covered = evs.filter(e => evCount(e).ok).length;
  let h = `<div class="cover"><div class="ct">سجل المتابعة الإشرافية</div><div class="cs">${esc(S.settings.orgLeft)}</div><div class="cs">${esc(S.settings.orgRight)}</div><div class="cs">العام الدراسي ${esc(S.settings.year)} ${esc(S.settings.term || '')}</div>${rangeTxt() ? `<div class="cs">${rangeTxt()}</div>` : ''}<div class="cs" style="margin-top:30px">المشرف: <b>${esc(S.settings.supervisor || '..............................')}</b></div>
  <div class="kpis" style="margin-top:30px"><div><b>${S.teachers.length}</b>معلم</div><div><b>${S.circles.length}</b>حلقة</div><div><b>${S.students.length}</b>طالب</div><div><b>${S.records.filter(r => r.tpl === '3-1').length}</b>زيارة</div><div><b>${recs.length}</b>سجل وشاهد</div><div><b>${Math.round(covered / evs.length * 100)}%</b>اكتمال الشواهد</div></div></div>
  <div class="pbreak"></div><div class="doc-title">بنود السجل وشواهده</div>
  <table class="dtbl"><thead><tr><th class="n">م</th><th style="width:22%">البند</th><th>الشواهد</th><th style="width:13%">عدد السجلات</th><th style="width:9%">الحالة</th></tr></thead><tbody>
  ${BNOD.map(b => `${b.ev.map((e, i) => { const c = evCount(e); return `<tr>${i === 0 ? `<td class="n" rowspan="${b.ev.length}"><b>${b.n}</b></td><td rowspan="${b.ev.length}"><b>${esc(b.title)}</b>${b.example ? `<div class="small">${esc(b.example)}</div>` : ''}</td>` : ''}<td>• ${esc(e.t)}</td><td style="text-align:center">${e.tpl[0] === '@recs' ? `${c.n} من ${c.of} عولجت` : c.n}</td><td style="text-align:center">${c.ok ? '✔ مستوفى' : '—'}</td></tr>`; }).join('')}`).join('')}
  </tbody></table>
  <div class="dlabel">فهرس السجلات</div><table class="dtbl"><thead><tr><th class="n">م</th><th>البند</th><th>النموذج</th><th>المعني</th><th>التاريخ</th><th>النتيجة</th></tr></thead><tbody>${recs.map((r, i) => { const sc = recScore(r); const d = r.data; return `<tr><td class="n">${i + 1}</td><td>${TPL[r.tpl].b || 'ط'}</td><td>${esc(TPL[r.tpl].title)}</td><td>${esc(tName(d.teacher) || cName(d.circle) || sName(d.student) || d.name || '')}</td><td>${fmtDate(recDate(r), false)}</td><td>${sc?.pct != null ? round1(sc.pct) + '% ' + sc.grade.l : ''}</td></tr>`; }).join('') || '<tr><td colspan="6">—</td></tr>'}</tbody></table>`;
  if (o.b.includes(1) && allRecs().length) h += `<div class="pbreak"></div>` + recsTableHTML(allRecs().filter(x => inRange(x.rec)), 'ما يثبت متابعة التوصيات حتى معالجتها (البند 1)');
  if (o.full) { let lastB = null; recs.forEach(r => { let body = recordDocBody(r); if (!o.imgs) body = body.replace(/<div class="dlabel">[^<]*<\/div><div class="dfiles">[\s\S]*?<\/div>/g, ''); const b = TPL[r.tpl].b; h += `<div class="pbreak"></div>` + (b !== lastB ? `<div class="dsec-t" style="font-size:15pt;text-align:center">البند ${b || '—'}: ${esc(BND_NAMES[b])}</div>` : '') + body; lastB = b; }); }
  showReport({ title: 'سجل المتابعة الإشرافية ' + (S.settings.supervisor || '') + ' ' + S.settings.year, body: h, text: `سجل المتابعة الإشرافية — ${S.settings.orgLeft}\nالعام ${S.settings.year}\nعدد السجلات: ${recs.length}\nاكتمال الشواهد: ${Math.round(covered / evs.length * 100)}%`, excel: () => [sheetRecords(recs), sheetRecs(), sheetMatrix()] });
}
function recsTableHTML(list, title) {
  const done = list.filter(x => x.r.status === 'عولجت').length;
  return `<div class="doc-title">${esc(title)}</div><div class="kpis"><div><b>${list.length}</b>توصية</div><div><b>${done}</b>عولجت</div><div><b>${list.filter(x => x.r.status === 'قيد التنفيذ').length}</b>قيد التنفيذ</div><div><b>${list.filter(x => isOverdue(x.r)).length}</b>متأخرة</div><div><b>${list.length ? Math.round(done / list.length * 100) : 0}%</b>نسبة المعالجة</div></div>
  <table class="dtbl"><thead><tr><th class="n">م</th><th>المعلم / الحلقة</th><th>الملاحظة / التوصية</th><th>المصدر والتاريخ</th><th>الاستحقاق</th><th>الحالة</th><th>تاريخ المعالجة والدليل</th></tr></thead><tbody>${list.map((x, i) => `<tr><td class="n">${i + 1}</td><td>${esc(tName(x.rec.data.teacher))}<br><span class="small">${esc(cName(x.rec.data.circle))}</span></td><td>${x.r.obs ? `<span class="small">${esc(x.r.obs)}</span><br>` : ''}${esc(x.r.text || '')}</td><td>${esc(TPL[x.rec.tpl].title)}<br><span class="small">${fmtDate(recDate(x.rec), false)}</span></td><td>${x.r.due ? fmtDate(x.r.due, false) : ''}</td><td><b>${esc(x.r.status || 'جديدة')}</b></td><td>${x.r.doneDate ? fmtDate(x.r.doneDate, false) : ''} ${esc(x.r.proof || '')}</td></tr>`).join('') || '<tr><td colspan="7">—</td></tr>'}</tbody></table>`;
}
function reportRecs() { const list = allRecs().filter(x => inRange(x.rec)); showReport({ title: 'تقرير متابعة التوصيات', body: recsTableHTML(list, 'تقرير متابعة التوصيات حتى المعالجة') + (rangeTxt() ? `<div class="small">${rangeTxt()}</div>` : ''), landscape: true, excel: () => [sheetRecs()] }); }

/* ---------- تقرير معلم ---------- */
function svgLine(points, w = 640, h = 170) {
  if (!points.length) return '';
  const px = i => 40 + (points.length === 1 ? (w - 60) / 2 : i * (w - 60) / (points.length - 1)); const py = v => h - 25 - v / 100 * (h - 45);
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${w}px;direction:ltr">${[0, 50, 100].map(v => `<line x1="35" x2="${w - 10}" y1="${py(v)}" y2="${py(v)}" stroke="#ddd"/><text x="30" y="${py(v) + 4}" font-size="10" text-anchor="end" fill="#888">${v}</text>`).join('')}
  <polyline fill="none" stroke="#0e6b5c" stroke-width="2.5" points="${points.map((p, i) => px(i) + ',' + py(p.v)).join(' ')}"/>${points.map((p, i) => `<circle cx="${px(i)}" cy="${py(p.v)}" r="4.5" fill="${gradeOf(p.v).c}"/><text x="${px(i)}" y="${py(p.v) - 9}" font-size="11" text-anchor="middle" font-weight="bold">${round1(p.v)}</text><text x="${px(i)}" y="${h - 8}" font-size="9.5" text-anchor="middle" fill="#555">${esc(p.l)}</text>`).join('')}</svg>`;
}
function freqLines(texts) { const m = {}; texts.forEach(t => splitLines(t).forEach(l => { const k = norm(l); m[k] = m[k] || { t: l, n: 0 }; m[k].n++; })); return Object.values(m).sort((a, b) => b.n - a.n).slice(0, 8); }
function reportTeacher(tid) {
  const t = T(tid); if (!t) return;
  const rs = S.records.filter(r => r.data.teacher === tid && inRange(r)).sort((a, b) => recDate(a).localeCompare(recDate(b)));
  const scored = rs.filter(r => recScore(r)?.pct != null);
  const recs = allRecs().filter(x => x.rec.data.teacher === tid && inRange(x.rec));
  const last = scored.filter(r => r.data.rating?.snap).slice(-1)[0];
  let h = `<div class="doc-title">تقرير المتابعة الإشرافية للمعلم</div>${rangeTxt() ? `<div class="doc-sub">${rangeTxt()}</div>` : ''}
  <table class="dtbl info"><tr><th>المعلم</th><td><b>${esc(t.name)}</b></td><th>الحلقات</th><td>${esc(circlesOfTeacher(tid).map(c => c.name + (c.ctype ? ' (' + c.ctype + ')' : '')).join('، '))}</td></tr>
  <tr><th>المؤهل</th><td>${esc(t.qual || '')}</td><th>الإجازة / السند</th><td>${esc(t.ijaza || '')}</td></tr><tr><th>الجوال</th><td>${esc(t.phone || '')}</td><th>تاريخ التعيين</th><td>${esc(t.hire || '')}</td></tr></table>
  <div class="kpis"><div><b>${rs.filter(r => r.tpl === '3-1').length}</b>زيارة</div><div><b>${rs.filter(r => r.tpl === '2-1').length}</b>تقييم</div><div><b>${scored.length ? round1(scored.reduce((a, r) => a + recScore(r).pct, 0) / scored.length) + '%' : '—'}</b>متوسط النتائج</div><div><b>${scored.length ? round1(recScore(scored[scored.length - 1]).pct) + '%' : '—'}</b>آخر نتيجة</div><div><b>${recs.filter(x => x.r.status === 'عولجت').length}/${recs.length}</b>توصيات عولجت</div></div>`;
  if (scored.length) h += `<div class="dsec"><div class="dsec-t">تطور النتائج</div>${svgLine(scored.map(r => ({ v: recScore(r).pct, l: recDate(r).slice(5) + ' ' + r.tpl })))}</div>`;
  if (last) { const res = ratingResult(last.data.rating); h += `<div class="dsec"><div class="dsec-t">نتائج المحاور في آخر تقييم (${fmtDate(recDate(last), false)})</div><table class="dtbl"><tr><th>المحور</th><th>النسبة</th><th style="width:45%">مؤشر</th></tr>${res.dom.filter(d => d.pct != null).map(d => `<tr><td>${esc(d.name)}</td><td>${round1(d.pct)}% — ${gradeOf(d.pct).l}</td><td><div style="background:#eee;height:12px;border-radius:6px"><div style="width:${d.pct}%;height:12px;border-radius:6px;background:${gradeOf(d.pct).c}"></div></div></td></tr>`).join('')}</table></div>`; }
  h += `<div class="dsec"><div class="dsec-t">سجلات المتابعة</div><table class="dtbl"><thead><tr><th class="n">م</th><th>التاريخ</th><th>النموذج</th><th>النوع / الهدف</th><th>النتيجة</th></tr></thead><tbody>${rs.map((r, i) => { const sc = recScore(r); return `<tr><td class="n">${i + 1}</td><td>${fmtDate(recDate(r), false)}</td><td>${esc(TPL[r.tpl].title)}</td><td>${esc(r.data.type || '')} ${esc((r.data.goal || '').split('\n')[0])}</td><td>${sc?.pct != null ? round1(sc.pct) + '% ' + sc.grade.l : ''}</td></tr>`; }).join('') || '<tr><td colspan="5">—</td></tr>'}</tbody></table></div>`;
  const fs = freqLines(rs.map(r => r.data.strengths)), fi = freqLines(rs.map(r => r.data.improve));
  if (fs.length || fi.length) h += `<div class="dsec"><div class="dsec-t">نقاط القوة وجوانب التحسين (مع عدد التكرار)</div><table class="dtbl"><tr><th style="width:50%">نقاط القوة</th><th>جوانب التحسين</th></tr><tr><td>${fs.map(x => `• ${esc(x.t)}${x.n > 1 ? ` (${x.n})` : ''}`).join('<br>') || '—'}</td><td>${fi.map(x => `• ${esc(x.t)}${x.n > 1 ? ` (${x.n})` : ''}`).join('<br>') || '—'}</td></tr></table></div>`;
  if (recs.length) h += `<div class="dsec">${recsTableHTML(recs, 'التوصيات وحالتها')}</div>`;
  h += signBlock(['المشرف', 'المعلم (اطلعت)', 'مدير المجمع'], { data: { teacher: tid } });
  showReport({ title: 'تقرير المعلم ' + t.name, body: h, text: `تقرير المتابعة الإشرافية للمعلم ${t.name}\nعدد الزيارات: ${rs.filter(r => r.tpl === '3-1').length}\nآخر نتيجة: ${scored.length ? round1(recScore(scored[scored.length - 1]).pct) + '%' : '—'}`, suggest: [{ name: t.name, phone: t.phone, email: t.email }], excel: () => [sheetRecords(rs)] });
}

/* ---------- تقرير حلقة / الطلاب ---------- */
function studentsTableHTML(list) {
  return `<table class="dtbl"><thead><tr><th class="n">م</th><th>الطالب</th><th>الحلقة</th><th>المسار</th><th>المستوى</th><th>المحفوظ</th><th>العمر</th><th>آخر تقييم</th><th>التقدير</th></tr></thead><tbody>${list.map((s, i) => { const ls = lastStudentScore(s.id); const g = gradeOf(ls); return `<tr><td class="n">${i + 1}</td><td>${esc(s.name)}</td><td>${esc(cName(s.circleId))}</td><td>${esc(s.track || '')}</td><td>${esc(s.level || '')}</td><td>${esc(s.memo || '')}</td><td>${esc(s.age || '')}</td><td>${ls != null ? round1(ls) + '%' : ''}</td><td>${g ? g.l : ''}</td></tr>`; }).join('') || '<tr><td colspan="9">—</td></tr>'}</tbody></table>`;
}
function levelDist(list) { const m = {}; list.forEach(s => { const k = s.level || 'غير محدد'; m[k] = (m[k] || 0) + 1; }); return `<table class="dtbl"><tr><th>المستوى</th><th>عدد الطلاب</th><th>النسبة</th></tr>${Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<tr><td>${esc(k)}</td><td>${n}</td><td>${Math.round(n / list.length * 100)}%</td></tr>`).join('')}</table>`; }
function reportStudents(cid) {
  const list = (cid ? studentsOf(cid) : S.students.slice().sort((a, b) => cName(a.circleId).localeCompare(cName(b.circleId), 'ar') || a.name.localeCompare(b.name, 'ar')));
  showReport({ title: 'تقرير مستويات الطلاب' + (cid ? ' — ' + cName(cid) : ''), landscape: true, body: `<div class="doc-title">كشف مستويات الطلاب${cid ? ' — ' + esc(cName(cid)) : ''}</div><div class="kpis"><div><b>${list.length}</b>طالب</div><div><b>${list.filter(s => lastStudentScore(s.id) != null).length}</b>مقيَّم</div><div><b>${list.filter(s => (lastStudentScore(s.id) ?? -1) >= S.settings.deduct.pass).length}</b>مجتاز</div></div>${levelDist(list)}${studentsTableHTML(list)}`, excel: () => [sheetStudents(list)] });
}
function reportCircle(cid) {
  const c = C(cid); if (!c) return; const st = studentsOf(cid); const rs = S.records.filter(r => r.data.circle === cid && inRange(r)).sort((a, b) => recDate(a).localeCompare(recDate(b)));
  const smp = rs.filter(r => r.tpl === 'S-1' || r.tpl === 'S-2' || r.tpl === '3-1').filter(r => (r.data.sample || r.data.noor || []).length);
  let h = `<div class="doc-title">تقرير الحلقة: ${esc(c.name)}</div><table class="dtbl info"><tr><th>المعلم</th><td>${esc(tName(c.teacherId))}</td><th>النوع</th><td>${esc(c.ctype || '')}</td></tr><tr><th>المسار</th><td>${esc(c.track || '')}</td><th>الفترة / المكان</th><td>${esc([c.period, c.place].filter(Boolean).join(' — '))}</td></tr></table>
  <div class="kpis"><div><b>${st.length}</b>طالب</div><div><b>${rs.filter(r => r.tpl === '3-1').length}</b>زيارة</div><div><b>${smp.length}</b>سبر / تقييم طلاب</div></div>`;
  if (smp.length) h += `<div class="dsec"><div class="dsec-t">تطور متوسط نتائج الطلاب</div>${svgLine(smp.map(r => { const rows = r.data.sample || []; const nr = r.data.noor || []; const vals = [...rows.map(x => x.score).filter(x => x != null), ...nr.map(noorScore).filter(x => x != null)]; return { v: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0, l: recDate(r).slice(5) }; }))}</div>`;
  h += `<div class="dsec"><div class="dsec-t">الطلاب ومستوياتهم</div>${studentsTableHTML(st)}</div>`;
  h += `<div class="dsec"><div class="dsec-t">سجلات الحلقة</div><table class="dtbl"><tr><th>التاريخ</th><th>النموذج</th><th>النتيجة</th></tr>${rs.map(r => { const sc = recScore(r); return `<tr><td>${fmtDate(recDate(r), false)}</td><td>${esc(TPL[r.tpl].title)}</td><td>${sc?.pct != null ? round1(sc.pct) + '% ' + sc.grade.l : ''}</td></tr>`; }).join('') || '<tr><td colspan="3">—</td></tr>'}</table></div>`;
  const tch = T(c.teacherId);
  showReport({ title: 'تقرير الحلقة ' + c.name, body: h, suggest: tch ? [{ name: tch.name, phone: tch.phone, email: tch.email }] : [], excel: () => [sheetStudents(st), sheetRecords(rs)] });
}

/* ---------- الزيارات / المقارنة / الاستبانة / الإحصاء ---------- */
function reportVisits() {
  const vs = S.records.filter(r => r.tpl === '3-1' && inRange(r)).sort((a, b) => recDate(a).localeCompare(recDate(b)));
  const byType = {}; vs.forEach(v => byType[v.data.type || 'غير محدد'] = (byType[v.data.type || 'غير محدد'] || 0) + 1);
  showReport({ title: 'تقرير الزيارات الإشرافية المنفذة', landscape: true, body: `<div class="doc-title">الزيارات الإشرافية المنفذة</div>${rangeTxt() ? `<div class="doc-sub">${rangeTxt()}</div>` : ''}<div class="kpis"><div><b>${vs.length}</b>زيارة</div>${Object.entries(byType).map(([k, n]) => `<div><b>${n}</b>${esc(k)}</div>`).join('')}</div>
  <table class="dtbl"><thead><tr><th class="n">م</th><th>التاريخ</th><th>اليوم</th><th>المعلم</th><th>الحلقة</th><th>النوع</th><th>الهدف</th><th>الحضور</th><th>النتيجة</th><th>التوصيات</th></tr></thead><tbody>${vs.map((v, i) => { const sc = recScore(v); return `<tr><td class="n">${i + 1}</td><td>${fmtDate(recDate(v), false)}</td><td>${dayName(recDate(v))}</td><td>${esc(tName(v.data.teacher))}</td><td>${esc(cName(v.data.circle))}</td><td>${esc(v.data.type || '')}</td><td>${nl2br(v.data.goal || '')}</td><td>${v.data.attp != null && v.data.attp !== '' ? v.data.attp + '%' : ''}</td><td>${sc?.pct != null ? round1(sc.pct) + '%' : ''}</td><td>${(v.data.recs || []).length}</td></tr>`; }).join('') || '<tr><td colspan="10">—</td></tr>'}</tbody></table>`, excel: () => [sheetRecords(vs)] });
}
function reportCompare() { const fake = { data: { from: FIL.rf, to: FIL.rt, tpl: 'تقييم أداء المعلم (2-1)' } }; const fake2 = { data: { from: FIL.rf, to: FIL.rt, tpl: 'الزيارات الإشرافية (3-1)' } }; showReport({ title: 'مقارنة المعلمين وتطبيق المعايير الموحدة', landscape: true, body: `<div class="doc-title">مقارنة المعلمين وتطبيق المعايير الموحدة</div><div class="dsec"><div class="dsec-t">تقييمات الأداء (2-1)</div>${consistencyHTML(fake)}</div><div class="dsec"><div class="dsec-t">الزيارات الإشرافية (3-1)</div>${consistencyHTML(fake2)}</div>`, excel: () => [sheetMatrix()] }); }
function reportSatisfaction() {
  const rs = S.records.filter(r => r.tpl === '5-4' && inRange(r) && r.data.rating?.snap);
  if (!rs.length) return toast('لا توجد استبانات مسجلة بعد');
  const snap = rs[rs.length - 1].data.rating.snap; let tot = 0, cnt = 0;
  let rows = ''; snap.forEach((d, di) => { rows += `<tr class="dom"><td colspan="4"><b>${esc(d.name)}</b></td></tr>`; d.items.forEach((it, ii) => { const vals = rs.map(r => r.data.rating.scores[`${di}-${ii}`]).filter(v => typeof v === 'number'); const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null; if (avg != null) { tot += avg; cnt++; } rows += `<tr><td>${esc(it)}</td><td>${vals.length}</td><td>${avg != null ? round1(avg) + ' / 4' : '—'}</td><td>${avg != null ? Math.round(avg / 4 * 100) + '%' : ''}</td></tr>`; }); });
  const sug = rs.map(r => r.data.sugg).filter(Boolean);
  showReport({ title: 'نتائج استبانة رأي المعلمين في الأداء الإشرافي', body: `<div class="doc-title">نتائج استبانة رأي المعلمين في الأداء الإشرافي</div><div class="kpis"><div><b>${rs.length}</b>استجابة</div><div><b>${cnt ? Math.round(tot / cnt / 4 * 100) : 0}%</b>نسبة الرضا العامة</div></div><table class="dtbl rating"><thead><tr><th>العبارة</th><th>عدد الاستجابات</th><th>المتوسط</th><th>النسبة</th></tr></thead><tbody>${rows}</tbody></table>${sug.length ? `<div class="dlabel">مقترحات المعلمين</div><div class="dtext">${sug.map(s => '• ' + esc(s)).join('<br>')}</div>` : ''}` });
}
function reportStats() {
  const recs = S.records.filter(inRange); const sc = recs.map(recScore).filter(x => x?.pct != null);
  const byB = [1, 2, 3, 4, 5, 0].map(b => [b, recs.filter(r => TPL[r.tpl].b === b).length]);
  const byTpl = TEMPLATES.map(t => [t, recs.filter(r => r.tpl === t.id).length]).filter(x => x[1]);
  const kib = S.circles.filter(c => c.ctype === 'كبار').length, sig = S.circles.filter(c => c.ctype === 'صغار').length;
  showReport({ title: 'التقرير الإحصائي العام', body: `<div class="doc-title">التقرير الإحصائي العام للمتابعة الإشرافية</div>${rangeTxt() ? `<div class="doc-sub">${rangeTxt()}</div>` : ''}
  <div class="kpis"><div><b>${S.teachers.length}</b>معلم</div><div><b>${S.circles.length}</b>حلقة (${kib} كبار / ${sig} صغار)</div><div><b>${S.students.length}</b>طالب</div><div><b>${recs.length}</b>سجل</div><div><b>${sc.length ? round1(sc.reduce((a, b) => a + b.pct, 0) / sc.length) + '%' : '—'}</b>متوسط النتائج</div></div>
  <div class="dsec"><div class="dsec-t">السجلات حسب البنود</div><table class="dtbl"><tr><th>البند</th><th>عدد السجلات</th></tr>${byB.map(([b, n]) => `<tr><td>${b ? 'البند ' + b + ': ' : ''}${BND_NAMES[b]}</td><td>${n}</td></tr>`).join('')}</table></div>
  <div class="dsec"><div class="dsec-t">السجلات حسب النموذج</div><table class="dtbl"><tr><th>النموذج</th><th>العدد</th></tr>${byTpl.map(([t, n]) => `<tr><td>${esc(t.title)} <bdi dir="ltr">(${t.id})</bdi></td><td>${n}</td></tr>`).join('')}</table></div>
  <div class="dsec"><div class="dsec-t">توزيع التقديرات</div><table class="dtbl"><tr><th>التقدير</th><th>العدد</th></tr>${GRADE_BANDS.map(g => `<tr><td>${g.l}</td><td>${sc.filter(x => x.grade.l === g.l).length}</td></tr>`).join('')}</table></div>
  <div class="dsec"><div class="dsec-t">مستويات الطلاب</div>${S.students.length ? levelDist(S.students) : '—'}</div>`, excel: () => [sheetRecords(recs)] });
}
