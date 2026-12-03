/* ===================== المستند الرسمي (رأس بالشعارات) ===================== */
const logoR = () => S.settings.logoRight || LOGO_RIGHT;
const logoL = () => S.settings.logoLeft || LOGO_LEFT;
function docHeader() {
  const s = S.settings; const h = s.logoH || 70;
  return `<table class="dhead" width="100%"><tr>
    <td class="hl" width="28%" align="right">${s.showLogos ? `<img src="${logoR()}" height="${h}" style="height:${h}px">` : `<div class="org">${esc(s.orgRight)}</div>`}</td>
    <td class="hc" width="44%" align="center"><div class="h1">${esc(s.orgLeft)}</div><div class="h2">${esc(s.appName)}</div><div class="h3">العام ${esc(s.year)}${s.term ? ' — ' + esc(s.term) : ''}</div></td>
    <td class="hr" width="28%" align="left">${s.showLogos ? `<img src="${logoL()}" height="${Math.round(h * 1.15)}" style="height:${Math.round(h * 1.15)}px">` : `<div class="org">${esc(s.orgLeft)}</div>`}</td>
  </tr></table><div class="hline"></div>`;
}
const scopeCSS = css => css.replace(/(^|\})\s*([^{}@]+)\{/g, (m, a, sel) => a + sel.split(',').map(x => x.trim()).map(x => x.startsWith('.docroot') ? x : '.docroot ' + x).join(',') + '{');
const DOC_CSS = `
.docroot{direction:rtl;font-family:'Sakkal Majalla','Traditional Arabic','Tajawal','Segoe UI',Tahoma,Arial,sans-serif;font-size:14pt;color:#111;line-height:1.45}
.docroot table{border-collapse:collapse;width:100%;direction:rtl}
.dhead td{border:none;vertical-align:middle;padding:0}
.dhead .h1{font-size:17pt;font-weight:bold;color:#0e6b5c}.dhead .h2{font-size:15pt;font-weight:bold}.dhead .h3{font-size:11pt;color:#555}
.dhead .org{font-size:12pt;font-weight:bold;color:#0e6b5c}
.hline{border-bottom:3px double #0e6b5c;margin:6px 0 10px}
.doc-title{text-align:center;font-size:18pt;font-weight:bold;color:#0e6b5c;margin:4px 0 2px}
.doc-sub{text-align:center;font-size:11pt;color:#666;margin-bottom:8px}
.dsec{margin:8px 0 10px;page-break-inside:auto}
.dsec-t{background:#0e6b5c;color:#fff;font-weight:bold;padding:3px 10px;font-size:13pt;margin-bottom:4px;border-radius:3px}
.dtbl{margin:4px 0 6px;font-size:12pt}
.dtbl th,.dtbl td{border:1px solid #8a9a96;padding:3px 6px;text-align:right;vertical-align:top}
.dtbl th{background:#e3efec;font-weight:bold}
.dtbl.info th{width:17%;background:#f0f6f4;white-space:nowrap}.dtbl.info td{width:33%}
.dtbl td.n,.dtbl th.n{width:26px;text-align:center}
.dtbl.rating td.mark{text-align:center;font-size:14pt;color:#0e6b5c;width:52px}
.dtbl.rating th.lvh{text-align:center;width:52px;font-size:10pt}
.dtbl.rating tr.dom td{background:#f4efe1;font-weight:bold;color:#5a4210}
.dtbl.rating td.evc{font-size:10.5pt;color:#333;width:24%}
.dtbl.total td{background:#f7faf9;text-align:center}
.dlabel{font-weight:bold;color:#0e6b5c;margin:6px 0 2px}
.dtext{border:1px solid #c9d3d0;padding:5px 8px;min-height:28px;border-radius:3px}
.dtext.lines{min-height:70px;background:repeating-linear-gradient(transparent,transparent 22px,#ccc 23px)}
.dblock{margin:4px 0}
.small{font-size:10.5pt;color:#444;margin:3px 0}
.signs{margin-top:22px}.signs td{border:none;text-align:center;padding:6px;vertical-align:top}
.signs .sr{font-weight:bold;margin-bottom:6px}.signs .sn{font-size:11pt;margin:4px 0}
.dfiles{display:flex;flex-wrap:wrap;gap:8px}.dfiles figure{margin:0;width:31%;text-align:center}.dfiles img{width:100%;max-height:200px;object-fit:contain;border:1px solid #ccc}
.dfiles figcaption{font-size:10pt}
.pill{display:inline-block;padding:0 8px;border-radius:10px;color:#fff;font-size:10pt}
.up{color:#0f7b4a;font-weight:bold}.down{color:#c0392b;font-weight:bold}
.bachart .barow{display:flex;gap:6px;margin:4px 0;align-items:center}.bachart .bal{width:28%;font-size:11pt}.bachart .bab{flex:1}
.bachart .bar{height:18px;margin:2px 0;color:#fff;font-size:9.5pt;white-space:nowrap;padding:0 4px;border-radius:3px}.bachart .b1{background:#9aa5a2}.bachart .b2{background:#0e6b5c}
.pbreak{page-break-before:always}
.taform table.tfm td{border:1px solid #5d6670;padding:2px 4px;font-size:10pt;vertical-align:middle;line-height:1.25}.taform table.tfm{margin:0 0 4px!important}.taform table.tfh td{border:none}.taform{-webkit-print-color-adjust:exact;print-color-adjust:exact}
.cover{text-align:center;padding-top:40px}.cover .ct{font-size:28pt;font-weight:bold;color:#0e6b5c;margin:30px 0 10px}.cover .cs{font-size:16pt;margin:6px}
.kpis{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0}.kpis div{flex:1;min-width:110px;border:1px solid #c9d3d0;border-radius:6px;padding:6px;text-align:center}.kpis b{display:block;font-size:18pt;color:#0e6b5c}
.footnote{font-size:9.5pt;color:#777;text-align:center;margin-top:16px;border-top:1px solid #ddd;padding-top:4px}
`;
function docFull(body, title = 'مستند') {
  return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${esc(title)}</title><style>${DOC_CSS}</style></head><body><div class="docroot">${docHeader()}${body}<div class="footnote">${esc(S.settings.orgLeft)} — ${esc(S.settings.appName)} — طُبع في ${fmtDate(todayISO())}</div></div></body></html>`;
}

/* ===================== معاينة وطباعة ===================== */
let PV = null; // {title, body, landscape, text, recipients}
function openPreview(o) {
  PV = o;
  const ov = $('#preview');
  $('#pvTitle').textContent = o.title;
  $('#pvPage').className = 'pvpage docroot' + (o.landscape ? ' land' : '');
  $('#pvPage').innerHTML = (o.noHeader ? '' : docHeader()) + o.body + (o.noHeader ? '' : `<div class="footnote">${esc(S.settings.orgLeft)} — ${esc(S.settings.appName)} — طُبع في ${fmtDate(todayISO())}</div>`);
  ov.classList.add('show'); document.body.classList.add('noscroll');
  $('#pvPage').classList.toggle('onepage', !!o.onePage);
  $('#printStyle').textContent = `@page{size:A4 ${o.landscape ? 'landscape' : 'portrait'};margin:${o.onePage ? '7mm' : '12mm'}}`;
  if (o.onePage) requestAnimationFrame(() => fitOnePage($('#pvPage .taform'), 741, 1015));
}
/* تصغير الاستمارة تلقائيًا لتطبع على ورقة واحدة (عرض ×ارتفاع المتاح بالبكسل) */
function fitOnePage(el, availW, availH) {
  if (!el) return 1; el.style.zoom = 1; el.style.width = '';
  const w0 = el.getBoundingClientRect().width || availW; let z = 1;
  for (let i = 0; i < 6; i++) {
    const h = el.getBoundingClientRect().height; if (!h) break;
    if (h <= availH + 1) break;
    z = z * availH / h * 0.995; el.style.zoom = z; el.style.width = (w0 / z) + 'px';
  }
  return z;
}
function closePreview() { $('#preview').classList.remove('show'); document.body.classList.remove('noscroll'); }
function doPrint() { if (!need('export')) return; if (PV) { audit('طباعة', PV.recId ? 'سجل' : 'تقرير', PV.title, '', PV.recId || ''); persist(); } window.print(); }

/* ===================== وورد (MHTML يفتح في Word مع الصور والاتجاه) ===================== */
function qpEncode(str) {
  const bytes = new TextEncoder().encode(str); let out = '', line = '';
  const push = t => { if (line.length + t.length > 73) { out += line + '=\r\n'; line = ''; } line += t; };
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    if (b === 10) { out += line + '\r\n'; line = ''; continue; }
    if (b === 13) continue;
    if ((b >= 33 && b <= 126 && b !== 61) || b === 32) push(String.fromCharCode(b));
    else push('=' + b.toString(16).toUpperCase().padStart(2, '0'));
  }
  return out + line;
}
function wordBlob(body, title, landscape) {
  const imgs = []; let i = 0;
  let html = (docHeader() + body).replace(/src="(data:image\/(png|jpe?g|gif|webp);base64,([^"]+))"/g, (m, all, ext, b64) => {
    const name = `img${++i}.${ext === 'jpeg' ? 'jpg' : ext}`; imgs.push({ name, ext, b64 }); return `src="file:///C:/fake/${name}"`;
  });
  html = html.replace(/<div class="pbreak"><\/div>/g, '<br clear=all style="page-break-before:always">');
  const page = landscape ? 'size:29.7cm 21cm;mso-page-orientation:landscape;' : 'size:21cm 29.7cm;';
  const doc = `<html xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40" dir="rtl" lang="ar">
<head><meta http-equiv="Content-Type" content="text/html; charset=utf-8"><title>${esc(title)}</title>
<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom><w:DoNotOptimizeForBrowser/></w:WordDocument></xml><![endif]-->
<style>@page Section1{${page}margin:1.6cm 1.4cm 1.6cm 1.4cm;mso-header-margin:.5cm;mso-footer-margin:.5cm}div.Section1{page:Section1}
body{direction:rtl;font-family:'Sakkal Majalla','Traditional Arabic',Arial;font-size:14pt}
p,div,td,th{direction:rtl;text-align:right;unicode-bidi:embed}
${DOC_CSS.replace(/\.docroot /g, '').replace(/display:flex[^;]*;?/g, '')}
table{mso-table-dir:bidi}.dhead td.hc,.dhead td.hc div{text-align:center}.doc-title,.doc-sub{text-align:center}.signs td{text-align:center}
.dsec-t{mso-shading:#0e6b5c}
</style></head><body dir="rtl" lang="AR-SA"><div class="Section1 docroot" dir="rtl">${html}</div></body></html>`;
  const B = '----=_NextPart_ISHRAF';
  let mh = `MIME-Version: 1.0\r\nContent-Type: multipart/related; boundary="${B}"; type="text/html"\r\n\r\n--${B}\r\nContent-Type: text/html; charset="utf-8"\r\nContent-Transfer-Encoding: quoted-printable\r\nContent-Location: file:///C:/fake/doc.htm\r\n\r\n${qpEncode(doc)}\r\n`;
  imgs.forEach(im => { mh += `\r\n--${B}\r\nContent-Type: image/${im.ext === 'jpg' ? 'jpeg' : im.ext}\r\nContent-Transfer-Encoding: base64\r\nContent-Location: file:///C:/fake/${im.name}\r\n\r\n${im.b64.replace(/.{76}/g, '$&\r\n')}\r\n`; });
  mh += `\r\n--${B}--\r\n`;
  return new Blob([mh], { type: 'application/msword' });
}
async function exportWord(o) { if (!need('export')) return; audit('تصدير', o.recId ? 'سجل' : 'تقرير', o.title, 'Word', o.recId || ''); persist(); toast('جارٍ إنشاء ملف Word…'); try { downloadBlob(await docxBlob(o.body, o.title, o.landscape, o.noHeader, o.onePage), safeName(o.title) + '.docx'); toast('تم إنشاء ملف Word'); } catch (e) { console.error(e); downloadBlob(wordBlob(o.body, o.title, o.landscape), safeName(o.title) + '.doc'); toast('تم إنشاء ملف Word (صيغة متوافقة)'); } }

/* ===================== PDF ===================== */
let h2pLoading = null;
function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
async function ensureH2P() {
  if (window.html2pdf) return true;
  if (!h2pLoading) h2pLoading = loadScript('https://cdn.jsdelivr.net/npm/html2pdf.js@0.10.1/dist/html2pdf.bundle.min.js').then(() => true).catch(() => false);
  return h2pLoading;
}
async function pdfBlob(o) {
  const ok = await ensureH2P(); if (!ok || !window.html2pdf) return null;
  const holder = document.createElement('div'); holder.style.cssText = 'position:fixed;top:0;right:-10000px;width:' + (o.landscape ? '1080px' : '760px') + ';background:#fff';
  holder.innerHTML = `<style>${scopeCSS(DOC_CSS)}</style><div class="docroot" style="padding:6px">${o.noHeader ? '' : docHeader()}${o.body}${o.noHeader ? '' : `<div class="footnote">${esc(S.settings.orgLeft)} — ${esc(S.settings.appName)}</div>`}</div>`;
  document.body.appendChild(holder);
  try {
    if (o.onePage) {
      const el = holder.firstElementChild.nextElementSibling; el.style.padding = '0';
      const canvas = await window.html2pdf().set({ html2canvas: { scale: 2, useCORS: true, backgroundColor: '#fff' } }).from(el).toCanvas().get('canvas');
      const M = 6, PW = 210 - 2 * M, PH = 297 - 2 * M, ratio = PH / PW; let c = canvas;
      if (canvas.height / canvas.width > ratio) { const W = Math.ceil(canvas.height / ratio); c = document.createElement('canvas'); c.width = W; c.height = canvas.height; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, c.height); x.drawImage(canvas, (W - canvas.width) / 2, 0); }
      else { const H = Math.ceil(canvas.width * ratio); c = document.createElement('canvas'); c.width = canvas.width; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, H); x.drawImage(canvas, 0, 0); }
      return await window.html2pdf().set({ margin: M, image: { type: 'jpeg', quality: 0.95 }, jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' } }).from(c, 'canvas').outputPdf('blob');
    }
    return await window.html2pdf().set({ margin: [8, 8, 10, 8], image: { type: 'jpeg', quality: 0.95 }, html2canvas: { scale: 2, useCORS: true, backgroundColor: '#fff' }, jsPDF: { unit: 'mm', format: 'a4', orientation: o.landscape ? 'landscape' : 'portrait' }, pagebreak: { mode: ['css', 'legacy'], avoid: ['tr', '.rt-keep', 'figure'] } }).from(holder.firstElementChild.nextElementSibling).outputPdf('blob');
  } catch (e) { console.error(e); return null; } finally { holder.remove(); }
}
async function exportPDF(o) { if (!need('export')) return; audit('تصدير', o.recId ? 'سجل' : 'تقرير', o.title, 'PDF', o.recId || ''); persist();
  toast('جارٍ إنشاء PDF…');
  const b = await pdfBlob(o);
  if (b) { downloadBlob(b, safeName(o.title) + '.pdf'); toast('تم إنشاء PDF'); }
  else { toast('سيُفتح الطباعة — اختر «حفظ بتنسيق PDF»', 4000); if (!$('#preview').classList.contains('show')) openPreview(o); setTimeout(doPrint, 400); }
}

/* ===================== الإرسال: واتساب / بريد / مشاركة ===================== */
function intlPhone(p) {
  let d = toEnDigits(p).replace(/\D/g, ''); if (!d) return '';
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('0') && d.length === 10) d = S.settings.waCountry + d.slice(1);
  else if (d.length === 9 && d.startsWith('5')) d = S.settings.waCountry + d;
  return d;
}
function openSend(o) {
  if (!need('send')) return;
  // o: {title, body, landscape, text, suggest:[{name,phone,email}]}
  PV = Object.assign(PV || {}, o);
  const sugg = (o.suggest || []).filter(x => x && (x.phone || x.email));
  const all = [...sugg.map(x => Object.assign({ tag: 'مقترح' }, x)), ...S.recipients.map(x => Object.assign({ tag: x.role || 'جهة' }, x)), ...S.teachers.filter(t => t.phone || t.email).map(t => ({ name: t.name, phone: t.phone, email: t.email, tag: 'معلم' }))];
  const seen = new Set(); const list = all.filter(x => { const k = x.name + '|' + x.phone + '|' + x.email; if (seen.has(k)) return false; seen.add(k); return true; });
  modal(`<h3>📤 إرسال: ${esc(o.title)}</h3>
  <div class="fld"><label>اختر المستلمين</label><input placeholder="بحث…" oninput="filterRcp(this.value)"><div class="rcplist">${list.map((x, i) => `<label class="ck rcp" data-s="${esc(norm(x.name + ' ' + x.tag))}"><input type="checkbox" name="rcp" value="${i}" ${i < sugg.length ? 'checked' : ''}> <b>${esc(x.name)}</b> <span class="tag">${esc(x.tag)}</span> <span class="muted">${esc(x.phone || '')} ${esc(x.email || '')}</span></label>`).join('') || '<p class="muted">لا توجد جهات بعد — أضفها من «الجهات والمستلمون» أو اكتب رقمًا أدناه.</p>'}</div></div>
  <div class="grid2"><div class="fld"><label>رقم واتساب إضافي</label><input id="sndPhone" inputmode="tel" placeholder="05xxxxxxxx"></div><div class="fld"><label>بريد إضافي</label><input id="sndMail" type="email" placeholder="name@mail.com"></div></div>
  <div class="fld"><label>ما الذي يُرسل؟</label><div class="checks"><label class="ck"><input type="radio" name="sfmt" value="text" checked> ملخص نصي في الرسالة</label><label class="ck"><input type="radio" name="sfmt" value="pdf"> ملف PDF</label><label class="ck"><input type="radio" name="sfmt" value="doc"> ملف Word</label></div></div>
  <div class="fld"><label>نص الرسالة</label><div class="inmic"><textarea id="sndText" rows="7">${esc(o.text || '')}</textarea>${MIC}</div></div>
  <div class="mbtns"><button class="btn wa" onclick="sendGo('wa')">واتساب</button><button class="btn" onclick="sendGo('mail')">✉️ بريد إلكتروني</button><button class="btn ghost" onclick="sendGo('share')">مشاركة…</button><button class="btn ghost" onclick="closeModal()">إغلاق</button></div>
  <div id="sndOut"></div>`);
  window._rcp = list;
}
function filterRcp(q) { q = norm(q); $$('.rcp').forEach(l => l.style.display = !q || l.dataset.s.includes(q) ? '' : 'none'); }
async function buildFile(fmt) {
  if (fmt === 'doc') return new File([await docxBlob(PV.body, PV.title, PV.landscape, PV.noHeader, PV.onePage)], safeName(PV.title) + '.docx', { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  if (fmt === 'pdf') { const b = await pdfBlob(PV); return b ? new File([b], safeName(PV.title) + '.pdf', { type: 'application/pdf' }) : null; }
  return null;
}
async function sendGo(via) {
  const sel = $$('input[name=rcp]:checked').map(i => window._rcp[+i.value]);
  const xp = $('#sndPhone').value.trim(), xm = $('#sndMail').value.trim();
  if (xp) sel.push({ name: xp, phone: xp }); if (xm) sel.push({ name: xm, email: xm });
  const fmt = $('input[name=sfmt]:checked').value; const text = $('#sndText').value;
  let file = null;
  if (fmt !== 'text') { toast('جارٍ تجهيز الملف…'); file = await buildFile(fmt); if (!file && fmt === 'pdf') { toast('تعذر إنشاء PDF هنا، سيُرسل ملف Word بدلًا منه', 4000); file = await buildFile('doc'); } }
  if (via === 'share' || (file && navigator.canShare && navigator.canShare({ files: [file] }) && via === 'wa')) {
    try {
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: PV.title, text }); return; }
      if (navigator.share) { await navigator.share({ title: PV.title, text }); return; }
    } catch (e) { if (e.name === 'AbortError') return; }
    if (via === 'share') { if (file) downloadBlob(file, file.name); toast('المشاركة غير مدعومة في هذا المتصفح، تم تنزيل الملف'); return; }
  }
  if (file) downloadBlob(file, file.name);
  const out = $('#sndOut'); const note = file ? '\n\n(مرفق: ' + file.name + ')' : '';
  if (via === 'wa') {
    const ph = sel.filter(x => x.phone).map(x => ({ n: x.name, p: intlPhone(x.phone) })).filter(x => x.p);
    const enc = encodeURIComponent(text + note);
    if (!ph.length) { out.innerHTML = `<a class="btn wa" target="_blank" href="https://wa.me/?text=${enc}">فتح واتساب واختيار المحادثة</a>`; try { window.open('https://wa.me/?text=' + enc, '_blank'); } catch (e) { } return; }
    if (ph.length === 1) try { window.open(`https://wa.me/${ph[0].p}?text=${enc}`, '_blank'); } catch (e) { }
    out.innerHTML = `<p class="muted small">${file ? 'تم تنزيل الملف — أرفقه في المحادثة. ' : ''}اضغط على كل مستلم لفتح محادثته:</p>` + ph.map(x => `<a class="btn wa sm" target="_blank" href="https://wa.me/${x.p}?text=${enc}">${esc(x.n)}</a>`).join(' ');
  } else if (via === 'mail') {
    const ems = sel.filter(x => x.email).map(x => x.email).join(',');
    const href = `mailto:${ems}?subject=${encodeURIComponent(PV.title)}&body=${encodeURIComponent(text + note)}`;
    window.location.href = href;
    out.innerHTML = `<p class="muted small">${file ? 'تم تنزيل الملف — أرفقه في الرسالة. ' : ''}إن لم يفتح البريد: <a href="${esc(href)}">اضغط هنا</a></p>`;
  }
  logSend(sel, via, fmt);
}
function logSend(sel, via, fmt) {
  audit('إرسال', PV?.recId ? 'سجل' : 'تقرير', PV?.title || '', `${via === 'wa' ? 'واتساب' : via === 'mail' ? 'بريد' : 'مشاركة'} (${fmt}) إلى: ${sel.map(x => x.name).join('، ') || '—'}`, PV?.recId || ''); persist();
  if (!PV || !PV.recId) return; const r = R(PV.recId); if (!r) return;
  (r.sent = r.sent || []).push({ at: new Date().toISOString(), via, fmt, to: sel.map(x => x.name).join('، ') }); persist();
}

/* ===================== تصدير إكسل ===================== */
function exportExcel(sheets, name) { if (!need('export')) return; audit('تصدير', 'Excel', name, ''); persist(); downloadBlob(xlsxBlob(sheets), safeName(name) + '.xlsx'); toast('تم تصدير ملف Excel'); }
function sheetTeachers() { return { name: 'المعلمون', rows: [['اسم المعلم', 'الجوال', 'البريد', 'المؤهل', 'التخصص', 'الإجازة/السند', 'المحفوظ', 'رقم الهوية', 'الجنسية', 'تاريخ التعيين', 'الحلقات', 'ملاحظات'], ...S.teachers.map(t => [t.name, t.phone, t.email, t.qual, t.spec, t.ijaza, t.memo, t.idno, t.nat, t.hire, circlesOfTeacher(t.id).map(c => c.name).join('، '), t.notes])] }; }
function sheetCircles() { return { name: 'الحلقات', rows: [['اسم الحلقة', 'النوع', 'المسار', 'المعلم', 'الفترة', 'المكان', 'عدد الطلاب', 'ملاحظات'], ...S.circles.map(c => [c.name, c.ctype, c.track, tName(c.teacherId), c.period, c.place, studentsOf(c.id).length, c.notes])] }; }
function sheetStudents(list = S.students) { return { name: 'الطلاب', rows: [['اسم الطالب', 'الحلقة', 'المعلم', 'المسار', 'المستوى', 'المحفوظ', 'العمر', 'تاريخ الميلاد', 'ولي الأمر', 'جوال ولي الأمر', 'رقم الهوية', 'الجنسية', 'المدرسة/الصف', 'آخر تقييم', 'ملاحظات'], ...list.map(s => { const lr = lastStudentScore(s.id); return [s.name, cName(s.circleId), tName(C(s.circleId)?.teacherId), s.track, s.level, s.memo, s.age, s.birth, s.guardian, s.phone, s.idno, s.nat, s.school, lr != null ? round1(lr) : '', s.notes]; })] }; }
function sheetRecords(list = REC()) { return { name: 'السجلات', rows: [['التاريخ', 'البند', 'النموذج', 'المعلم', 'الحلقة', 'الطالب', 'النسبة', 'التقدير', 'الحالة', 'نقاط القوة', 'جوانب التحسين'], ...list.slice().sort((a, b) => recDate(a).localeCompare(recDate(b))).map(r => { const sc = recScore(r); const t = TPL[r.tpl]; return [recDate(r), t.b ? `${t.b}- ${BND_NAMES[t.b]}` : BND_NAMES[0], t.title, tName(r.data.teacher), cName(r.data.circle), sName(r.data.student), sc?.pct != null ? round1(sc.pct) : '', sc?.grade?.l || '', r.status || '', r.data.strengths || '', r.data.improve || '']; })] }; }
function sheetRecs() { return { name: 'متابعة التوصيات', rows: [['تاريخ السجل', 'النموذج', 'المعلم', 'الحلقة', 'الملاحظة', 'التوصية / الإجراء', 'المسؤول', 'الاستحقاق', 'الحالة', 'تاريخ المعالجة', 'الدليل'], ...allRecs().map(x => [recDate(x.rec), TPL[x.rec.tpl].title, tName(x.rec.data.teacher), cName(x.rec.data.circle), x.r.obs || '', x.r.text || '', x.r.owner || '', x.r.due || '', x.r.status || 'جديدة', x.r.doneDate || '', x.r.proof || ''])] }; }
function sheetMatrix() {
  const evs = REC().filter(r => ['2-1', '3-1', '1-3', '1-5'].includes(r.tpl));
  const rows = [['التاريخ', 'النموذج', 'المعلم', 'الحلقة', 'المحور', 'المعيار', 'الدرجة', 'الشاهد']];
  evs.forEach(r => { const v = r.data.rating; if (!v?.snap) return; v.snap.forEach((d, di) => { if (v.pick && !v.pick.includes(di)) return; d.items.forEach((it, ii) => { const s = v.scores[`${di}-${ii}`]; if (s == null) return; rows.push([recDate(r), TPL[r.tpl].title, tName(r.data.teacher), cName(r.data.circle), d.name, it, s === 'na' ? 'لا ينطبق' : s, v.ev[`${di}-${ii}`] || '']); }); }); });
  return { name: 'درجات المعايير', rows };
}
function exportAll() { if (!need('export')) return; exportExcel([sheetTeachers(), sheetCircles(), sheetStudents(), sheetRecords(), sheetRecs(), sheetMatrix()], 'بيانات المتابعة الإشرافية ' + todayISO()); }
function recordToSheets(rec) {
  const t = TPL[rec.tpl]; const out = []; const info = [['البيان', 'القيمة']];
  t.secs.forEach(s => s.f.forEach(f => {
    if (SIMPLE.includes(f.t) || f.t === 'textarea') info.push([f.l, viewVal(f, rec.data[f.k])]);
    if (f.t === 'table') out.push({ name: f.l || 'جدول', rows: [f.cols.map(c => c.l), ...(rec.data[f.k] || []).map(r => f.cols.map(c => viewVal(c, r[c.k])))] });
    if (f.t === 'recs') out.push({ name: 'التوصيات', rows: [['الملاحظة', 'التوصية', 'المسؤول', 'الاستحقاق', 'الحالة', 'تاريخ المعالجة', 'الدليل'], ...(rec.data[f.k] || []).map(r => [r.obs || '', r.text, r.owner, r.due, r.status, r.doneDate, r.proof])] });
    if (f.t === 'rating') { const v = rec.data[f.k]; if (v?.snap) { const rows = [['المحور', 'المعيار', 'الدرجة', 'الشاهد']]; v.snap.forEach((d, di) => { if (v.pick && !v.pick.includes(di)) return; d.items.forEach((it, ii) => { const s = v.scores[`${di}-${ii}`]; rows.push([d.name, it, s === 'na' ? 'لا ينطبق' : (s ?? ''), v.ev[`${di}-${ii}`] || '']); }); }); const res = ratingResult(v); if (res?.pct != null) rows.push(['', 'الإجمالي', `${res.sum}/${res.max} = ${round1(res.pct)}% (${res.grade.l})`, '']); out.push({ name: 'التقييم', rows }); } }
    if (f.t === 'sample') out.push({ name: 'السبر', rows: [['الطالب', 'المستوى', 'المقدار', 'أخطاء الحفظ', 'أخطاء التجويد', 'تردد', 'الدرجة', 'التقدير', 'ملاحظة'], ...(rec.data[f.k] || []).map(r => [r.sid ? sName(r.sid) : r.name, r.level, r.portion, r.hifz, r.tajweed, r.tarad, r.score ?? '', gradeOf(r.score)?.l || '', r.note])] });
    if (f.t === 'noor') out.push({ name: 'النورانية', rows: [['الطفل', 'الدرس', ...NOOR_COLS.map(c => c.l), 'النسبة'], ...(rec.data[f.k] || []).map(r => [r.sid ? sName(r.sid) : r.name, r.lesson, ...NOOR_COLS.map(c => r[c.k] ?? ''), noorScore(r) != null ? round1(noorScore(r)) : ''])] });
    if (f.t === 'beforeafter') out.push({ name: 'قبل وبعد', rows: [['المؤشر', 'الوحدة', 'قبل', 'بعد'], ...(rec.data[f.k] || []).map(r => [r.ind, r.unit, num(r.before) ?? r.before, num(r.after) ?? r.after])] });
    if (f.t === 'followprev') out.push({ name: 'المتابعة', rows: [['النوع', 'البند', 'الحالة', 'الشاهد'], ...((rec.data[f.k] || {}).items || []).map(x => [x.kind, x.text, x.st, x.ev])] });
  }));
  return [{ name: 'البيانات', rows: info }, ...out];
}
