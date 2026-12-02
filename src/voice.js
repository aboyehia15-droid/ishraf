/* ===================== الأوامر الصوتية والإملاء ===================== */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let SREC = null;
function listen(onText, onInterim) {
  if (!SR) { toast('المتصفح لا يدعم التعرف على الصوت — استخدم Chrome أو Edge أو Safari الحديث', 4500); return; }
  try { SREC && SREC.abort(); } catch (e) { }
  SREC = new SR(); SREC.lang = 'ar-SA'; SREC.interimResults = true; SREC.continuous = false; SREC.maxAlternatives = 1;
  let final = '';
  SREC.onresult = e => { let inter = ''; for (let i = e.resultIndex; i < e.results.length; i++) { const t = e.results[i][0].transcript; if (e.results[i].isFinal) final += t; else inter += t; } onInterim && onInterim(final + inter); };
  SREC.onerror = e => { $('#vbar').classList.remove('show'); $$('.mic.on').forEach(m => m.classList.remove('on')); if (e.error === 'not-allowed' || e.error === 'service-not-allowed') toast('اسمح باستخدام الميكروفون من إعدادات المتصفح', 4000); else if (e.error !== 'aborted' && e.error !== 'no-speech') toast('تعذر الاستماع: ' + e.error); };
  SREC.onend = () => { $('#vbar').classList.remove('show'); $$('.mic.on').forEach(m => m.classList.remove('on')); if (final.trim()) onText(final.trim()); };
  $('#vbar').classList.add('show'); $('#vtext').textContent = 'أستمع إليك…';
  try { SREC.start(); } catch (e) { toast('تعذر تشغيل الميكروفون'); }
}
function stopListen() { try { SREC && SREC.stop(); } catch (e) { } }

/* إملاء في الحقل */
document.addEventListener('click', e => {
  const m = e.target.closest('[data-mic]'); if (!m) return; e.preventDefault();
  const el = m.parentElement.querySelector('input,textarea'); if (!el) return;
  if (m.classList.contains('on')) { stopListen(); return; }
  m.classList.add('on');
  listen(t => {
    t = punct(t); const isTA = el.tagName === 'TEXTAREA';
    el.value = el.value ? el.value.replace(/\s+$/, '') + (isTA && /[.!؟?]$/.test(el.value.trim()) ? '\n' : ' ') + t : t;
    el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
  }, t => { $('#vtext').textContent = t; });
});
function punct(t) { return t.replace(/\s*(فاصلة|فاصله)\s*/g, '، ').replace(/\s*(نقطة|نقطه)\s*/g, '. ').replace(/\s*(سطر جديد)\s*/g, '\n').replace(/\s*(علامة استفهام)\s*/g, '؟ ').trim(); }

/* الأوامر العامة */
const VCMD_TPL = [
  [['زياره جديده', 'زياره اشرافيه', 'زياره'], '3-1'], [['تقييم معلم', 'تقييم اداء', 'تقييم المعلم'], '2-1'], [['متابعه دوريه', 'متابعه اداء'], '1-3'],
  [['ملاحظه علي الحلقه', 'سجل الملاحظات', 'ملاحظه'], '1-4'], [['تقييم الحلقه', 'بيئه الحلقه'], '1-5'], [['خطه الاشراف', 'الخطه الاشرافيه'], '1-1'], [['جدول الزيارات'], '1-2'],
  [['سجل الشواهد', 'شواهد الدرجات'], '2-2'], [['تقرير الاتساق', 'الاتساق'], '2-3'], [['تغذيه راجعه', 'محضر'], '3-2'], [['متابعه لاحقه'], '3-3'], [['مبادره'], '4-1'],
  [['خطه التطوير', 'تطوير شخصي'], '5-1'], [['سجل التعلم', 'تطوير مهني'], '5-2'], [['حسن التعامل', 'الانصاف'], '5-3'], [['استبانه'], '5-4'],
  [['سبر', 'اختبار الطلاب'], 'S-1'], [['نورانيه', 'زاد الطفل'], 'S-2'], [['تقييم طالب'], 'S-3']
];
const VCMD_NAV = [[['الرئيسيه', 'البدايه'], 'home'], [['السجلات', 'الشواهد'], 'records'], [['المعلمين', 'المعلمون'], 'teachers'], [['الحلقات'], 'circles'], [['الطلاب'], 'students'], [['التوصيات'], 'recs'], [['التقارير'], 'reports'], [['الجهات', 'المستلمين'], 'recipients'], [['الاعدادات'], 'settings']];
const LV_WORDS = [[['متميز', 'ممتاز', 'اربعه', '4'], 'top'], [['جيد جدا', 'ثلاثه', '3'], 3], [['مقبول', 'اثنين', '2'], 2], [['ضعيف', 'واحد', '1'], 1], [['لا ينطبق'], 'na'], [['متحقق'], 'yes'], [['جزئيا', 'جزئي'], 'part'], [['غير متحقق'], 'no']];
function findPerson(t, list) {
  const n = norm(t); let best = null, bs = 0;
  list.forEach(p => { const w = norm(p.name).split(' ').filter(x => x.length > 1); let s = 0; w.forEach((x, i) => { if (n.includes(x)) s += i === 0 ? 2 : 1; }); if (s > bs) { bs = s; best = p; } });
  return bs >= 2 ? best : null;
}
function voiceCommand() { listen(runCmd, t => { $('#vtext').textContent = t; }); }
function runCmd(raw) {
  const t = norm(raw).replace(/[.,،!؟?]/g, ''); toast('🎤 ' + raw, 3000);
  const has = arr => arr.some(w => t.includes(w));
  // داخل المحرر
  if (ED && $('#editor').classList.contains('show')) {
    if (has(['احفظ واغلق', 'حفظ واغلاق'])) return saveRecord(true);
    if (has(['اعتمد'])) { $('#edStatus').value = 'معتمد'; return saveRecord(false); }
    if (has(['احفظ', 'حفظ'])) return saveRecord(false);
    if (has(['معاينه', 'اطبع', 'طباعه'])) return edPreview();
    if (has(['ارسل', 'ارسال', 'واتس'])) return edSend();
    if (has(['اغلق', 'خروج', 'رجوع'])) return closeEditor();
    const d = ED.rec.data; const tpl = TPL[ED.rec.tpl]; const flds = tpl.secs.flatMap(s => s.f);
    const setTxt = (k, prefixes) => { const f = flds.find(x => x.k === k); if (!f) return false; let txt = raw; prefixes.forEach(p => txt = txt.replace(new RegExp('^\\s*' + p + '\\s*', ''), '')); d[k] = (d[k] ? d[k] + '\n' : '') + punct(txt); const el = $(`#edForm [data-f="${k}"]`); if (el) el.value = d[k]; ED.dirty = true; el?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return true; };
    if (t.startsWith('نقاط القوه') || t.startsWith('القوه')) if (setTxt('strengths', ['نقاط القوة', 'نقاط القوه', 'القوة', 'القوه'])) return;
    if (t.startsWith('جوانب التحسين') || t.startsWith('التحسين')) if (setTxt('improve', ['جوانب التحسين', 'التحسين'])) return;
    if (t.startsWith('ملاحظات') || t.startsWith('ملاحظاتي')) { if (setTxt('obs', ['ملاحظاتي', 'ملاحظات']) || setTxt('notes', ['ملاحظاتي', 'ملاحظات'])) return; }
    if (t.startsWith('الهدف') || t.startsWith('هدف الزياره')) if (setTxt('goal', ['هدف الزيارة', 'هدف الزياره', 'الهدف'])) return;
    if (t.startsWith('توصيه') || t.startsWith('اوصي')) { const f = flds.find(x => x.t === 'recs'); if (f) { d[f.k] = d[f.k] || []; d[f.k].push({ id: uid(), text: punct(raw.replace(/^\s*(توصية|توصيه|أوصي|اوصي)\s*/, '')), owner: tName(d.teacher), status: 'جديدة' }); refreshField(f.k); ED.dirty = true; return toast('أُضيفت التوصية'); } }
    if (t.startsWith('المعلم')) { const p = findPerson(t, S.teachers); if (p && flds.some(f => f.k === 'teacher')) { const el = $('#edForm [data-f="teacher"]'); el.value = p.id; syncField(el); return toast('المعلم: ' + p.name); } }
    if (t.startsWith('الحلقه')) { const p = findPerson(t, S.circles); if (p && flds.some(f => f.k === 'circle')) { const el = $('#edForm [data-f="circle"]'); el.value = p.id; syncField(el); return toast('الحلقة: ' + p.name); } }
    if (t.startsWith('الحاضرون') || t.startsWith('الحضور')) { const n = num((t.match(/[\d٠-٩]+/) || [])[0]); if (n != null && flds.some(f => f.k === 'pres')) { const el = $('#edForm [data-f="pres"]'); el.value = n; syncField(el); return; } }
    // تقدير صوتي للمعيار التالي غير المقدر
    const rf = flds.find(f => f.t === 'rating');
    if (rf) {
      const lv = LV_WORDS.find(([ws]) => ws.some(w => t === norm(w) || t.startsWith(norm(w))));
      if (lv) {
        const v = ensureRatingSnap(rf, ED.rec); const sc = SCALES[v.scale];
        let val = lv[1]; if (val === 'top') val = scaleMax(v.scale); if (val === 'yes') val = 2; if (val === 'part') val = 1; if (val === 'no') val = 0;
        if (!sc.levels.some(l => l.v === val) && val !== 'na') { val = v.scale === 'ynp' ? (val >= 3 ? 2 : val === 2 ? 1 : 0) : val; }
        let target = null; v.snap.some((dm, di) => { if (v.pick && !v.pick.includes(di)) return false; return dm.items.some((_, ii) => { if (v.scores[`${di}-${ii}`] == null) { target = `${di}-${ii}`; return true; } }); });
        if (!target) return toast('تم تقدير جميع المعايير');
        v.scores[target] = val; ED.dirty = true; refreshField(rf.k);
        const rest = raw.replace(/^\s*\S+(\s+جدا|\s+جداً)?\s*/, '').replace(/^(الشاهد|شاهد)\s*/, '');
        if (rf.evidence && rest.length > 3 && /شاهد/.test(raw)) { v.ev[target] = punct(rest); refreshField(rf.k); }
        const el = $(`#edForm [data-rtitem="${rf.k}"][data-key="${target}"]`); el?.scrollIntoView({ behavior: 'smooth', block: 'center' }); el?.classList.add('flash'); setTimeout(() => el?.classList.remove('flash'), 1200);
        return;
      }
      if (t.startsWith('الشاهد') || t.startsWith('شاهد')) { const v = d[rf.k]; const keys = Object.keys(v?.scores || {}); const last = LASTRT?.key || keys[keys.length - 1]; if (last) { v.ev[last] = punct(raw.replace(/^\s*(الشاهد|شاهد)\s*/, '')); refreshField(rf.k); return toast('أُضيف الشاهد'); } }
    }
  }
  // إنشاء نموذج
  for (const [ws, id] of VCMD_TPL) if (has(ws.map(norm)) && (has(['جديد', 'جديده', 'افتح', 'انشئ', 'سجل', 'ابدا', 'نموذج']) || ws.some(w => t === norm(w) || t.startsWith(norm(w))))) {
    const p = findPerson(t, S.teachers); const c = findPerson(t, S.circles); const preset = {}; if (p) preset.teacher = p.id; if (c) preset.circle = c.id;
    if (ED) closeEditor(true); return newRecord(id, preset);
  }
  if (has(['تقرير'])) { const p = findPerson(t, S.teachers); if (p) return reportTeacher(p.id); const c = findPerson(t, S.circles); if (c) return reportCircle(c.id); if (has(['التوصيات'])) return reportRecs(); if (has(['كامل', 'السجل'])) return reportPortfolio(); if (has(['الزيارات'])) return reportVisits(); if (has(['احصائي'])) return reportStats(); }
  if (has(['ابحث', 'بحث'])) { FIL.q = raw.replace(/^\s*(ابحث عن|ابحث|بحث عن|بحث)\s*/, ''); return go('records'); }
  if (has(['نصيحه', 'النصائح'])) return showTipToast(null, 'نصيحة');
  if (has(['نسخه احتياطيه'])) return backup();
  for (const [ws, v] of VCMD_NAV) if (has(ws.map(norm))) { if (ED) closeEditor(); return go(v); }
  if (has(['مساعده', 'الاوامر'])) return voiceHelp();
  toast('لم أفهم الأمر: ' + raw + ' — قل «الأوامر» للمساعدة', 4000);
}
function voiceHelp() {
  modal(`<h3>🎤 الأوامر الصوتية</h3><p class="muted small">اضغط زر الميكروفون العائم ثم تحدث. وفي أي حقل نصي اضغط 🎤 للإملاء (قل «فاصلة» أو «نقطة» أو «سطر جديد»).</p>
  <table class="ltbl"><tr><th>قل</th><th>النتيجة</th></tr>
  <tr><td>«زيارة جديدة للمعلم محمد»</td><td>يفتح نموذج زيارة إشرافية ويختار المعلم</td></tr>
  <tr><td>«تقييم معلم صلاح» / «سبر حلقة …» / «مبادرة جديدة» / «تغذية راجعة»</td><td>يفتح النموذج المطلوب</td></tr>
  <tr><td>«متميز» / «جيد جدًا» / «مقبول» / «ضعيف» / «لا ينطبق»</td><td>يقدّر المعيار التالي غير المقدَّر ويتقدم تلقائيًا</td></tr>
  <tr><td>«متميز الشاهد يستخدم لوحة النجوم»</td><td>يقدّر ويضيف الشاهد معًا</td></tr>
  <tr><td>«نقاط القوة …» / «جوانب التحسين …» / «ملاحظات …» / «الهدف …»</td><td>يكتب في الحقل المناسب</td></tr>
  <tr><td>«توصية …»</td><td>يضيف توصية جديدة</td></tr><tr><td>«الحاضرون 12»</td><td>يسجل عدد الحاضرين</td></tr>
  <tr><td>«احفظ» / «اعتمد» / «معاينة» / «أرسل» / «أغلق»</td><td>أوامر المحرر</td></tr>
  <tr><td>«تقرير المعلم …» / «تقرير التوصيات» / «السجل الكامل»</td><td>يفتح التقرير</td></tr>
  <tr><td>«المعلمين» / «الطلاب» / «التقارير» / «الإعدادات»…</td><td>التنقل</td></tr><tr><td>«ابحث عن …»</td><td>بحث في السجلات</td></tr></table>
  <div class="mbtns"><button class="btn" onclick="closeModal();voiceCommand()">🎤 جرّب الآن</button><button class="btn ghost" onclick="closeModal()">إغلاق</button></div>`);
}
