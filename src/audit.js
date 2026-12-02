/* ===================== سجل العمليات (من أضاف أو عدّل أو حذف ومتى) ===================== */
const AUDIT_MAX = 5000;
const SETTING_LABELS = { appName: 'اسم التطبيق', orgLeft: 'اسم المجمع', orgRight: 'اسم الجمعية', supervisor: 'اسم المشرف', director: 'اسم مدير المجمع', year: 'العام الدراسي', term: 'الفصل الحالي', waCountry: 'رمز الدولة', logoH: 'حجم الشعار', showLogos: 'إظهار الشعارات', showHijri: 'التاريخ الهجري', requireEvidence: 'طلب الشاهد', accent: 'لون التطبيق', fontScale: 'حجم الخط', autoSign: 'التوقيع التلقائي للمشرف', autoSignDir: 'التوقيع التلقائي للمدير', visitGap: 'مدة تنبيه الزيارات', logoRight: 'شعار الجمعية', logoLeft: 'شعار المجمع', sigSup: 'توقيع المشرف', sigDir: 'توقيع المدير', criteria: 'المعايير', deduct: 'قواعد السبر', halaqatUrl: 'رابط منصة الحلقات', pinHash: 'رمز القفل' };
const KIND_OF = { teachers: 'معلم', circles: 'حلقة', students: 'طالب', recipients: 'جهة' };
function whoAmI() { return CUR ? { uid: CUR.id, name: CUR.name } : { uid: '', name: S.settings.supervisor || 'مستخدم الجهاز' }; }
function audit(action, kind, target, details = '', ref = '') {
  S.audit = S.audit || [];
  const w = whoAmI(); const now = new Date().toISOString();
  const last = S.audit[S.audit.length - 1];
  // دمج التعديلات المتتالية على نفس الشيء من نفس الشخص خلال دقيقتين (لتجنب التكرار)
  if (last && last.uid === w.uid && last.action === action && last.kind === kind && last.target === target && action === 'تعديل' && (Date.parse(now) - Date.parse(last.at)) < 120000) {
    const set = new Set([...(last.details || '').split('، '), ...String(details).split('، ')].filter(Boolean)); last.details = [...set].join('، '); last.at = now; last.updatedAt = now; return;
  }
  S.audit.push({ id: uid(), at: now, updatedAt: now, uid: w.uid, name: w.name, action, kind, target: String(target || '').slice(0, 160), details: String(details || '').slice(0, 400), ref });
  if (S.audit.length > AUDIT_MAX) S.audit = S.audit.slice(-AUDIT_MAX);
}
function diffLabels(oldObj = {}, newObj = {}, labels = {}) {
  const keys = [...new Set([...Object.keys(oldObj || {}), ...Object.keys(newObj || {})])].filter(k => !['id', 'updatedAt', 'createdAt'].includes(k));
  const nv = v => { if (v == null || v === '') return ''; if (Array.isArray(v)) return v.length ? JSON.stringify(v) : ''; if (typeof v === 'object') { if ('scores' in v) return JSON.stringify([v.scores, v.ev, v.pick || null]); return Object.keys(v).length ? JSON.stringify(v) : ''; } return String(v); };
  return keys.filter(k => nv(oldObj?.[k]) !== nv(newObj?.[k])).map(k => labels[k] || k);
}
function recFieldLabels(tplId) { const t = TPL[tplId]; const m = {}; t?.secs.forEach(s => s.f.forEach(f => m[f.k] = f.l || (f.t === 'rating' ? 'التقييم' : f.t === 'recs' ? 'التوصيات' : f.t === 'sample' ? 'سبر الطلاب' : f.t === 'files' ? 'المرفقات' : f.k))); return m; }
const PERSON_LABELS = kind => Object.fromEntries((PFIELDS[kind] || []).map(([k, l]) => [k, l]));

/* صفحة سجل العمليات */
let AF = { u: '', a: '', k: '', from: '', to: '', q: '' };
const ACTION_ICON = { 'إضافة': '🟢', 'تعديل': '🟡', 'حذف': '🔴', 'اعتماد': '✅', 'دخول': '🔑', 'خروج': '🚪', 'استيراد': '⤵', 'إرسال': '📤', 'تصدير': '📄', 'طباعة': '🖨️', 'استعادة': '♻️', 'مسح': '🗑️', 'تحديث توصية': '📌', 'مزامنة': '☁️' };
function auditList() {
  return (S.audit || []).filter(x => (!AF.u || x.uid === AF.u || (!x.uid && AF.u === '_')) && (!AF.a || x.action === AF.a) && (!AF.k || x.kind === AF.k) && (!AF.from || x.at.slice(0, 10) >= AF.from) && (!AF.to || x.at.slice(0, 10) <= AF.to) && (!AF.q || norm(x.name + ' ' + x.target + ' ' + x.details).includes(norm(AF.q)))).slice().reverse();
}
const fmtTime = iso => { const d = new Date(iso); return { d: d.toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit' }), h: fmtDate(iso.slice(0, 10)).split(' — ')[0], t: d.toLocaleTimeString('ar-SA-u-nu-latn', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) }; };
PAGES.audit = () => {
  if (!can('audit')) return `<div class="card"><p>🔒 ليست لديك صلاحية عرض سجل العمليات.</p></div>`;
  const all = S.audit || []; const list = auditList(); const show = list.slice(0, AF.n || 200);
  const names = [...new Map(all.map(x => [x.uid || '_', x.name])).entries()];
  const acts = [...new Set(all.map(x => x.action))], kinds = [...new Set(all.map(x => x.kind))];
  const today = todayISO(); const todayN = all.filter(x => x.at.slice(0, 10) === today).length;
  return `<div class="ph"><h2>📜 سجل العمليات</h2><div class="acts"><button class="btn ghost" onclick="auditReport()">🖨️ طباعة / Word / PDF</button><button class="btn ghost" onclick="exportExcel([auditSheet()],'سجل العمليات')">📗 Excel</button></div></div>
  <p class="muted small">يُسجَّل تلقائيًا كل ما يحدث في التطبيق: من أضاف أو عدّل أو حذف أو اعتمد أو أرسل أو استورد، ومتى بالتاريخ والوقت. لا يمكن تعديل هذا السجل أو حذف شيء منه من داخل التطبيق.</p>
  <div class="kpis">${kpi('📜', all.length, 'عملية مسجلة', "AF={u:'',a:'',k:'',from:'',to:'',q:''};render()")}${kpi('📅', todayN, 'اليوم', `AF.from=AF.to='${today}';render()`)}${kpi('🟢', all.filter(x => x.action === 'إضافة').length, 'إضافة', "AF.a='إضافة';render()")}${kpi('🟡', all.filter(x => x.action === 'تعديل').length, 'تعديل', "AF.a='تعديل';render()")}${kpi('🔴', all.filter(x => x.action === 'حذف').length, 'حذف', "AF.a='حذف';render()")}</div>
  <div class="filters card">
    <select onchange="AF.u=this.value;render()"><option value="">كل المستخدمين</option>${names.map(([id, n]) => `<option value="${id}" ${AF.u === id ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
    <select onchange="AF.a=this.value;render()"><option value="">كل العمليات</option>${acts.map(a => `<option ${AF.a === a ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select>
    <select onchange="AF.k=this.value;render()"><option value="">كل الأنواع</option>${kinds.map(a => `<option ${AF.k === a ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select>
    <input type="date" value="${AF.from}" onchange="AF.from=this.value;render()" title="من"><input type="date" value="${AF.to}" onchange="AF.to=this.value;render()" title="إلى">
    <input placeholder="بحث…" value="${esc(AF.q)}" onchange="AF.q=this.value;render()"><button class="btn sm ghost" onclick="AF={u:'',a:'',k:'',from:'',to:'',q:''};render()">مسح</button>
  </div>
  <div class="card"><p class="muted small">${list.length} عملية${list.length > show.length ? ` — يُعرض أحدث ${show.length}` : ''}</p><div class="tblwrap"><table class="ltbl audit"><thead><tr><th>التاريخ</th><th>الوقت</th><th>المستخدم</th><th>العملية</th><th>النوع</th><th>العنصر</th><th>التفاصيل</th></tr></thead><tbody>
  ${show.map(x => { const t = fmtTime(x.at); return `<tr class="a-${esc(x.action)}"><td class="nowrap">${esc(t.d)}<div class="muted small">${esc(t.h)}</div></td><td class="nowrap" dir="ltr" style="text-align:right">${esc(t.t)}</td><td><b>${esc(x.name)}</b></td><td class="nowrap">${ACTION_ICON[x.action] || '•'} ${esc(x.action)}</td><td>${esc(x.kind)}</td><td>${x.ref && R(x.ref) ? `<a href="#" onclick="openRecord('${x.ref}');return false">${esc(x.target)}</a>` : esc(x.target)}</td><td class="small">${esc(x.details)}</td></tr>`; }).join('') || '<tr><td colspan="7" class="muted">لا توجد عمليات مطابقة</td></tr>'}
  </tbody></table></div>${list.length > show.length ? `<button class="btn sm ghost" onclick="AF.n=(AF.n||200)+300;render()">عرض المزيد</button>` : ''}</div>`;
};
function auditSheet() { return { name: 'سجل العمليات', rows: [['التاريخ', 'الوقت', 'المستخدم', 'العملية', 'النوع', 'العنصر', 'التفاصيل'], ...auditList().map(x => { const t = fmtTime(x.at); return [t.d, t.t, x.name, x.action, x.kind, x.target, x.details]; })] }; }
function auditReport() {
  const list = auditList();
  showReport({ title: 'سجل العمليات ' + todayISO(), landscape: true, body: `<div class="doc-title">سجل العمليات</div><div class="doc-sub">${AF.from || AF.to ? `الفترة: ${AF.from || 'البداية'} — ${AF.to || 'الآن'} — ` : ''}عدد العمليات: ${list.length}</div>
  <table class="dtbl"><thead><tr><th class="n">م</th><th>التاريخ</th><th>الوقت</th><th>المستخدم</th><th>العملية</th><th>النوع</th><th>العنصر</th><th>التفاصيل</th></tr></thead><tbody>${list.slice(0, 2000).map((x, i) => { const t = fmtTime(x.at); return `<tr><td class="n">${i + 1}</td><td>${esc(t.d)}</td><td>${esc(t.t)}</td><td>${esc(x.name)}</td><td>${esc(x.action)}</td><td>${esc(x.kind)}</td><td>${esc(x.target)}</td><td>${esc(x.details)}</td></tr>`; }).join('')}</tbody></table>${signBlock(['مدير النظام', 'مدير المجمع'], {})}`, excel: () => [auditSheet()] });
}
