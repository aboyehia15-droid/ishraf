/* ===================== المستخدمون والصلاحيات ===================== */
const PERMS = [
  ['rec_add', 'إنشاء السجلات والزيارات وتعبئتها'],
  ['rec_approve', 'اعتماد السجلات'],
  ['rec_edit_all', 'تعديل سجلات المشرفين الآخرين'],
  ['rec_delete', 'حذف السجلات'],
  ['view_all', 'رؤية سجلات جميع المشرفين (وإلا: سجلاته وحلقاته فقط)'],
  ['recs_update', 'تحديث حالة التوصيات'],
  ['people', 'إضافة وتعديل المعلمين والحلقات والطلاب'],
  ['import', 'الاستيراد من Excel ومنصة الحلقات'],
  ['export', 'الطباعة والتقارير والتصدير (Word / PDF / Excel)'],
  ['send', 'الإرسال بالواتساب والبريد'],
  ['settings', 'الإعدادات والمعايير والشعارات والنسخ الاحتياطي'],
  ['users', 'إدارة المستخدمين والصلاحيات'],
  ['audit', 'عرض سجل العمليات (من أضاف وعدّل وحذف ومتى)']
];
const ROLES = {
  'مدير النظام': PERMS.map(p => p[0]),
  'مشرف عام': PERMS.map(p => p[0]).filter(p => p !== 'users' && p !== 'settings'),
  'مدير المجمع (اطلاع واعتماد)': ['view_all', 'rec_approve', 'export', 'send', 'audit'],
  'مشرف': ['rec_add', 'rec_approve', 'recs_update', 'export', 'send'],
  'مدخل بيانات': ['people', 'import'],
  'مخصص': []
};
let CUR = null; // المستخدم الحالي
let AUTH = { id: '', ph: '' }; // مصادقة المزامنة بالاسم والرمز
const DEFAULT_SYNC_URL = 'https://script.google.com/macros/s/AKfycbxjXlYLWpLx13VXoG0jGS-Z6p80X7aJ3HUn2VEe0jGm3azKOQdm0r2LCbx9zG0Qv8LnjQ/exec';
const usersOn = () => (S.settings.users || []).some(u => u.active !== false);
const UOBJ = id => (S.settings.users || []).find(u => u.id === id);
function can(p) { if (!usersOn()) return true; if (!CUR) return false; if (CUR.role === 'مدير النظام') return true; return (CUR.perms || []).includes(p); }
function need(p) { if (can(p)) return true; toast('🔒 ليست لديك صلاحية: ' + (PERMS.find(x => x[0] === p)?.[1] || p), 3500); return false; }
function applyPermClasses() { PERMS.forEach(([p]) => document.body.classList.toggle('no-' + p, !can(p))); }

/* النطاق: الحلقات المسندة للمشرف */
function myCircleIds() { if (!usersOn() || !CUR || can('view_all') || !(CUR.circles || []).length) return null; return CUR.circles; }
function visibleCircles() { const ids = myCircleIds(); return ids ? S.circles.filter(c => ids.includes(c.id)) : S.circles; }
function visibleTeachers() { const ids = myCircleIds(); if (!ids) return S.teachers; const tids = new Set(S.circles.filter(c => ids.includes(c.id)).map(c => c.teacherId)); return S.teachers.filter(t => tids.has(t.id)); }
function visibleStudents() { const ids = myCircleIds(); return ids ? S.students.filter(s => ids.includes(s.circleId)) : S.students; }
function REC() {
  if (!usersOn() || can('view_all')) return S.records;
  const ids = myCircleIds(); const tids = ids ? new Set(visibleTeachers().map(t => t.id)) : null;
  return S.records.filter(r => r.createdBy === CUR?.id || (ids && (ids.includes(r.data.circle) || tids.has(r.data.teacher))));
}
const curName = () => CUR?.name || S.settings.supervisor || '';
function canEditRec(rec) { if (!usersOn()) return true; if (rec.isNew) return can('rec_add'); if (can('rec_edit_all')) return true; return rec.createdBy === CUR?.id && can('rec_add'); }

/* شاشة الدخول */
/* مطابقة اسم الدخول: اسم الدخول، أو رقم الجوال، أو الاسم الكامل */
const digitsOnly = x => toEnDigits(x || '').replace(/\D/g, '').replace(/^(00)?966/, '').replace(/^0/, '');
function matchUser(idf, list) {
  const n = norm(idf), d = digitsOnly(idf);
  return (list || []).filter(u => u.active !== false).find(u => (u.login && norm(u.login) === n) || (d.length >= 8 && u.phone && digitsOnly(u.phone) === d) || norm(u.name) === n);
}
function loginScreen(cloud) {
  return new Promise(res => {
    const d = $('#lock');
    d.innerHTML = `<form class="lockbox" onsubmit="return false" autocomplete="on"><img src="${logoL()}" height="80"><h2>${esc(S.settings.appName)}</h2><p class="muted small">${esc(S.settings.orgLeft)}</p>
      <div class="fld" style="text-align:right;margin-top:.8rem"><label>اسم الدخول</label><input id="lgU" name="username" autocomplete="username" placeholder="اسم الدخول أو رقم الجوال" style="text-align:center"></div>
      <div class="fld" style="text-align:right;margin-top:.5rem"><label>رمز الدخول</label><input id="pinIn" name="password" type="password" inputmode="numeric" autocomplete="current-password" style="text-align:center;font-size:1.3rem;letter-spacing:.35em"></div>
      <label class="ck" style="justify-content:center;margin-top:.6rem"><input type="checkbox" id="pinRem" checked> تذكّرني على هذا الجهاز</label>
      <button class="btn big" id="pinGo" style="width:100%;margin-top:.6rem">دخول</button><p id="pinErr" class="small" style="color:#c0392b;min-height:1.2em"></p>
      <p class="muted small">نسيت الرمز؟ اطلب من مدير النظام تعيين رمز جديد لك.</p></form>`;
    d.classList.add('show'); setTimeout(() => $('#lgU').focus(), 80);
    const err = m => { $('#pinErr').textContent = m; $('#pinGo').disabled = false; $('#pinIn').value = ''; };
    const go = async () => {
      const idf = $('#lgU').value.trim(), pin = toEnDigits($('#pinIn').value.trim());
      if (!idf || !pin) return err('أدخل اسم الدخول والرمز');
      const ph = await hashPin(pin); $('#pinGo').disabled = true;
      let sel = null;
      if (cloud) {
        $('#pinErr').textContent = 'جارٍ التحقق وجلب البيانات…';
        try {
          const r = await fetch(S.settings.syncUrl + (S.settings.syncUrl.includes('?') ? '&' : '?') + 'login=' + encodeURIComponent(idf) + '&ph=' + encodeURIComponent(ph)); const j = await r.json();
          if (!j.ok) return err(j.error === 'locked' ? 'محاولات كثيرة خاطئة — انتظر 15 دقيقة' : 'اسم الدخول أو الرمز غير صحيح');
          adoptState(mergeStates(j.state, S)); S.settings.autoSync = true; S.settings.lastSync = j.state.savedAt || ''; DB.set('state', S); sel = UOBJ(j.uid);
        } catch (e) { return err('تعذر الاتصال بالإنترنت — حاول مرة أخرى'); }
      } else { const u = matchUser(idf, S.settings.users); if (u && u.pinHash === ph) sel = u; }
      if (!sel) return err('اسم الدخول أو الرمز غير صحيح');
      CUR = sel; AUTH = { id: sel.id, ph }; sel.lastLogin = new Date().toISOString();
      audit('دخول', 'جلسة', sel.name, navigator.userAgent.match(/(iPhone|iPad|Android|Windows|Mac)/)?.[0] || ''); persist();
      DB.set('session', { id: sel.id, at: $('#pinRem').checked ? Date.now() : 0, ph }); d.classList.remove('show'); res();
    };
    $('#pinGo').onclick = go; $('#pinIn').onkeydown = e => { if (e.key === 'Enter') go(); }; $('#lgU').onkeydown = e => { if (e.key === 'Enter') $('#pinIn').focus(); };
  });
}
async function startSession() {
  if (!S.settings.syncUrl && DEFAULT_SYNC_URL) S.settings.syncUrl = DEFAULT_SYNC_URL;
  const ses = await DB.get('session'); if (ses?.ph) AUTH = { id: ses.id, ph: ses.ph };
  if (!usersOn()) {
    // جهاز جديد: اجلب قائمة الأسماء من السحابة مباشرة
    if (S.settings.syncUrl && !S.settings.syncKey) {
      try { const r = await fetch(S.settings.syncUrl + (S.settings.syncUrl.includes('?') ? '&' : '?') + 'status=1'); const j = await r.json();
        if (j.ok && j.hasUsers) { await loginScreen(true); return; } } catch (e) { toast('تعذر الاتصال بالسحابة — يعمل التطبيق على هذا الجهاز فقط الآن', 4000); }
    }
    CUR = null; if (S.settings.pinHash) await lockScreen(); return;
  }
  const u = ses && UOBJ(ses.id);
  if (u && u.active !== false && ses.at > Date.now() - 30 * 864e5) CUR = u; else await loginScreen();
}
async function logout() { audit('خروج', 'جلسة', CUR?.name || ''); persist(); if (syncReady()) await syncPush(true); await DB.set('session', AUTH.ph ? { id: AUTH.id, at: 0, ph: AUTH.ph } : null); CUR = null; closeModal(); await loginScreen(); afterLogin(); }
function afterLogin() { applyPermClasses(); loadTipPrefs().then(() => { renderNav(); render(); startTipTimer(); }); renderNav(); render(); updateUserBadge(); }
function updateUserBadge() { const b = $('#userBadge'); if (!b) return; if (CUR) { b.style.display = ''; b.innerHTML = `👤 ${esc(CUR.name.split(' ')[0])}`; } else b.style.display = 'none'; }
function userMenu() {
  if (!CUR) return;
  modal(`<h3>👤 ${esc(CUR.name)}</h3><p class="muted">${esc(CUR.role)}${CUR.circles?.length ? ' — الحلقات: ' + esc(CUR.circles.map(cName).join('، ')) : ''}</p>
  <div class="sigrow"><div class="sigbox"><b>توقيعي</b>${CUR.sig ? `<img src="${CUR.sig}">` : '<div class="muted small">لا يوجد</div>'}<button class="btn xs" onclick="mySig()">${CUR.sig ? 'تغيير' : 'رسم التوقيع'}</button></div></div>
  <div class="mbtns"><button class="btn ghost" onclick="myPin()">تغيير رمز الدخول</button><button class="btn danger" onclick="logout()">تسجيل الخروج</button><button class="btn ghost" onclick="closeModal()">إغلاق</button></div>`);
}
async function mySig() { const s = await signPad('توقيع: ' + CUR.name); if (!s) return; audit('تعديل', 'مستخدم', CUR.name, 'تغيير التوقيع'); CUR.sig = s; CUR.updatedAt = new Date().toISOString(); persist(); userMenu(); }
async function myPin() {
  const p = await askText('الرمز الجديد (4 أرقام أو أكثر):', ''); if (p == null) return; if (p.length < 4) return toast('الرمز قصير');
  const p2 = await askText('أعد كتابة الرمز:', ''); if (p2 !== p) return toast('الرمزان غير متطابقين');
  audit('تعديل', 'مستخدم', CUR.name, 'تغيير رمز الدخول'); CUR.pinHash = await hashPin(p); CUR.updatedAt = new Date().toISOString(); persist(); toast('تم تغيير الرمز');
}

/* إدارة المستخدمين (في الإعدادات) */
function usersCard() {
  const us = S.settings.users || [];
  return `<div class="card"><div class="card-h"><h3>👥 المستخدمون والصلاحيات</h3><button class="btn sm" onclick="userForm()">＋ إضافة مشرف / مستخدم</button></div>
  ${!us.length ? `<p class="muted small">لا يوجد مستخدمون بعد، فالتطبيق مفتوح بلا دخول. عند إضافة أول مستخدم يصبح <b>مدير النظام</b> تلقائيًا، ويُطلب من الجميع الدخول باسمه ورمزه.</p>` : ''}
  ${us.length ? `<div class="tblwrap"><table class="ltbl"><thead><tr><th>الاسم</th><th>الدور</th><th>الحلقات</th><th>الصلاحيات</th><th>آخر دخول</th><th></th></tr></thead><tbody>${us.map(u => `<tr style="${u.active === false ? 'opacity:.5' : ''}"><td><b>${esc(u.name)}</b><div class="muted small" dir="ltr" style="text-align:right">${esc(u.login || '— بلا اسم دخول —')}</div>${CUR?.id === u.id ? ' <span class="tag">أنت</span>' : ''}${u.active === false ? ' <span class="tag t2">موقوف</span>' : ''}</td><td>${esc(u.role)}</td><td class="small">${u.circles?.length ? esc(u.circles.map(cName).join('، ')) : 'الكل'}</td><td class="small">${u.role === 'مدير النظام' ? 'كل الصلاحيات' : (u.perms || []).length + ' من ' + PERMS.length}</td><td class="small">${u.lastLogin ? new Date(u.lastLogin).toLocaleDateString('ar-SA') : '—'}</td><td class="nowrap"><button class="btn xs ghost" onclick="userForm('${u.id}')">✎ تعديل</button><button class="btn xs wa" onclick="inviteUser('${u.id}')">دعوة</button></td></tr>`).join('')}</tbody></table></div>` : ''}
  <p class="muted small">لكي يعمل المشرفون على البيانات نفسها من أجهزتهم يجب تفعيل <b>المزامنة السحابية</b> (أدناه)، ثم أرسل لكل مشرف «دعوة» فيها الرابط وطريقة الدخول.</p></div>`;
}
function userForm(id) {
  if (!need('users') && usersOn()) return;
  const u = id ? UOBJ(id) : { role: (S.settings.users || []).length ? 'مشرف' : 'مدير النظام', perms: ROLES['مشرف'], circles: [], active: true };
  const first = !(S.settings.users || []).length;
  modal(`<h3>${id ? 'تعديل مستخدم' : first ? 'إضافة أول مستخدم (مدير النظام)' : 'إضافة مشرف / مستخدم'}</h3>
  <div class="fgrid"><div class="fld"><label>الاسم *</label><input id="uN" value="${esc(u.name || '')}"></div>
  <div class="fld"><label>اسم الدخول * <small class="muted">(إنجليزي بلا مسافات، مثل: abuyahya)</small></label><input id="uLg" dir="ltr" autocomplete="off" value="${esc(u.login || '')}"></div>
  <div class="fld"><label>الجوال (للدعوة، ويصلح للدخول أيضًا)</label><input id="uP" inputmode="tel" value="${esc(u.phone || '')}"></div>
  <div class="fld"><label>الدور</label><select id="uR" ${first ? 'disabled' : ''} onchange="const p=ROLES[this.value];if(this.value!=='مخصص')$$('#uPerms input').forEach(i=>i.checked=p.includes(i.value))">${Object.keys(ROLES).map(r => `<option ${u.role === r ? 'selected' : ''}>${r}</option>`).join('')}</select></div>
  <div class="fld"><label>رمز الدخول ${id ? '(اتركه فارغًا لعدم التغيير)' : '*'}</label><input id="uPin" inputmode="numeric" placeholder="4 أرقام أو أكثر"></div></div>
  <div class="fld" style="margin-top:.7rem"><label>الصلاحيات</label><div id="uPerms" class="permgrid">${PERMS.map(([k, l]) => `<label class="ck"><input type="checkbox" value="${k}" ${(u.role === 'مدير النظام' || (u.perms || []).includes(k)) ? 'checked' : ''} onchange="$('#uR').value='مخصص'"> ${esc(l)}</label>`).join('')}</div></div>
  <div class="fld" style="margin-top:.7rem"><label>الحلقات المسندة إليه (اتركها فارغة = كل الحلقات)</label><div class="checks">${S.circles.map(c => `<label class="ck"><input type="checkbox" name="uC" value="${c.id}" ${(u.circles || []).includes(c.id) ? 'checked' : ''}> ${esc(c.name)}</label>`).join('') || '<span class="muted small">أضف الحلقات أولًا</span>'}</div></div>
  ${id && !first ? `<label class="ck" style="margin-top:.6rem"><input type="checkbox" id="uA" ${u.active !== false ? 'checked' : ''}> الحساب مفعّل</label>` : ''}
  <div class="mbtns"><button class="btn" onclick="saveUser('${id || ''}')">حفظ</button>${id && CUR?.id !== id ? `<button class="btn danger" onclick="delUser('${id}')">حذف</button>` : ''}<button class="btn ghost" onclick="closeModal()">إلغاء</button></div>`, true);
}
async function saveUser(id) {
  const name = $('#uN').value.trim(); if (!name) return toast('الاسم مطلوب');
  const login = $('#uLg').value.trim().replace(/\s+/g, ''); if (!login) return toast('اسم الدخول مطلوب');
  if ((S.settings.users || []).some(x => x.id !== id && x.login && norm(x.login) === norm(login))) return toast('اسم الدخول مستخدم لشخص آخر');
  const pin = toEnDigits($('#uPin').value.trim()); if (!id && pin.length < 4) return toast('رمز الدخول 4 أرقام على الأقل'); if (pin && pin.length < 4) return toast('الرمز قصير');
  S.settings.users = S.settings.users || []; const first = !S.settings.users.length;
  const u = id ? UOBJ(id) : { id: uid(), createdAt: new Date().toISOString() };
  u.name = name; u.login = login; u.phone = $('#uP').value.trim(); u.role = first ? 'مدير النظام' : $('#uR').value;
  u.perms = u.role === 'مدير النظام' ? PERMS.map(p => p[0]) : $$('#uPerms input:checked').map(i => i.value);
  u.circles = $$('input[name=uC]:checked').map(i => i.value); if ($('#uA')) u.active = $('#uA').checked;
  if (pin) u.pinHash = await hashPin(pin); u.updatedAt = new Date().toISOString();
  if (!id) S.settings.users.push(u);
  if (u.role === 'مدير النظام' && !S.settings.users.some(x => x.role === 'مدير النظام' && x.active !== false)) { u.active = true; }
  if (!S.settings.users.some(x => x.role === 'مدير النظام' && x.active !== false)) return toast('يجب أن يبقى مدير نظام واحد مفعّل على الأقل');
  S.settings._at = new Date().toISOString();
  if (first) { CUR = u; await DB.set('session', { id: u.id, at: Date.now() }); if (!S.settings.supervisor) S.settings.supervisor = u.name; }
  audit(id ? 'تعديل' : 'إضافة', 'مستخدم', u.name, [u.role, u.circles.length ? 'الحلقات: ' + u.circles.map(cName).join('، ') : '', pin && id ? 'تغيير الرمز' : '', u.active === false ? 'موقوف' : ''].filter(Boolean).join(' — '));
  if (CUR?.id === u.id) CUR = u;
  persist(); closeModal(); afterLogin(); toast(first ? 'تم — أصبحت مدير النظام، واحفظ رمزك جيدًا' : 'تم حفظ المستخدم', 4000);
  if (!id && !first) setTimeout(() => inviteUser(u.id, pin), 400);
}
async function delUser(id) { if (!(await confirmBox('حذف هذا المستخدم؟ ستبقى سجلاته محفوظة باسمه.', 'حذف'))) return; audit('حذف', 'مستخدم', UOBJ(id)?.name || ''); markDeleted(id); S.settings.users = S.settings.users.filter(u => u.id !== id); S.settings._at = new Date().toISOString(); persist(); closeModal(); render(); }
const APP_URL = 'https://ibntymyah-ishraf.pages.dev/';
function inviteLink() { return APP_URL; }
function inviteUser(id, pin) {
  const u = UOBJ(id); if (!u) return;
  const link = inviteLink();
  const msg = `السلام عليكم ورحمة الله\nأخي الفاضل ${u.name}\nتمت إضافتك في «${S.settings.appName}» — ${S.settings.orgLeft} بصفة: ${u.role}.\n\n🔗 رابط الدخول:\n${link}\n\n👤 اسم الدخول: ${u.login || u.phone || u.name}\n🔑 رمز الدخول: ${pin || '(يُرسل لك على حدة)'}\n\nبعد فتح الرابط اختر «إضافة إلى الشاشة الرئيسية» ليصبح تطبيقًا على جوالك.\n${curName() ? '\n' + curName() : ''}`;
  modal(`<h3>📨 دعوة ${esc(u.name)}</h3><p class="muted small">يفتح المشرف الرابط من أي جهاز، ويكتب اسم الدخول والرمز، فيجد البيانات جاهزة. لا تظهر أسماء المستخدمين لأحد.</p>
  <textarea id="invT" rows="11">${esc(msg)}</textarea>
  <div class="mbtns">${u.phone ? `<a class="btn wa" target="_blank" href="https://wa.me/${intlPhone(u.phone)}?text=${encodeURIComponent(msg)}">إرسال واتساب إلى ${esc(u.name)}</a>` : `<a class="btn wa" target="_blank" href="https://wa.me/?text=${encodeURIComponent(msg)}">واتساب</a>`}<button class="btn ghost" onclick="try{navigator.clipboard.writeText($('#invT').value).then(()=>toast('تم النسخ'))}catch(e){}">📋 نسخ</button><button class="btn ghost" onclick="closeModal()">إغلاق</button></div>`);
}
/* الانضمام عبر رابط الدعوة */
async function handleJoin() {
  const m = location.hash.match(/join=([^&]+)/); if (!m) return;
  try { const j = JSON.parse(decodeURIComponent(escape(atob(m[1])))); S.settings.syncUrl = j.u; S.settings.syncKey = j.k; S.settings.autoSync = true; history.replaceState(null, '', location.pathname); toast('جارٍ جلب البيانات…', 4000); await syncPull(false); } catch (e) { toast('رابط الدعوة غير صالح'); }
}

/* ===================== دمج البيانات بين الأجهزة (بدل الاستبدال) ===================== */
const LOCAL_KEYS = ['syncUrl', 'syncKey', 'autoSync', 'lastSync'];
function mergeArr(a = [], b = [], del = {}) {
  const m = new Map(); [...a, ...b].forEach(x => { if (!x || !x.id) return; const o = m.get(x.id); if (!o || (x.updatedAt || x.createdAt || '') > (o.updatedAt || o.createdAt || '')) m.set(x.id, x); });
  return [...m.values()].filter(x => !del[x.id] || del[x.id] < (x.updatedAt || x.createdAt || ''));
}
function mergeStates(remote, local) {
  if (!remote || !remote.settings) return local;
  const del = Object.assign({}, remote.deleted || {}, local.deleted || {});
  const out = { version: 1, deleted: del };
  ['teachers', 'circles', 'students', 'records', 'recipients'].forEach(k => out[k] = mergeArr(remote[k], local[k], del));
  out.audit = mergeArr(remote.audit, local.audit).sort((a, b) => a.at.localeCompare(b.at)).slice(-AUDIT_MAX);
  const rs = remote.settings, ls = local.settings; const base = (ls._at || '') >= (rs._at || '') ? ls : rs;
  out.settings = Object.assign(DEFAULT_SETTINGS(), base);
  out.settings.users = mergeArr(rs.users, ls.users, del);
  LOCAL_KEYS.forEach(k => out.settings[k] = ls[k]);
  out.savedAt = [remote.savedAt || '', local.savedAt || ''].sort().pop();
  return out;
}
function markDeleted(id) { S.deleted = S.deleted || {}; S.deleted[id] = new Date().toISOString(); }
