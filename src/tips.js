/* ===================== النصائح الإشرافية ===================== */
const DEFAULT_TIPS = `الإشراف | تطوير وليس تفتيشًا.
لا تدخل | الزيارة دون هدف واضح.
لا تحكم | دون شاهد.
لا تسجّل | ملاحظة دون توجيه.
لا تقدّم | توجيهًا دون اتفاق على إجراء.
لا تضع | توصية دون متابعة.
لا تعالج | جميع الجهات بالطريقة نفسها.
أعطِ | الأولوية للأكثر احتياجًا.
ابحث عن | الممارسة المتميزة كما تبحث عن القصور.
نجاح المشرف | يقاس بما تغيّر بعد تدخله، وليس بعدد الزيارات التي نفذها.`;
const TIP_ICONS = ['📈', '🎯', '⚖️', '📝', '🤝', '📋', '👥', '⭐', '🏆', '🚀'];
// ربط النصائح بالنماذج لتظهر في مكانها المناسب
const TIP_CONTEXT = { '3-1': [1, 2, 8], '2-1': [2, 6, 8], '2-2': [2], '2-3': [6, 2], '1-1': [7, 9], '1-2': [7, 1], '1-3': [5, 3], '1-4': [3, 5], '1-5': [8], '3-2': [3, 4, 0], '3-3': [5, 9], '4-1': [9, 7], '5-1': [0], 'S-1': [2], 'S-2': [2] };
function tipsList() {
  return (S.settings.tipsText || DEFAULT_TIPS).split(/\r?\n/).map(s => s.trim()).filter(Boolean).map((l, i) => {
    const [b, ...r] = l.split('|'); return r.length ? { b: b.trim(), t: r.join('|').trim(), i: TIP_ICONS[i % TIP_ICONS.length], n: i + 1 } : { b: '', t: l, i: TIP_ICONS[i % TIP_ICONS.length], n: i + 1 };
  });
}
/* التفضيلات خاصة بكل مستخدم (أو بالجهاز إن لم يوجد مستخدمون) */
let TIPPREF = { on: true, every: 20, ctx: true, home: true };
async function loadTipPrefs() { const p = await DB.get('tipprefs_' + (CUR?.id || 'device')); if (p) TIPPREF = Object.assign(TIPPREF, p); }
function saveTipPrefs() { DB.set('tipprefs_' + (CUR?.id || 'device'), TIPPREF); }
const tipHTML = (x, big) => `<span class="tipi">${x.i}</span><span class="tipt"><span class="tipn">${x.n}</span>${x.b ? `<b>${esc(x.b)}</b> ` : ''}${esc(x.t)}</span>`;

/* بطاقة نصيحة اليوم في الرئيسية */
let TIP_IDX = null;
function tipCard() {
  if (!TIPPREF.home) return ''; const L = tipsList(); if (!L.length) return '';
  if (TIP_IDX == null) TIP_IDX = Math.floor(Date.now() / 864e5) % L.length;
  const x = L[TIP_IDX % L.length];
  return `<div class="tipcard"><div class="tiph">💡 نصيحة إشرافية <span class="muted small">${x.n} من ${L.length}</span></div><div class="tipbody">${tipHTML(x)}</div>
  <div class="tipacts"><button class="btn xs ghost" onclick="TIP_IDX=(TIP_IDX+${L.length}-1)%${L.length};render()">→ السابقة</button><button class="btn xs ghost" onclick="TIP_IDX=(TIP_IDX+1)%${L.length};render()">التالية ←</button><button class="btn xs ghost" onclick="tipsAll()">عرض الكل</button></div></div>`;
}
function tipsAll() {
  const L = tipsList();
  modal(`<h3>💡 النصائح الإشرافية</h3><div class="tipsall">${L.map(x => `<div class="tiprow">${tipHTML(x)}</div>`).join('')}</div>
  <div class="mbtns"><button class="btn" onclick="tipsPrefs()">⚙️ إعدادات ظهور النصائح</button>${can('export') ? `<button class="btn ghost" onclick="closeModal();tipsPrint()">🖨️ طباعة / إرسال</button>` : ''}<button class="btn ghost" onclick="closeModal()">إغلاق</button></div>`);
}
function tipsPrint() {
  const L = tipsList();
  showReport({ title: 'نصائح إشرافية', body: `<div class="doc-title">نصائح إشرافية</div><table class="dtbl">${L.map(x => `<tr><td class="n" style="font-size:16pt;color:#b8892c"><b>${x.n}</b></td><td style="font-size:15pt">${x.b ? `<b style="color:#0e6b5c">${esc(x.b)}</b> ` : ''}${esc(x.t)}</td></tr>`).join('')}</table>`, text: '💡 *نصائح إشرافية*\n\n' + L.map(x => `${x.n}) *${x.b}* ${x.t}`).join('\n') });
}

/* الرسائل المنبثقة على مدار الوقت */
let tipTimer = null, tipHideT = null, tipQueue = [];
function startTipTimer() {
  clearInterval(tipTimer); if (!TIPPREF.on || !TIPPREF.every) return;
  tipTimer = setInterval(() => { if (document.visibilityState === 'visible') showTipToast(); }, TIPPREF.every * 60000);
}
function nextRandomTip() { const L = tipsList(); if (!L.length) return null; if (!tipQueue.length) tipQueue = L.map((_, i) => i).sort(() => Math.random() - .5); return L[tipQueue.shift()]; }
function showTipToast(x, ctxLabel) {
  if (!TIPPREF.on && !ctxLabel) return;
  if ($('#modal').classList.contains('show') || $('#dlg').classList.contains('show') || $('#lock').classList.contains('show')) return;
  x = x || nextRandomTip(); if (!x) return;
  const el = $('#tipToast');
  el.innerHTML = `<div class="tth">💡 ${ctxLabel ? esc(ctxLabel) : 'نصيحة إشرافية'}<button class="ttx" onclick="hideTip()" title="إغلاق">✕</button></div><div class="ttb">${tipHTML(x)}</div>
  <div class="tta"><button class="btn xs ghost" onclick="showTipToast()">نصيحة أخرى</button><button class="btn xs ghost" onclick="tipsPrefs()">الإعدادات</button><button class="btn xs ghost" onclick="TIPPREF.on=false;saveTipPrefs();startTipTimer();hideTip();toast('أُوقفت الرسائل الدورية — يمكنك إعادتها من الإعدادات')">إيقاف</button></div>`;
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  clearTimeout(tipHideT); tipHideT = setTimeout(hideTip, 15000);
  el.onmouseenter = () => clearTimeout(tipHideT); el.onmouseleave = () => { tipHideT = setTimeout(hideTip, 6000); };
}
function hideTip() { $('#tipToast').classList.remove('show'); }
/* نصيحة مرتبطة بالنموذج عند فتحه */
let ctxShown = {};
function contextTip(tplId) {
  if (!TIPPREF.ctx) return; const ids = TIP_CONTEXT[tplId]; if (!ids) return; const L = tipsList();
  const key = tplId + todayISO(); ctxShown[key] = (ctxShown[key] || 0); const x = L[ids[ctxShown[key] % ids.length]]; ctxShown[key]++;
  if (x) setTimeout(() => showTipToast(x, 'تذكير قبل البدء'), 700);
}
function tipsPrefs() {
  closeModal();
  modal(`<h3>⚙️ إعدادات النصائح الإشرافية</h3><p class="muted small">هذه الإعدادات خاصة بك${CUR ? ' (' + esc(CUR.name) + ')' : ' على هذا الجهاز'}.</p>
  <div class="checks" style="flex-direction:column;gap:.5rem">
    <label class="ck"><input type="checkbox" id="tpOn" ${TIPPREF.on ? 'checked' : ''}> إظهار نصيحة كرسالة على الشاشة على مدار الوقت</label>
    <label class="ck"><input type="checkbox" id="tpCtx" ${TIPPREF.ctx ? 'checked' : ''}> تذكير بالنصيحة المناسبة عند فتح كل نموذج (مثل: «لا تدخل الزيارة دون هدف واضح» عند فتح الزيارة)</label>
    <label class="ck"><input type="checkbox" id="tpHome" ${TIPPREF.home ? 'checked' : ''}> بطاقة «نصيحة اليوم» في الصفحة الرئيسية</label>
  </div>
  <div class="fld sm" style="margin-top:.7rem;max-width:280px"><label>تظهر الرسالة كل</label><select id="tpEv">${[5, 10, 15, 20, 30, 45, 60, 120].map(m => `<option value="${m}" ${TIPPREF.every == m ? 'selected' : ''}>${m < 60 ? m + ' دقيقة' : m / 60 + (m === 60 ? ' ساعة' : ' ساعتين')}</option>`).join('')}</select></div>
  ${can('settings') ? `<div class="fld" style="margin-top:.7rem"><label>نص النصائح (لكل المستخدمين) — كل سطر نصيحة، والكلمة البارزة قبل العلامة |</label><textarea id="tpTxt" rows="10">${esc(S.settings.tipsText || DEFAULT_TIPS)}</textarea><button class="btn xs ghost" onclick="$('#tpTxt').value=DEFAULT_TIPS">استعادة النصائح الافتراضية</button></div>` : ''}
  <div class="mbtns"><button class="btn" onclick="saveTipsPrefs()">حفظ</button><button class="btn ghost" onclick="closeModal();showTipToast(null,'معاينة')">معاينة رسالة</button><button class="btn ghost" onclick="closeModal()">إلغاء</button></div>`);
}
function saveTipsPrefs() {
  TIPPREF.on = $('#tpOn').checked; TIPPREF.ctx = $('#tpCtx').checked; TIPPREF.home = $('#tpHome').checked; TIPPREF.every = +$('#tpEv').value; saveTipPrefs();
  if ($('#tpTxt') && $('#tpTxt').value.trim() !== (S.settings.tipsText || DEFAULT_TIPS).trim()) { S.settings.tipsText = $('#tpTxt').value.trim(); S.settings._at = new Date().toISOString(); audit('تعديل', 'إعدادات', 'النصائح الإشرافية'); persist(); }
  startTipTimer(); closeModal(); render(); toast('تم حفظ إعدادات النصائح');
}
async function initTips() { await loadTipPrefs(); startTipTimer(); if (TIPPREF.on) setTimeout(() => showTipToast(), 25000); }
