/* ===================== أدوات عامة ===================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nl2br = s => esc(s).replace(/\n/g, '<br>');
const todayISO = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const norm = s => String(s ?? '').trim().replace(/\s+/g, ' ').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase();
const toEnDigits = s => String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
const num = v => { const n = parseFloat(toEnDigits(v)); return isNaN(n) ? null : n; };
const round1 = n => Math.round(n * 10) / 10;

function fmtDate(iso, withHijri = true) {
  if (!iso) return '';
  const d = new Date(iso + 'T12:00:00');
  if (isNaN(d)) return iso;
  const g = d.toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { year: 'numeric', month: '2-digit', day: '2-digit' });
  if (!withHijri) return g;
  let h = '';
  try { h = d.toLocaleDateString('ar-SA-u-ca-islamic-umalqura-nu-latn', { year: 'numeric', month: 'long', day: 'numeric' }); } catch (e) { }
  return h ? `${h} — ${g}م` : g;
}
const dayName = iso => iso ? new Date(iso + 'T12:00:00').toLocaleDateString('ar-SA', { weekday: 'long' }) : '';
function gradeOf(p) { if (p == null || isNaN(p)) return null; return GRADE_BANDS.find(b => p >= b.min); }

/* ===================== التخزين (IndexedDB مع بديل) ===================== */
const DB = {
  db: null,
  open() {
    return new Promise(res => {
      try {
        const r = indexedDB.open('ishraf_db', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('kv');
        r.onsuccess = () => { this.db = r.result; res(true); };
        r.onerror = () => res(false);
      } catch (e) { res(false); }
    });
  },
  async get(k) {
    if (this.db) return new Promise(res => { const t = this.db.transaction('kv').objectStore('kv').get(k); t.onsuccess = () => res(t.result); t.onerror = () => res(null); });
    try { return JSON.parse(localStorage.getItem('ishraf_' + k)); } catch (e) { return null; }
  },
  async set(k, v) {
    if (this.db) return new Promise(res => { const tx = this.db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = () => res(true); tx.onerror = () => res(false); });
    try { localStorage.setItem('ishraf_' + k, JSON.stringify(v)); return true; } catch (e) { return false; }
  }
};

const DEFAULT_SETTINGS = () => ({
  appName: 'سجل المتابعة الإشرافية',
  orgRight: 'جمعية تعلم للقرآن وعلومه — فرع الخبر والدمام',
  orgLeft: 'مجمع ابن تيمية القرآني',
  supervisor: '', director: '', year: '1448هـ', term: 'الفصل الدراسي الأول',
  showLogos: true, logoH: 70, logoRight: null, logoLeft: null,
  requireEvidence: true, showHijri: true,
  deduct: { hifz: 5, tajweed: 2, tarad: 1, pass: 60 },
  criteria: Object.fromEntries(Object.entries(DEFAULT_CRITERIA).map(([k, v]) => [k, { title: v.title, scale: v.scale, text: v.text }])),
  halaqatUrl: '', accent: '#0e6b5c', fontScale: 1, waCountry: '966'
});

let S = { settings: DEFAULT_SETTINGS(), teachers: [], circles: [], students: [], records: [], recipients: [], version: 1 };
let saveTimer = null;
function persist() { S.savedAt = new Date().toISOString(); clearTimeout(saveTimer); saveTimer = setTimeout(() => DB.set('state', S), 250); if (typeof scheduleSync === 'function') scheduleSync(); }
async function loadState() {
  await DB.open();
  const st = await DB.get('state');
  if (st && st.settings) {
    const def = DEFAULT_SETTINGS();
    S = Object.assign({ teachers: [], circles: [], students: [], records: [], recipients: [] }, st);
    S.settings = Object.assign(def, st.settings);
    S.settings.deduct = Object.assign(def.deduct, st.settings.deduct || {});
    S.settings.criteria = Object.assign(def.criteria, st.settings.criteria || {});
  }
}
const getCriteria = setId => {
  const c = S.settings.criteria[setId] || DEFAULT_CRITERIA[setId];
  return { title: c.title, scale: c.scale, domains: parseCriteria(c.text) };
};

/* ===================== تحميل ملفات ===================== */
let DLCAP = null; try { if (window.claude && window.claude.use) window.claude.use('downloads').then(d => { DLCAP = d; }).catch(() => { }); } catch (e) { }
async function downloadBlob(blob, name) {
  if (DLCAP) { try { await DLCAP.save({ filename: name, data: blob }); return; } catch (e) { if (e && /declin|cancel|abort/i.test(String(e.code || e.message || ''))) return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
const safeName = s => String(s || 'ملف').replace(/[\\/:*?"<>|]+/g, '-').slice(0, 90);

function pickFile(accept, multiple = false) {
  return new Promise(res => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.multiple = multiple;
    i.onchange = () => res([...i.files]); i.click();
  });
}
const readAsDataURL = f => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); });
const readAsText = f => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsText(f, 'utf-8'); });
const readAsBuf = f => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsArrayBuffer(f); });

async function compressImage(file, max = 1400, q = 0.72) {
  const url = await readAsDataURL(file);
  if (!file.type.startsWith('image/')) return url;
  return new Promise(res => {
    const img = new Image();
    img.onload = () => {
      const r = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
      res(c.toDataURL('image/jpeg', q));
    };
    img.onerror = () => res(url); img.src = url;
  });
}

/* ===================== ZIP (كتابة وقراءة بدون مكتبات) ===================== */
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC_T[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function zipStore(files) { // files: [{name, data(Uint8Array|string)}]
  const enc = new TextEncoder(); const parts = []; const central = []; let off = 0;
  files.forEach(f => {
    const nm = enc.encode(f.name); const d = typeof f.data === 'string' ? enc.encode(f.data) : f.data; const crc = crc32(d);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
    h.setUint16(10, 0, true); h.setUint16(12, 0x21, true); h.setUint32(14, crc, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true);
    h.setUint16(26, nm.length, true); h.setUint16(28, 0, true);
    parts.push(new Uint8Array(h.buffer), nm, d);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
    c.setUint16(12, 0, true); c.setUint16(14, 0x21, true); c.setUint32(16, crc, true); c.setUint32(20, d.length, true); c.setUint32(24, d.length, true);
    c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
    central.push(new Uint8Array(c.buffer), nm);
    off += 30 + nm.length + d.length;
  });
  const csize = central.reduce((a, b) => a + b.length, 0);
  const e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, csize, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...central, new Uint8Array(e.buffer)]);
}
async function unzip(buf) {
  const u8 = new Uint8Array(buf); const dv = new DataView(buf); const out = {};
  let eocd = -1; for (let i = u8.length - 22; i >= Math.max(0, u8.length - 70000); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('ملف غير صالح');
  const cnt = dv.getUint16(eocd + 10, true); let p = dv.getUint32(eocd + 16, true); const dec = new TextDecoder();
  for (let i = 0; i < cnt; i++) {
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nlen = dv.getUint16(p + 28, true), xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true), loff = dv.getUint32(p + 42, true);
    const name = dec.decode(u8.subarray(p + 46, p + 46 + nlen));
    const lnl = dv.getUint16(loff + 26, true), lxl = dv.getUint16(loff + 28, true); const start = loff + 30 + lnl + lxl;
    const data = u8.subarray(start, start + csize);
    out[name] = { method, data };
    p += 46 + nlen + xlen + clen;
  }
  out.__read = async n => {
    const f = out[n]; if (!f) return null;
    if (f.method === 0) return dec.decode(f.data);
    const ds = new DecompressionStream('deflate-raw');
    const s = new Blob([f.data]).stream().pipeThrough(ds);
    return await new Response(s).text();
  };
  return out;
}

/* ===================== Excel: كتابة ===================== */
function xlsxBlob(sheets) { // sheets: [{name, rows:[[...]] , widths?}]
  const xe = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
  const col = i => { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  const files = [];
  files.push({ name: '[Content_Types].xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>` });
  files.push({ name: '_rels/.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>` });
  const used = new Set();
  const names = sheets.map(s => { let n = xe(String(s.name).replace(/[\\/?*\[\]:]/g, ' ').slice(0, 30)) || 'ورقة'; while (used.has(n)) n = n.slice(0, 27) + '_' + used.size; used.add(n); return n; });
  files.push({ name: 'xl/workbook.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>${names.map((n, i) => `<sheet name="${n}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>` });
  files.push({ name: 'xl/_rels/workbook.xml.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` });
  files.push({ name: 'xl/styles.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="12"/><name val="Arial"/></font><font><b/><sz val="12"/><color rgb="FFFFFFFF"/><name val="Arial"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0E6B5C"/></patternFill></fill></fills><borders count="2"><border/><border><left style="thin"><color rgb="FFBBBBBB"/></left><right style="thin"><color rgb="FFBBBBBB"/></right><top style="thin"><color rgb="FFBBBBBB"/></top><bottom style="thin"><color rgb="FFBBBBBB"/></bottom></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf/><xf fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1" readingOrder="2"/></xf><xf borderId="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1" readingOrder="2"/></xf></cellXfs></styleSheet>` });
  sheets.forEach((s, si) => {
    const rows = s.rows || []; const ncol = Math.max(1, ...rows.map(r => r.length));
    const widths = s.widths || Array.from({ length: ncol }, (_, c) => Math.min(60, Math.max(10, ...rows.slice(0, 200).map(r => String(r[c] ?? '').length * 1.2 + 2))));
    const body = rows.map((r, ri) => `<row r="${ri + 1}">${r.map((v, ci) => {
      const ref = col(ci) + (ri + 1); const st = ri === 0 ? 1 : 2;
      if (typeof v === 'number' && isFinite(v)) return `<c r="${ref}" s="${st}"><v>${v}</v></c>`;
      return `<c r="${ref}" s="${st}" t="inlineStr"><is><t xml:space="preserve">${xe(v)}</t></is></c>`;
    }).join('')}</row>`).join('');
    files.push({ name: `xl/worksheets/sheet${si + 1}.xml`, data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView rightToLeft="1" workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${body}</sheetData>${rows.length ? `<autoFilter ref="A1:${col(ncol - 1)}${rows.length}"/>` : ''}</worksheet>` });
  });
  return zipStore(files);
}

/* ===================== Excel / CSV: قراءة ===================== */
async function readTableFile(file) { // returns [{name, rows:[[...]]}]
  const n = file.name.toLowerCase();
  if (n.endsWith('.csv') || n.endsWith('.txt') || n.endsWith('.tsv')) {
    const t = (await readAsText(file)).replace(/^﻿/, '');
    return [{ name: file.name, rows: parseCSV(t) }];
  }
  if (n.endsWith('.json')) return [{ name: 'json', json: JSON.parse(await readAsText(file)) }];
  const z = await unzip(await readAsBuf(file));
  const dp = new DOMParser();
  const ssXml = await z.__read('xl/sharedStrings.xml');
  const ss = ssXml ? [...dp.parseFromString(ssXml, 'application/xml').getElementsByTagName('si')].map(si => [...si.getElementsByTagName('t')].map(t => t.textContent).join('')) : [];
  const wb = dp.parseFromString(await z.__read('xl/workbook.xml'), 'application/xml');
  const rels = dp.parseFromString(await z.__read('xl/_rels/workbook.xml.rels'), 'application/xml');
  const relMap = {}; [...rels.getElementsByTagName('Relationship')].forEach(r => relMap[r.getAttribute('Id')] = r.getAttribute('Target'));
  const out = [];
  for (const sh of wb.getElementsByTagName('sheet')) {
    const rid = sh.getAttribute('r:id') || sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
    let target = relMap[rid] || ''; target = target.replace(/^\//, ''); if (!target.startsWith('xl/')) target = 'xl/' + target;
    const xml = await z.__read(target); if (!xml) continue;
    const doc = dp.parseFromString(xml, 'application/xml'); const rows = [];
    [...doc.getElementsByTagName('row')].forEach(r => {
      const ri = parseInt(r.getAttribute('r')) - 1; const arr = [];
      [...r.getElementsByTagName('c')].forEach(c => {
        const ref = c.getAttribute('r') || ''; const letters = ref.replace(/\d+/g, ''); let ci = 0;
        for (const ch of letters) ci = ci * 26 + (ch.charCodeAt(0) - 64); ci--;
        const t = c.getAttribute('t'); let v = '';
        if (t === 's') v = ss[parseInt(c.getElementsByTagName('v')[0]?.textContent)] ?? '';
        else if (t === 'inlineStr') v = [...c.getElementsByTagName('t')].map(x => x.textContent).join('');
        else v = c.getElementsByTagName('v')[0]?.textContent ?? '';
        arr[ci < 0 ? arr.length : ci] = v;
      });
      rows[ri] = Array.from(arr, x => x ?? '');
    });
    out.push({ name: sh.getAttribute('name'), rows: rows.filter(Boolean) });
  }
  return out;
}
function parseCSV(t) {
  const sep = (t.split('\n')[0].match(/\t/g) || []).length > (t.split('\n')[0].match(/,/g) || []).length ? '\t' : (t.split('\n')[0].includes(';') && !t.split('\n')[0].includes(',') ? ';' : ',');
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) { if (ch === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
    else if (ch === '"') q = true; else if (ch === sep) { row.push(cur); cur = ''; }
    else if (ch === '\n') { row.push(cur.replace(/\r$/, '')); rows.push(row); row = []; cur = ''; } else cur += ch;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows.filter(r => r.some(c => String(c).trim()));
}

/* ===================== مطابقة الأعمدة ===================== */
const FIELD_SYNONYMS = {
  students: {
    name: ['اسم الطالب', 'الاسم', 'اسم', 'الطالب', 'الاسم الرباعي', 'الاسم الثلاثي', 'اسم الدارس', 'name', 'student', 'studentname', 'fullname'],
    circle: ['الحلقة', 'حلقة', 'اسم الحلقة', 'الفصل', 'المجموعة', 'class', 'circle', 'halaqa', 'classname', 'group'],
    teacher: ['المعلم', 'اسم المعلم', 'المعلمة', 'teacher', 'teachername'],
    level: ['المستوى', 'level', 'المرحلة', 'stage'],
    track: ['المسار', 'المنهج', 'المقرر', 'track', 'curriculum'],
    memo: ['المحفوظ', 'مقدار الحفظ', 'الحفظ', 'الأجزاء المحفوظة', 'memorized', 'hifz', 'آخر حفظ', 'الموضع الحالي'],
    age: ['العمر', 'السن', 'age'], birth: ['تاريخ الميلاد', 'الميلاد', 'birth', 'dob'],
    phone: ['الجوال', 'جوال ولي الأمر', 'رقم الجوال', 'جوال', 'هاتف', 'phone', 'mobile', 'parentphone', 'رقم ولي الأمر'],
    guardian: ['ولي الأمر', 'اسم ولي الأمر', 'guardian', 'parent'],
    idno: ['رقم الهوية', 'الهوية', 'السجل المدني', 'رقم الإقامة', 'id', 'nationalid'],
    nat: ['الجنسية', 'nationality'], school: ['المدرسة', 'الصف الدراسي', 'الصف', 'school', 'grade'],
    notes: ['ملاحظات', 'ملاحظة', 'notes']
  },
  teachers: {
    name: ['اسم المعلم', 'الاسم', 'المعلم', 'اسم', 'name', 'teacher'],
    phone: ['الجوال', 'رقم الجوال', 'جوال', 'هاتف', 'phone', 'mobile'], email: ['البريد', 'البريد الإلكتروني', 'الإيميل', 'email', 'mail'],
    qual: ['المؤهل', 'المؤهل العلمي', 'qualification'], spec: ['التخصص', 'specialization'],
    ijaza: ['الإجازة', 'السند', 'الإجازات', 'ijaza'], memo: ['المحفوظ', 'مقدار الحفظ', 'الحفظ'],
    idno: ['رقم الهوية', 'الهوية', 'السجل المدني'], nat: ['الجنسية'], hire: ['تاريخ التعيين', 'تاريخ الالتحاق', 'التعيين'],
    circle: ['الحلقة', 'الحلقات', 'class', 'circle'], ctype: ['نوع الحلقة', 'الفئة'], notes: ['ملاحظات']
  },
  circles: {
    name: ['اسم الحلقة', 'الحلقة', 'الاسم', 'name', 'class', 'circle'], teacher: ['المعلم', 'اسم المعلم', 'teacher'],
    ctype: ['النوع', 'نوع الحلقة', 'الفئة', 'type'], track: ['المسار', 'المنهج', 'track'], period: ['الفترة', 'الوقت', 'period'],
    place: ['المكان', 'المسجد', 'place'], notes: ['ملاحظات']
  }
};
const FIELD_LABELS = {
  students: { name: 'اسم الطالب', circle: 'الحلقة', teacher: 'المعلم', level: 'المستوى', track: 'المسار', memo: 'المحفوظ', age: 'العمر', birth: 'تاريخ الميلاد', phone: 'جوال ولي الأمر', guardian: 'ولي الأمر', idno: 'رقم الهوية', nat: 'الجنسية', school: 'المدرسة/الصف', notes: 'ملاحظات' },
  teachers: { name: 'اسم المعلم', phone: 'الجوال', email: 'البريد', qual: 'المؤهل', spec: 'التخصص', ijaza: 'الإجازة/السند', memo: 'المحفوظ', idno: 'رقم الهوية', nat: 'الجنسية', hire: 'تاريخ التعيين', circle: 'الحلقة', ctype: 'نوع الحلقة', notes: 'ملاحظات' },
  circles: { name: 'اسم الحلقة', teacher: 'المعلم', ctype: 'النوع (كبار/صغار)', track: 'المسار', period: 'الفترة', place: 'المكان', notes: 'ملاحظات' }
};
function autoMap(kind, headers) {
  const syn = FIELD_SYNONYMS[kind]; const map = {};
  Object.entries(syn).forEach(([f, list]) => {
    const L = list.map(norm);
    let idx = headers.findIndex(h => L.includes(norm(h).replace(/[_\s]/g, '')) || L.includes(norm(h)));
    if (idx < 0) idx = headers.findIndex(h => L.some(x => x.length > 2 && norm(h).includes(x)));
    if (idx >= 0 && !Object.values(map).includes(idx)) map[f] = idx;
  });
  return map;
}
