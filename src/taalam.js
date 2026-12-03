/* ===================== استمارات تقييم جمعية تعلم ===================== */
SCALES.s5 = { name: 'سلم جمعية تعلم (5 – 1، لم ينفذ)', na: false, levels: [
  { v: 5, l: '5', c: '#0f7b4a', d: 'حقق المعلم المهارة المطلوبة بتميز' },
  { v: 4, l: '4', c: '#2c8fc4', d: 'حقق المعلم المهارة المطلوبة' },
  { v: 3, l: '3', c: '#5b8c2a', d: 'حقق المهارة بالحد الأدنى' },
  { v: 2, l: '2', c: '#d99a16', d: 'أدى المهارة، ولكن لم يتحقق جزء من المهارة المطلوبة' },
  { v: 1, l: '1', c: '#c0392b', d: 'لم يحقق المهارة المطلوبة' },
  { v: 0, l: 'لم ينفذ', c: '#7f8c8d', d: 'لم يتم تنفيذ المؤشر' }
]};
SCALES.yn = { name: 'يوجد / لا يوجد', na: false, levels: [{ v: 1, l: 'يوجد', c: '#0f7b4a', d: 'يوجد' }, { v: 0, l: 'لا يوجد', c: '#c0392b', d: 'لا يوجد' }] };

Object.assign(DEFAULT_CRITERIA, {
  taalam_teacher: { title: 'استمارة قياس أداء معلم/ـة (القرآن)', scale: 's5', text:
`# تلاوة المعلم/ـة
إتمام الحركات | يميز النطق الصحيح للحركات والأحرف المدية ويصوب للدارسين عند القراءة
أحكام الميم والنون الساكنة والتنوين | يتقن أحكام الميم والنون الساكنتين والتنوين
أحكام المدود | يتقن أزمنة المدود عند القراءة ويعرّف أنواعها
نطق همزة الوصل والقطع | يفرق عند النطق بين همزة الوصل والقطع وينبه الدارسين عليها عند الابتداء وعند الوصل والفرق بينهما
الوقف والابتداء | يميز عند القراءة مواضع الوقف ومواضع عدم الوقف ومواضع الابتداء ومواضع عدم الابتداء
# إدارة الحلقة
التخطيط | الالتزام بزمن التسميع واستيفاء جميع الدارسين بالعدل
مراجعة المكتسبات السابقة | يقسّم وقت المراجعة بالتساوي بين الدارسين، وينتقي الأسلوب المناسب لمستوى الدارسين
العرض | يفعّل السجلات التعليمية
العرض | يفعّل القراءة الجماعية بالترديد مع الدارسين، ثم القراءة الفردية لطلاب التلقين
العرض | يصحح خطأ الدارسين بطريقة إيجابية ووفق آلية صحيحة ويشرك الدارسين في تصحيح الخطأ
العرض | تنوّع أساليب التعزيز (الثناء، الدعاء، لوحات الشرف، الهدايا العينية.. إلخ)
العرض | ترتيب جلوس الطلاب بشكل منظم، وضبطهم
الواجب | التأكيد على أهمية الاستماع إلى المقرئ ما لا يقل عن ثلاث مرات - أو حسب حاجة الفئة - قبل الشروع في الحفظ
السمات الشخصية | الالتزام بسمت معلم القرآن والتقيّد بالمظهر اللائق
السمات الشخصية | التعامل الجيد والخلق الحسن مع الجميع (الإدارة، الزملاء، الدارسين)
السمات الشخصية | تقبل التوجيهات وتنفيذ التوصيات
السمات الشخصية | يقدّر المسؤولية
جوانب تميز | الاعتناء بالموهوبين، وترشيح المتميزين للمشاركة في المسابقات الداخلية والخارجية` },
  taalam_sup: { title: 'استمارة تقييم أداء المشرف/ـة التربوي', scale: 's5', text:
`# التفكير الاستراتيجي
إعداد خطة إشرافية فصلية واضحة ومؤشرة بالأهداف
مواءمة الخطة مع خطة الجمعية والفرع
توثيق الأعمال والتقارير بالشواهد
الالتزام بتنفيذ الخطة بنسبة لا تقل عن 80%
# المهارات القيادية
إدارة الزيارات الإشرافية باحترافية وتنظيم
معالجة المشكلات التربوية بقرارات مناسبة
تفعيل التقنية في الإشراف والمتابعة
# ممارسة الأساليب الإشرافية
التنويع في الأساليب الإشرافية (زيارة، لقاء فردي، ورشة...)
تقديم تغذية راجعة مكتوبة وبنّاءة
متابعة أثر التوجيه على أداء المعلم
إعداد تقارير تحليلية دقيقة عن الأداء
# تقويم أداء المعلمين
دقة تقويم أداء المعلمين
متابعة نتائج الطلاب وربطها بأداء المعلم
يساند المعلم في التقويم الذاتي
# التطوير المهني المستمر
حضور البرامج التدريبية ذات العلاقة
نقل أثر التدريب للميدان
تقديم مبادرة تطويرية واحدة على الأقل خلال العام
# الانضباط المهني والالتزام
الالتزام بالمواعيد والتقارير
التعاون مع الإدارة والزملاء
الالتزام باللوائح والسياسات` },
  taalam_entity: { title: 'استمارة تقييم جهة تعليمية — العملية التعليمية', scale: 'yn', text:
`# العملية التعليمية
وجود لوحة باسم الجهة في مكان بارز
الخطط التعليمية للجهة
المناهج المعتمدة في أنشطة الجهة التعليمية
استمارات تقييم للطاقم التعليمي
نماذج تقارير الجهة التعليمية
قاعدة بيانات للجهة التعليمية
توفر الوسائل التعليمية التقنية والأجهزة اللازمة
مناسبة المبنى للعملية التعليمية
مناسبة الفصول للعملية التعليمية` }
});
if (typeof S !== 'undefined') Object.keys(DEFAULT_CRITERIA).forEach(k => { if (S.settings.criteria && !S.settings.criteria[k]) S.settings.criteria[k] = { ...DEFAULT_CRITERIA[k] }; });

BND_NAMES[6] = 'استمارات تقييم جمعية تعلم';
const TA_BRANCH = 'الخبر والدمام';
const TA_TERMS = ['الفصل الدراسي الأول', 'الفصل الدراسي الثاني', 'الفصل الدراسي الثالث', 'الفصل الصيفي'];

TEMPLATES.push(
  { id: 'T-1', b: 6, icon: '🏛️', title: 'استمارة تقييم جهة تعليمية', aud: 'general', custom: 'entity', sign: ['المشرف المقيّم'],
    secs: [
      { title: 'بيانات الجهة والزيارة', f: [
        { k: 'branch', l: 'الفرع', t: 'text', def: TA_BRANCH }, { k: 'term', l: 'الفصل الدراسي', t: 'select', o: TA_TERMS, def: 'term' },
        { k: 'date', l: 'تاريخ الزيارة', t: 'date', req: 1 }, { k: 'day', l: 'اليوم', t: 'text', auto: 'dayName' },
        { k: 'hayy', l: 'الحي', t: 'text' }, { k: 'vno', l: 'رقم الزيارة', t: 'number', auto: 'visitNoTpl' },
        { k: 'entity', l: 'اسم الجهة', t: 'text', def: 'org', req: 1 }, { k: 'entSup', l: 'مشرف الجهة', t: 'text' },
        { k: 'phone', l: 'رقم التواصل', t: 'text' }, { k: 'stages', l: 'المراحل التعليمية في الجهة', t: 'text' },
        { k: 'admins', l: 'عدد الطاقم الإداري', t: 'number' }, { k: 'total', l: 'المجموع', t: 'number' }
      ]},
      { title: 'عدد الحلقات أو الفصول', f: [
        { k: 'pM', l: 'الصباح', t: 'number' }, { k: 'pA', l: 'العصر', t: 'number' }, { k: 'pG', l: 'المغرب', t: 'number' }, { k: 'pI', l: 'العشاء', t: 'number' }
      ]},
      { title: 'التصنيف', f: [{ k: 'staff', t: 'matrix', rows: ['سعودي', 'غير سعودي'], cols: ['عدد الطلاب', 'عدد المعلمين', 'عدد المشرفين'] }] },
      { title: 'العملية التعليمية', f: [{ k: 'rating', t: 'rating', set: 'taalam_entity' }] },
      { title: 'الخلاصة', tools: ['genFromRating'], f: [
        { k: 'strengths', l: 'نقاط قوة', t: 'textarea' }, { k: 'improve', l: 'نقاط تحتاج تحسين', t: 'textarea' }, { k: 'other', l: 'أخرى', t: 'textarea' },
        { k: 'recs', t: 'recs', l: 'التوصيات (للمتابعة حتى المعالجة)' }
      ]}
    ]},
  { id: 'T-2', b: 6, icon: '🧭', title: 'استمارة تقييم أداء المشرف/ـة التربوي', aud: 'general', custom: 'sup', sign: ['مدير الشؤون التعليمية', 'المشرف التربوي', 'مدير الفرع'],
    secs: [
      { title: 'البيانات', f: [
        { k: 'branch', l: 'الفرع', t: 'text', def: TA_BRANCH }, { k: 'supName', l: 'اسم المشرف/ـة', t: 'text', def: 'me', req: 1 },
        { k: 'date', l: 'تاريخ التقييم', t: 'date', req: 1 }, { k: 'term', l: 'الفصل الدراسي', t: 'select', o: TA_TERMS, def: 'term' }
      ]},
      { title: 'المهارات والمؤشرات (كل مؤشر من 5 — المجموع من 100)', f: [{ k: 'rating', t: 'rating', set: 'taalam_sup' }, { k: 'tot', t: 'tatotal' }] },
      { title: 'الخلاصة', tools: ['genFromRating'], f: [
        { k: 'strengths', l: 'نقاط القوة', t: 'textarea' }, { k: 'improve', l: 'نقاط الضعف', t: 'textarea' }, { k: 'advice', l: 'التوجيهات والتوصيات', t: 'textarea' },
        { k: 'mgrEdu', l: 'مدير الشؤون التعليمية', t: 'text' }, { k: 'mgrBranch', l: 'مدير الفرع', t: 'text' }
      ]}
    ]},
  { id: 'T-3', b: 6, icon: '📗', title: 'استمارة قياس أداء معلم/ـة (القرآن)', aud: 'teacher', custom: 'teacher', sign: ['المشرف المقيّم'],
    secs: [
      { title: 'بيانات الزيارة', f: [
        { k: 'branch', l: 'الفرع', t: 'text', def: TA_BRANCH }, { k: 'entity', l: 'اسم الجهة', t: 'text', def: 'org' },
        { k: 'teacher', l: 'اسم المعلم/ـة', t: 'teacher', req: 1 }, { k: 'circle', l: 'الحلقة', t: 'circle' },
        { k: 'activity', l: 'نشاط المعلم/ـة', t: 'select', o: ['حلقات القرآن الكريم', 'حلقات الكبار', 'حلقات الصغار', 'القاعدة النورانية', 'التلقين', 'الإقراء', 'أخرى'] },
        { k: 'date', l: 'تاريخ الزيارة', t: 'date', req: 1 }, { k: 'day', l: 'اليوم', t: 'text', auto: 'dayName' },
        { k: 'vno', l: 'رقم الزيارة', t: 'number', auto: 'visitNoTpl' }, { k: 'license', l: 'رقم الرخصة', t: 'text' },
        { k: 'vtype', l: 'نوع الزيارة', t: 'select', o: ['استطلاعية', 'توجيهية', 'تقويمية'], req: 1 }
      ]},
      { title: 'تلاوة المعلم/ـة وإدارة الحلقة (كل مؤشر من 5)', f: [{ k: 'rating', t: 'rating', set: 'taalam_teacher' }] },
      { title: 'نماذج مستوى حفظ طالبين وتجويدهم بشكل منفرد (3 درجات للحفظ ودرجتان للتجويد)', f: [{ k: 'models', t: 'models' }, { k: 'tot', t: 'tatotal' }] },
      { title: 'الخلاصة', tools: ['genFromRating'], f: [
        { k: 'strengths', l: 'نقاط القوة', t: 'textarea' }, { k: 'improve', l: 'نقاط الضعف', t: 'textarea' }, { k: 'advice', l: 'التوجيهات والتوصيات', t: 'textarea' },
        { k: 'recs', t: 'recs', l: 'التوصيات للمتابعة حتى المعالجة' }
      ]}
    ]}
);
['T-1', 'T-2', 'T-3'].forEach(id => TPL[id] = TEMPLATES.find(t => t.id === id));
BNOD[0].ev[2].tpl.push('T-1'); BNOD[1].ev[0].tpl.push('T-3');

/* الدرجة من 100 */
function taScore(rec) {
  const v = rec.data.rating; if (!v || !v.snap) return null;
  let sum = 0, n = 0, rated = 0; v.snap.forEach((d, di) => d.items.forEach((_, ii) => { n++; const s = v.scores[`${di}-${ii}`]; if (typeof s === 'number') { sum += s; rated++; } }));
  if (!rated) return null;
  if (rec.tpl === 'T-1') { const pct = sum / n * 100; return { pct, sum, max: n, grade: gradeOf(pct), cnt: rated, dom: ratingResult(v)?.dom }; }
  let total;
  if (rec.tpl === 'T-3') { const mp = (rec.data.models || []).reduce((a, m) => a + (num(m.hifz) || 0) + (num(m.tajweed) || 0), 0); total = sum * 90 / (5 * n) + mp; }
  else total = sum * 100 / (5 * n);
  total = Math.round(total * 10) / 10;
  return { pct: total, sum: total, max: 100, grade: gradeOf(total), cnt: rated, dom: ratingResult(v)?.dom };
}
const _recScoreOrig = recScore;
recScore = function (rec) { if (TPL[rec.tpl]?.custom) return taScore(rec); return _recScoreOrig(rec); };

/* حقول التحرير الخاصة */
function matrixEdit(f, rec) {
  const v = rec.data[f.k] = rec.data[f.k] || {};
  return `<div class="tblwrap"><table class="etbl" style="min-width:420px"><thead><tr><th>التصنيف</th>${f.cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${f.rows.map((r, ri) => `<tr><td><b>${esc(r)}</b></td>${f.cols.map((c, ci) => `<td><input type="number" min="0" data-mx="${f.k}" data-r="${ri}" data-c="${ci}" value="${esc(v[ri + '-' + ci])}"></td>`).join('')}</tr>`).join('')}
  <tr><td class="muted">المجموع</td>${f.cols.map((c, ci) => `<td class="score">${f.rows.reduce((a, _, ri) => a + (num(v[ri + '-' + ci]) || 0), 0)}</td>`).join('')}</tr></tbody></table></div>`;
}
function modelsEdit(f, rec) {
  const v = rec.data[f.k] = rec.data[f.k] || [{}, {}];
  const sts = rec.data.circle ? studentsOf(rec.data.circle) : [];
  return `<datalist id="mdl_st">${sts.map(s => `<option value="${esc(s.name)}">`).join('')}</datalist><div class="tblwrap"><table class="etbl" style="min-width:520px"><thead><tr><th>النموذج</th><th>اسم الطالب / المقطع</th><th>الحفظ (من 3)</th><th>التجويد (من 2)</th><th>المجموع (من 5)</th></tr></thead><tbody>
  ${v.map((m, i) => `<tr><td><b>${i === 0 ? 'النموذج الأول' : 'النموذج الثاني'}</b></td><td><input list="mdl_st" data-md="${f.k}" data-r="${i}" data-c="name" value="${esc(m.name)}" placeholder="اسم الطالب — المقطع المسموع"></td>
  <td><select data-md="${f.k}" data-r="${i}" data-c="hifz"><option value=""></option>${[3, 2.5, 2, 1.5, 1, .5, 0].map(n => `<option ${String(m.hifz) === String(n) ? 'selected' : ''}>${n}</option>`).join('')}</select></td>
  <td><select data-md="${f.k}" data-r="${i}" data-c="tajweed"><option value=""></option>${[2, 1.5, 1, .5, 0].map(n => `<option ${String(m.tajweed) === String(n) ? 'selected' : ''}>${n}</option>`).join('')}</select></td>
  <td class="score">${m.hifz !== undefined && m.hifz !== '' || m.tajweed ? (num(m.hifz) || 0) + (num(m.tajweed) || 0) : ''}</td></tr>`).join('')}</tbody></table></div>`;
}
function totalEdit(rec) { const s = taScore(rec); return `<div class="rt-total" style="font-size:1.05rem">المجموع: <b>(${s ? s.pct : '—'}) من (100) درجة</b>${s ? ` — <span class="pill" style="background:${s.grade.c}">${s.grade.l}</span>` : ''}</div>`; }
function refreshTotals() { if (!ED) return; TPL[ED.rec.tpl].secs.forEach(s => s.f.forEach(f => { if (f.t === 'tatotal' || f.t === 'models' || f.t === 'matrix') refreshField(f.k); })); }

/* ===================== الطباعة بنفس شكل الاستمارات وألوانها ===================== */
const TA = { navy: '#24384c', gold: '#c39b56', gray: '#e1e2e6', gray2: '#cfd0d6', white: '#ffffff', line: '#5d6670' };
function tc(html, o = {}) {
  const bg = o.bg || TA.white, fg = o.fg || (bg === TA.navy || bg === TA.gold ? '#ffffff' : '#1d1d1d');
  return `<td${o.cs ? ` colspan="${o.cs}"` : ''}${o.rs ? ` rowspan="${o.rs}"` : ''} data-bg="${bg}" data-fg="${fg}"${o.b ? ' data-b="1"' : ''}${o.center ? ' align="center"' : ''} class="${o.cls || ''}" style="background:${bg};color:${fg};${o.b ? 'font-weight:bold;' : ''}${o.center ? 'text-align:center;' : ''}${o.w ? 'width:' + o.w + ';' : ''}${o.h ? 'height:' + o.h + ';' : ''}${o.fs ? 'font-size:' + o.fs + ';' : ''}">${html === '' || html == null ? '&nbsp;' : html}</td>`;
}
const tbl = (rows, cls = '') => `<table class="tfm ${cls}" style="width:100%;border-collapse:collapse;margin:0 0 6px">${rows.map(r => `<tr>${r}</tr>`).join('')}</table>`;
const ck = on => on ? '☑' : '☐';
const hijri = iso => { if (!iso) return ''; try { return new Date(iso + 'T12:00:00').toLocaleDateString('ar-SA-u-ca-islamic-umalqura-nu-latn', { year: 'numeric', month: '2-digit', day: '2-digit' }) + 'هـ'; } catch (e) { return iso; } };
function taHeader() { return `<table class="dhead tfh" width="100%"><tr><td align="center" class="hc" style="text-align:center;border:none"><img src="${logoR()}" height="78" style="height:78px"></td></tr></table>`; }
function taSig(role, rec, blank) { const s = blank ? null : sigFor(role, rec); return s ? `<img src="${s}" height="40" style="height:40px">` : ''; }
function splitSkill(it) { const i = it.indexOf('|'); return i < 0 ? { s: '', t: it } : { s: it.slice(0, i).trim(), t: it.slice(i + 1).trim() }; }
function gradeRows(v, blank, withSkill, domHead) {
  // صفوف مؤشرات بسلم 5..1 ولم ينفذ مع دمج المهارات المتكررة
  const sc = SCALES.s5; let html = [];
  v.snap.forEach((d, di) => {
    const items = d.items.map((it, ii) => Object.assign(splitSkill(it), { key: `${di}-${ii}` }));
    if (domHead) html.push(domHead(d, di));
    items.forEach((x, i) => {
      const s = blank ? undefined : v.scores[x.key]; let row = '';
      if (withSkill) {
        const first = i === 0 || items[i - 1].s !== x.s; const span = items.slice(i).findIndex((y, j) => j > 0 && y.s !== x.s); const rs = span < 0 ? items.length - i : span;
        if (first) row += tc(esc(x.s || d.name), { bg: TA.navy, b: 1, rs: rs > 1 ? rs : 0, w: '16%', center: 1, fs: '10.5pt' });
      } else if (i === 0) row += tc(esc(d.name), { bg: TA.gold, b: 1, rs: items.length, w: '16%', center: 1, fs: '10.5pt' });
      row += tc(esc(x.t), { bg: i % 2 ? TA.gray : TA.gray2, center: 1, fs: '10pt' });
      [5, 4, 3, 2, 1, 0].forEach(n => row += tc(s === n ? '✔' : '', { center: 1, w: n === 0 ? '6%' : '3.4%', cls: 'mark', fs: '11pt', b: 1 }));
      row += tc(typeof s === 'number' ? esc(sc.levels.find(l => l.v === s)?.d || '') : '', { w: '15%', fs: '8.5pt' });
      html.push(row);
    });
  });
  return html;
}
const scaleHead = (label) => tc(label, { bg: TA.gold, b: 1, center: 1 }) + [5, 4, 3, 2, 1].map(n => tc(n, { bg: TA.navy, b: 1, center: 1, cls: 'lvh' })).join('') + tc('لم ينفذ', { bg: TA.navy, b: 1, center: 1, fs: '9pt' }) + tc('وصف دلالة التقييم', { bg: TA.navy, b: 1, center: 1, fs: '9pt' });
const noteBox = () => `<table class="tfm" style="width:100%;border-collapse:collapse;margin-top:6px"><tr>${tc('تنبيه', { bg: TA.gold, b: 1, center: 1, w: '10%' })}${tc('يتم تحديد مستوى أداء المعلم على النحو التالي', { bg: TA.navy, b: 1 })}</tr><tr>${tc('<b>5</b> حقق المعلم المهارة المطلوبة بتميز &nbsp;&nbsp; <b>4</b> حقق المعلم المهارة المطلوبة &nbsp;&nbsp; <b>3</b> حقق المهارة بالحد الأدنى<br><b>2</b> أدى المعلم المهارة، ولكن لم يتحقق جزء من المهارة المطلوبة &nbsp;&nbsp; <b>1</b> لم يحقق المعلم المهارة المطلوبة<br>• وفي نماذج مستوى الطالبين <b>3</b> درجات للحفظ ودرجتين للتجويد &nbsp;&nbsp; • لم ينفذ: أي لم يتم تنفيذ المؤشر', { cs: 2, fs: '9.5pt' })}</tr></table>`;
function ensureSnap(rec, setId) { let v = rec.data.rating; if (!v || !v.snap) { const c = getCriteria(setId); v = { snap: c.domains, scale: c.scale, scores: {}, ev: {} }; } return v; }
const val = (rec, k, blank) => blank ? '' : esc(rec.data[k] ?? '');

function taTeacherDoc(rec, blank) {
  const d = rec.data, v = ensureSnap(rec, 'taalam_teacher'); const s = blank ? null : taScore(rec);
  const G = (t) => tc(t, { bg: TA.gold, b: 1, center: 1, w: '13%' }), W = (x) => tc(x, { bg: TA.gray });
  let h = taHeader();
  h += tbl([tc('استمارة قياس أداء معلم/ـة (القرآن)', { bg: TA.navy, b: 1, center: 1, cs: 5, fs: '14pt' })]);
  h += tbl([
    G('الفرع') + W(val(rec, 'branch', blank)) + G('اليوم') + W(blank ? '' : esc(d.day || dayName(d.date))) + tc('نوع الزيارة', { bg: TA.gold, b: 1, center: 1, w: '16%' }),
    G('اسم الجهة') + W(val(rec, 'entity', blank)) + G('تاريخ الزيارة') + W(blank ? '' : hijri(d.date)) + tc(`${ck(!blank && d.vtype === 'استطلاعية')} استطلاعية`, {}),
    G('اسم المعلم/ـة') + W(blank ? '' : esc(tName(d.teacher))) + G('رقم الزيارة') + W(val(rec, 'vno', blank)) + tc(`${ck(!blank && d.vtype === 'توجيهية')} توجيهية`, {}),
    G('نشاط المعلم/ـة') + W(val(rec, 'activity', blank)) + G('رقم الرخصة') + W(val(rec, 'license', blank)) + tc(`${ck(!blank && d.vtype === 'تقويمية')} تقويمية`, {})
  ]);
  const doms = v.snap;
  const part = (di, title, tl) => { const sub = Object.assign({}, v, { snap: [doms[di]] }); const keyFix = { scores: {}, ev: {} }; doms[di].items.forEach((_, ii) => { keyFix.scores[`0-${ii}`] = v.scores[`${di}-${ii}`]; }); sub.scores = keyFix.scores;
    return [tc(title, { bg: TA.navy, b: 1, center: 1, cs: 2, fs: '12pt' }) + tc(tl, { bg: TA.navy, b: 1, center: 1, cs: 7 }), tc('المهارة', { bg: TA.gold, b: 1, center: 1 }) + scaleHead('المؤشرات'), ...gradeRows(sub, blank, true)]; };
  if (doms[0]) h += tbl(part(0, doms[0].name, 'التقييم(100)'));
  let rows2 = doms[1] ? part(1, doms[1].name, 'التقييم') : [];
  const md = blank ? [{}, {}] : (d.models || [{}, {}]);
  md.forEach((m, i) => rows2.push((i === 0 ? tc('نماذج مستوى حفظ طالبين وتجويدهم بشكل منفرد', { bg: TA.navy, b: 1, center: 1, rs: md.length, fs: '9.5pt' }) : '') + tc(`${i === 0 ? 'النموذج الأول/' : 'النموذج الثاني/'} ${esc(m.name || '')}`, { bg: TA.gray }) + tc(blank ? '' : (m.hifz !== undefined && m.hifz !== '' ? `حفظ: ${m.hifz}/3 — تجويد: ${m.tajweed || 0}/2 = <b>${(num(m.hifz) || 0) + (num(m.tajweed) || 0)}</b> من 5` : ''), { cs: 7, center: 1, fs: '9.5pt' })));
  if (rows2.length) h += tbl(rows2);
  const L = (t) => tc(t, { bg: TA.gold, b: 1, center: 1, w: '20%' });
  h += tbl([
    tc('المجموع من 100', { bg: TA.navy, b: 1, center: 1, w: '20%', fs: '12pt' }) + tc(`( ${s ? s.pct : '&nbsp;&nbsp;&nbsp;&nbsp;'} ) من ( 100 ) درجة`, { bg: TA.navy, b: 1, center: 1, cs: 3, fs: '12pt' }),
    L('نقاط القوة') + tc(blank ? '' : nl2br(d.strengths), { bg: TA.gray, cs: 3, h: '34px' }),
    L('نقاط الضعف') + tc(blank ? '' : nl2br(d.improve), { cs: 3, h: '34px' }),
    L('التوجيهات والتوصيات') + tc(blank ? '' : nl2br(d.advice), { bg: TA.gray, cs: 3, h: '34px' }),
    L('المشرف المقيّم') + tc(blank ? '' : esc(rec.createdByName || curName()), {}) + tc('التوقيع', { bg: TA.gold, b: 1, center: 1, w: '10%' }) + tc(taSig('المشرف', rec, blank), { center: 1, w: '22%' })
  ]);
  return `<div class="taform">${h}${noteBox()}</div>`;
}
function taSupDoc(rec, blank) {
  const d = rec.data, v = ensureSnap(rec, 'taalam_sup'); const s = blank ? null : taScore(rec);
  let h = `<table class="dhead tfh" width="100%"><tr><td style="border:none;text-align:right" align="right"><img src="${logoR()}" height="70" style="height:70px"></td></tr></table>`;
  h += tbl([tc('استمارة تقييم أداء المشرف/ـة التربوي', { bg: TA.navy, b: 1, center: 1, cs: 2, fs: '13pt' }),
    tc('الفرع', { bg: TA.gold, b: 1, center: 1, w: '22%' }) + tc(val(rec, 'branch', blank), { bg: TA.gray }),
    tc('اسم المشرف/ـة', { bg: TA.gold, b: 1, center: 1 }) + tc(val(rec, 'supName', blank), { bg: TA.gray })]);
  const rows = [tc('المهارات', { bg: TA.navy, b: 1, center: 1 }) + tc('المؤشرات', { bg: TA.navy, b: 1, center: 1 }) + [5, 4, 3, 2, 1].map(n => tc(n, { bg: TA.navy, b: 1, center: 1 })).join('') + tc('لم ينفذ', { bg: TA.navy, b: 1, center: 1, fs: '9pt' }) + tc('وصف دلالة التقييم', { bg: TA.navy, b: 1, center: 1, fs: '9pt' }), ...gradeRows(v, blank, false)];
  rows.push(tc('المجموع من 100', { bg: TA.navy, b: 1, center: 1 }) + tc(`( ${s ? s.pct : '&nbsp;&nbsp;&nbsp;'} ) من ( 100 ) درجة`, { bg: TA.navy, b: 1, center: 1, cs: 8 }));
  h += tbl(rows);
  const L = t => tc(t, { bg: TA.gold, b: 1, center: 1, w: '22%' });
  h += tbl([L('نقاط القوة') + tc(blank ? '' : nl2br(d.strengths), { h: '30px' }), L('نقاط الضعف') + tc(blank ? '' : nl2br(d.improve), { h: '30px' }), L('التوجيهات والتوصيات') + tc(blank ? '' : nl2br(d.advice), { h: '30px' })]);
  const N = t => tc(t, { bg: TA.navy, b: 1, center: 1, w: '22%' });
  h += tbl([
    N('مدير الشؤون التعليمية') + tc(val(rec, 'mgrEdu', blank), { w: '40%' }) + N('التوقيع') + tc(taSig('مدير الشؤون التعليمية', rec, blank), { center: 1 }),
    N('المشرف التربوي') + tc(blank ? '' : esc(d.supName || ''), {}) + N('التوقيع') + tc(taSig('المشرف التربوي', rec, blank), { center: 1 }),
    N('مدير الفرع') + tc(val(rec, 'mgrBranch', blank), {}) + N('التوقيع') + tc(taSig('مدير الفرع', rec, blank), { center: 1 })
  ]);
  return `<div class="taform">${h}${noteBox().replace(/أداء المعلم/g, 'الأداء').replace('حقق المعلم المهارة المطلوبة بتميز', 'حقق المهارة المطلوبة بتميز')}</div>`;
}
function taEntityDoc(rec, blank) {
  const d = rec.data, v = ensureSnap(rec, 'taalam_entity');
  const G = t => tc(t, { bg: TA.gold, b: 1, center: 1, w: '14%' }), W = (x, cs) => tc(x, { bg: TA.gray, cs });
  let h = taHeader();
  h += tbl([tc('استمارة تقييم جهة تعليمية', { bg: TA.navy, b: 1, center: 1, cs: 6, fs: '14pt' }),
    G('الفرع') + W(val(rec, 'branch', blank)) + G('الفصل الدراسي') + W(val(rec, 'term', blank)) + G('اليوم') + W(blank ? '' : esc(d.day || dayName(d.date))),
    G('الحي') + W(val(rec, 'hayy', blank)) + G('رقم الزيارة') + W(val(rec, 'vno', blank)) + G('تاريخ الزيارة') + W(blank ? '&nbsp;&nbsp;&nbsp;&nbsp;14هـ' : hijri(d.date)),
    G('اسم الجهة') + W(val(rec, 'entity', blank), 5),
    G('مشرف الجهة') + W(val(rec, 'entSup', blank), 3) + G('رقم التواصل') + W(val(rec, 'phone', blank)),
    G('المراحل التعليمية في الجهة') + W(val(rec, 'stages', blank)) + G('عدد الطاقم الإداري') + W(val(rec, 'admins', blank)) + G('المجموع') + W(val(rec, 'total', blank)),
    G('عدد الحلقات أو الفصول') + tc(`الصباح/ ${val(rec, 'pM', blank)}`, { bg: TA.gray }) + tc(`العصر/ ${val(rec, 'pA', blank)}`, { bg: TA.gray }) + tc(`المغرب/ ${val(rec, 'pG', blank)}`, { bg: TA.gray, cs: 2 }) + tc(`العشاء/ ${val(rec, 'pI', blank)}`, { bg: TA.gray })
  ]);
  const m = d.staff || {};
  h += tbl([tc('التصنيف', { bg: TA.gold, b: 1, center: 1, w: '40%' }) + ['عدد الطلاب', 'عدد المعلمين', 'عدد المشرفين'].map(c => tc(c, { bg: TA.navy, b: 1, center: 1 })).join(''),
    ...['سعودي', 'غير سعودي'].map((r, ri) => tc(r, { bg: TA.gold, b: 1, center: 1 }) + [0, 1, 2].map(ci => tc(blank ? '' : esc(m[ri + '-' + ci] ?? ''), { bg: ri ? TA.white : TA.gray, center: 1 })).join(''))]);
  const rows = [tc('العملية التعليمية', { bg: TA.navy, b: 1, center: 1, cs: 3, fs: '13pt' }), tc('البنــود', { bg: TA.gold, b: 1, center: 1, w: '40%' }) + tc('يوجــد', { bg: TA.gold, b: 1, center: 1 }) + tc('لا يوجــد', { bg: TA.gold, b: 1, center: 1 })];
  v.snap.forEach((dm, di) => dm.items.forEach((it, ii) => { const s = blank ? undefined : v.scores[`${di}-${ii}`]; rows.push(tc(esc(it), { bg: TA.navy, b: 1, center: 1, fs: '10.5pt' }) + tc(s === 1 ? '✔' : '', { bg: ii % 2 ? TA.gray : TA.white, center: 1, cls: 'mark', b: 1 }) + tc(s === 0 ? '✔' : '', { bg: ii % 2 ? TA.gray : TA.white, center: 1, cls: 'mark', b: 1 })); }));
  [['نقاط قوة', 'strengths'], ['نقاط تحتاج تحسين', 'improve'], ['أخرى', 'other']].forEach(([l, k]) => rows.push(tc(l, { bg: TA.navy, b: 1, center: 1, h: '62px', fs: '12pt' }) + tc(blank ? '' : nl2br(d[k]), { bg: TA.gray, cs: 2 })));
  h += tbl(rows);
  h += tbl([tc('المشرف المقيّم', { bg: TA.navy, b: 1, center: 1, w: '20%' }) + tc(blank ? '' : esc(rec.createdByName || curName()), { w: '40%' }) + tc('التوقيع', { bg: TA.navy, b: 1, center: 1, w: '12%' }) + tc(taSig('المشرف المقيّم', rec, blank), { center: 1 })]);
  return `<div class="taform">${h}</div>`;
}
const TA_DOCS = { teacher: taTeacherDoc, sup: taSupDoc, entity: taEntityDoc };
const _recordDocBodyOrig = recordDocBody;
recordDocBody = function (rec, blank = false) { const t = TPL[rec.tpl]; if (t?.custom) return TA_DOCS[t.custom](rec, blank); return _recordDocBodyOrig(rec, blank); };
