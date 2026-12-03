/* ===================== التهيئة ===================== */
function pvExcel() {
  if (!PV) return;
  if (PV.recId) return exportExcel(recordToSheets(R(PV.recId)), PV.title);
  if (PV.excel) return exportExcel(PV.excel(), PV.title);
  toast('لا يوجد جدول بيانات لهذا التقرير');
}
function pvSend() { if (!PV) return; openSend(PV); }
async function loadDemo() {
  if (S.teachers.length && !(await confirmBox('ستُضاف بيانات تجريبية إلى بياناتك الحالية. متابعة؟'))) return;
  const t1 = { id: uid(), name: 'السيد معوض', phone: '0500000001', qual: 'بكالوريوس شريعة', ijaza: 'إجازة برواية حفص' };
  const t2 = { id: uid(), name: 'صلاح سالم', phone: '0500000002', qual: 'بكالوريوس دراسات إسلامية', ijaza: 'سند متصل' };
  const t3 = { id: uid(), name: 'محمد عبدالفتاح', phone: '0500000003', qual: 'دبلوم تربوي' };
  const c1 = { id: uid(), name: 'حلقة الصغار (أ)', ctype: 'صغار', track: 'مسار متكامل للصغار (قرآن + نورانية + زاد)', teacherId: t1.id, period: 'صباحية' };
  const c2 = { id: uid(), name: 'حلقة الصغار (ب)', ctype: 'صغار', track: 'القاعدة النورانية', teacherId: t2.id, period: 'صباحية' };
  const c3 = { id: uid(), name: 'حلقة الكبار — تصحيح التلاوة', ctype: 'كبار', track: 'تصحيح التلاوة', teacherId: t3.id, period: 'بعد المغرب' };
  S.teachers.push(t1, t2, t3); S.circles.push(c1, c2, c3);
  const kids = ['عبدالله أحمد', 'يوسف خالد', 'عمر سعيد', 'إبراهيم ناصر', 'حمزة فهد', 'سلمان علي'], adults = ['فيصل عبدالرحمن', 'ماجد حسن', 'طارق سعد', 'عادل محمد'];
  kids.forEach((n, i) => S.students.push({ id: uid(), name: n, circleId: i < 3 ? c1.id : c2.id, track: i < 3 ? 'قرآن' : 'نورانية', level: i < 3 ? 'جزء عم' : 'النورانية — المستوى الأول', age: String(5 + (i % 3)) }));
  adults.forEach(n => S.students.push({ id: uid(), name: n, circleId: c3.id, track: 'تصحيح تلاوة', level: 'تصحيح تلاوة' }));
  const v = { id: uid(), tpl: '3-1', status: 'معتمد', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), data: { teacher: t1.id, circle: c1.id, date: todayISO(), type: 'تقويمية', vno: 1, ctype: 'صغار', goal: 'تقويم أداء المعلم وفق المعايير\nمتابعة النورانية وزاد الطفل', reg: 3, pres: 3, abs: 0, attp: 100, strengths: 'تلقين جماعي متقن بصوت واضح\nلوحة نجوم محفزة يتفاعل معها الأطفال', improve: 'تقسيم وقت الحلقة إلى فترات أقصر\nتحديث المنصة يوميًا', recs: [{ id: uid(), text: 'اعتماد جدول زمني للحلقة بفترات 10 دقائق', owner: t1.name, due: todayISO(), status: 'قيد التنفيذ' }] } };
  const f = TPL['3-1'].secs.flatMap(s => s.f).find(x => x.k === 'rating'); ensureRatingSnap(f, v);
  v.data.rating.snap.forEach((d, di) => d.items.forEach((_, ii) => { v.data.rating.scores[`${di}-${ii}`] = [4, 3, 3, 4, 2, 3][(di + ii) % 6]; }));
  v.data.rating.ev['0-0'] = 'تلاوة سليمة لمخارج الحروف أثناء التلقين';
  S.records.push(v); persist(); render(); toast('تمت إضافة بيانات تجريبية');
}
/* ===================== التحديث التلقائي دون إغلاق التطبيق ===================== */
let updPending = false;
async function checkUpdate(manual) {
  if (!/^https?:/.test(location.protocol)) { if (manual) toast('الإصدار: ' + APP_VERSION); return; }
  try {
    const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw 0; const j = await r.json();
    if (j.v && j.v !== APP_VERSION) {
      updPending = true;
      if (!(ED && ED.dirty) && !$('#modal').classList.contains('show') && !$('#dlg').classList.contains('show') && !$('#lock').classList.contains('show')) applyUpdate();
      else $('#updBar').classList.add('show');
    } else if (manual) toast('✓ التطبيق محدَّث إلى آخر إصدار');
  } catch (e) { if (manual) toast('تعذر التحقق من التحديثات الآن'); }
}
async function applyUpdate() {
  if (ED && ED.dirty) { if (!(await confirmBox('لديك تعديلات غير محفوظة. هل تحفظها ثم يتم التحديث؟', 'حفظ وتحديث'))) return; if (!(await saveRecord(false))) return; }
  toast('⬆️ جارٍ تحديث التطبيق…'); try { await DB.set('state', S); if (syncReady()) await syncPush(true); } catch (e) { }
  setTimeout(() => location.reload(), 500);
}
async function init() {
  $('#docStyle').textContent = scopeCSS(DOC_CSS);
  await loadState();
  await handleJoin();
  await startSession();
  afterLogin(); initTips(); autoSyncSources(); setSyncBadge('☁️'); syncAutoPull(); setInterval(() => { if (document.visibilityState === 'visible') syncAutoPull(); }, 120000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { syncAutoPull(); checkUpdate(); } });
  setTimeout(checkUpdate, 4000); setInterval(checkUpdate, 180000);
  setInterval(() => { if (updPending && !(ED && ED.dirty) && !$('#modal').classList.contains('show') && !$('#dlg').classList.contains('show') && !$('#lock').classList.contains('show')) applyUpdate(); }, 15000);
  const ef = $('#edForm');
  ef.addEventListener('input', e => { const el = e.target; if (el.matches('input,textarea') && el.type !== 'checkbox' && el.type !== 'radio' && !el.dataset.smpadd) syncField(el); });
  ef.addEventListener('change', e => { const el = e.target; if (el.matches('select,input[type=checkbox],input[type=radio],input[type=date],input[type=time]')) syncField(el); });
  ef.addEventListener('click', onEdClick);
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
  document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 's' && ED) { e.preventDefault(); saveRecord(false); } if (e.key === 'Escape') { if ($('#dlg').classList.contains('show')) return $('#dlgNo')?.click(); if ($('#modal').classList.contains('show')) closeModal(); else if ($('#preview').classList.contains('show')) closePreview(); } });
  window.addEventListener('beforeunload', e => { if (ED?.dirty) { e.preventDefault(); e.returnValue = ''; } });
  if (!S.teachers.length && !S.records.length) setTimeout(() => toast('ابدأ بإدخال اسمك من الإعدادات، ثم أضف المعلمين والحلقات أو استوردهم', 5000), 600);
}
init();
