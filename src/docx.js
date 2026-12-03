/* ===================== وورد حقيقي (DOCX) من المستند — بدون مكتبات ===================== */
const DX_FONT = 'Sakkal Majalla';
const xmlEsc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
async function svgToPng(svg) {
  return new Promise(res => {
    const vb = (svg.getAttribute('viewBox') || '0 0 640 170').split(/\s+/).map(Number); const w = vb[2], h = vb[3];
    const cl = svg.cloneNode(true); cl.setAttribute('width', w); cl.setAttribute('height', h); cl.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); cl.setAttribute('font-family', 'Tahoma,Arial'); cl.removeAttribute('style');
    const s = new XMLSerializer().serializeToString(cl);
    const img = new Image(); img.onload = () => { const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); res({ url: c.toDataURL('image/png'), w, h }); };
    img.onerror = () => res(null); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
  });
}
const imgSize = url => new Promise(r => { const i = new Image(); i.onload = () => r({ w: i.naturalWidth, h: i.naturalHeight }); i.onerror = () => r({ w: 100, h: 100 }); i.src = url; });

async function docxBlob(bodyHtml, title, landscape, noHeader, onePage) {
  const root = document.createElement('div'); root.innerHTML = (noHeader ? '' : docHeader()) + bodyHtml + (noHeader ? '' : `<div class="footnote">${esc(S.settings.orgLeft)} — ${esc(S.settings.appName)} — ${fmtDate(todayISO())}</div>`);
  root.style.cssText = 'position:fixed;right:-9999px;top:0;width:700px'; document.body.appendChild(root);
  for (const svg of [...root.querySelectorAll('svg')]) { const p = await svgToPng(svg); if (p) { const im = document.createElement('img'); im.src = p.url; im.setAttribute('data-w', p.w); im.setAttribute('data-h', p.h); svg.replaceWith(im); } else svg.remove(); }
  const media = []; const mediaMap = new Map(); let docPr = 1;
  const pageW = landscape ? 16838 : 11906, pageH = landscape ? 11906 : 16838, mar = onePage ? 400 : 794; const K = onePage ? 0.9 : 1; const contentTw = pageW - 2 * mar; const contentPx = contentTw / 15;
  async function imgRun(img, maxPx) {
    const url = img.getAttribute('src') || ''; const m = url.match(/^data:image\/(png|jpe?g|gif);base64,(.+)$/); if (!m) return '';
    let rid = mediaMap.get(url);
    if (!rid) { rid = 'rIdM' + (media.length + 1); const ext = m[1] === 'jpeg' ? 'jpg' : m[1]; media.push({ rid, name: `image${media.length + 1}.${ext}`, b64: m[2], ext }); mediaMap.set(url, rid); }
    let { w, h } = img.dataset.w ? { w: +img.dataset.w, h: +img.dataset.h } : await imgSize(url);
    const hAttr = parseFloat(img.getAttribute('height')) * (onePage ? 0.7 : 1); if (hAttr) { w = w * hAttr / h; h = hAttr; }
    const mx = maxPx || contentPx; if (w > mx) { h = h * mx / w; w = mx; }
    const cx = Math.round(w * 9525), cy = Math.round(h * 9525); const id = docPr++;
    return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="Picture ${id}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${id}" name="img${id}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
  }
  const rPr = st => { const z = Math.round((st.sz || 14) * 2 * K); return `<w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="${DX_FONT}"/>${st.b ? '<w:b/><w:bCs/>' : ''}${st.color ? `<w:color w:val="${st.color}"/>` : ''}<w:sz w:val="${z}"/><w:szCs w:val="${z}"/><w:rtl/></w:rPr>`; };
  const run = (t, st) => t ? `<w:r>${rPr(st)}<w:t xml:space="preserve">${xmlEsc(t)}</w:t></w:r>` : '';
  const pPr = (p = {}) => `<w:pPr>${p.keep ? '<w:keepNext/>' : ''}${p.pageBreak ? '<w:pageBreakBefore/>' : ''}${p.border ? '<w:pBdr><w:top w:val="single" w:sz="4" w:space="2" w:color="C9D3D0"/><w:left w:val="single" w:sz="4" w:space="4" w:color="C9D3D0"/><w:bottom w:val="single" w:sz="4" w:space="2" w:color="C9D3D0"/><w:right w:val="single" w:sz="4" w:space="4" w:color="C9D3D0"/></w:pBdr>' : ''}${p.line ? '<w:pBdr><w:bottom w:val="double" w:sz="6" w:space="1" w:color="0E6B5C"/></w:pBdr>' : ''}${p.shade ? `<w:shd w:val="clear" w:color="auto" w:fill="${p.shade}"/>` : ''}<w:bidi/><w:spacing w:before="${onePage ? 0 : (p.before ?? 0)}" w:after="${onePage ? 0 : (p.after ?? 60)}" w:line="${onePage ? 216 : (p.lineH || 264)}" w:lineRule="auto"/>${p.jc ? `<w:jc w:val="${p.jc}"/>` : ''}<w:rPr><w:rtl/></w:rPr></w:pPr>`;
  const para = (runs, p) => `<w:p>${pPr(p)}${runs}</w:p>`;
  // جمع أسطر نصية من عنصر (مع الحفاظ على الغامق والصور)
  async function inlines(node, st, maxImg) {
    const lines = [[]]; const cur = () => lines[lines.length - 1];
    async function w(n, s) {
      if (n.nodeType === 3) { const t = n.textContent.replace(/\s+/g, ' '); if (t.trim() || (cur().length && t === ' ')) cur().push(run(t, s)); return; }
      if (n.nodeType !== 1) return; const tag = n.tagName;
      if (tag === 'BR') { lines.push([]); return; }
      if (tag === 'IMG') { cur().push(await imgRun(n, maxImg)); return; }
      if (tag === 'STYLE' || tag === 'SCRIPT') return;
      const s2 = Object.assign({}, s);
      if (tag === 'B' || tag === 'STRONG' || tag === 'TH') s2.b = true;
      if (tag === 'SMALL' || n.classList.contains('small')) s2.sz = (s.sz || 14) - 2.5;
      if (n.classList.contains('h1')) Object.assign(s2, { b: true, sz: 17, color: '0E6B5C' });
      if (n.classList.contains('h2')) Object.assign(s2, { b: true, sz: 15 });
      if (n.classList.contains('h3')) Object.assign(s2, { sz: 11, color: '555555' });
      if (n.classList.contains('org')) Object.assign(s2, { b: true, sz: 12, color: '0E6B5C' });
      const isBlock = ['DIV', 'P', 'FIGURE', 'FIGCAPTION', 'LI'].includes(tag);
      if (isBlock && cur().length) lines.push([]);
      for (const c of n.childNodes) await w(c, s2);
      if (isBlock && cur().length) lines.push([]);
    }
    for (const c of node.childNodes) await w(c, st);
    return lines.filter((l, i) => l.length || i === 0);
  }
  async function table(tbl) {
    const cls = tbl.className || ''; const noBorder = /dhead|signs/.test(cls);
    const rows = [...tbl.rows]; const grid = []; let ncol = 0;
    rows.forEach((tr, ri) => { grid[ri] = grid[ri] || []; let ci = 0; [...tr.cells].forEach(td => { while (grid[ri][ci]) ci++; const cs = td.colSpan || 1, rs = td.rowSpan || 1; for (let r = 0; r < rs; r++) for (let c = 0; c < cs; c++) { grid[ri + r] = grid[ri + r] || []; grid[ri + r][ci + c] = { td, origin: r === 0 && c === 0, cont: r > 0 && c === 0, cs }; } ci += cs; }); ncol = Math.max(ncol, grid[ri].length); });
    // عرض الأعمدة حسب طول النص
    const wts = Array(ncol).fill(1);
    grid.forEach(row => row.forEach((g, ci) => { if (g && g.origin && g.cs === 1) { const td = g.td; let L = td.textContent.trim().length; if (td.classList.contains('n')) L = 2; if (td.style.width && td.style.width.endsWith('%')) L = parseFloat(td.style.width) * 1.6; if (td.classList.contains('mark') || td.classList.contains('lvh')) L = 8; wts[ci] = Math.max(wts[ci], Math.min(L, 60)); } }));
    for (let i = 0; i < wts.length; i++) wts[i] = Math.max(wts[i], 4);
    if (/dhead/.test(cls)) { wts.splice(0, 3, 28, 44, 28); }
    if (/info/.test(cls) && ncol === 4) { wts.splice(0, 4, 17, 33, 17, 33); }
    const sum = wts.reduce((a, b) => a + b, 0); const cw = wts.map(w => Math.max(500, Math.round(contentTw * w / sum)));
    const sc = contentTw / cw.reduce((a, b) => a + b, 0); for (let i = 0; i < cw.length; i++) cw[i] = Math.round(cw[i] * sc);
    const bd = noBorder ? '<w:tblBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/></w:tblBorders>' : '<w:tblBorders><w:top w:val="single" w:sz="4" w:color="8A9A96"/><w:left w:val="single" w:sz="4" w:color="8A9A96"/><w:bottom w:val="single" w:sz="4" w:color="8A9A96"/><w:right w:val="single" w:sz="4" w:color="8A9A96"/><w:insideH w:val="single" w:sz="4" w:color="8A9A96"/><w:insideV w:val="single" w:sz="4" w:color="8A9A96"/></w:tblBorders>';
    let x = `<w:tbl><w:tblPr><w:bidiVisual/><w:tblW w:w="${contentTw}" w:type="dxa"/>${bd}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="${onePage ? 0 : 30}" w:type="dxa"/><w:left w:w="${onePage ? 45 : 80}" w:type="dxa"/><w:bottom w:w="${onePage ? 0 : 30}" w:type="dxa"/><w:right w:w="${onePage ? 45 : 80}" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${cw.map(w => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>`;
    for (let ri = 0; ri < grid.length; ri++) {
      const tr = rows[ri]; const isHead = tr && tr.parentElement?.tagName === 'THEAD';
      x += `<w:tr><w:trPr><w:cantSplit/>${isHead ? '<w:tblHeader/>' : ''}</w:trPr>`;
      for (let ci = 0; ci < ncol; ci++) {
        const g = grid[ri][ci];
        if (!g) { x += `<w:tc><w:tcPr><w:tcW w:w="${cw[ci]}" w:type="dxa"/></w:tcPr><w:p/></w:tc>`; continue; }
        if (!g.origin && !g.cont) continue;
        const td = g.td; const span = g.cs; const wd = cw.slice(ci, ci + span).reduce((a, b) => a + b, 0);
        const vm = (td.rowSpan || 1) > 1 ? (g.origin ? '<w:vMerge w:val="restart"/>' : '<w:vMerge/>') : '';
        let fill = ''; const trc = td.parentElement.className || '';
        if (td.tagName === 'TH' && !noBorder) fill = /info/.test(cls) ? 'F0F6F4' : 'E3EFEC';
        if (/dom/.test(trc)) fill = 'F4EFE1'; if (/total/.test(cls)) fill = 'F7FAF9';
        if (td.dataset.bg) fill = td.dataset.bg.replace('#', '').toUpperCase() === 'FFFFFF' ? '' : td.dataset.bg.replace('#', '').toUpperCase();
        const st = { sz: /tfm/.test(cls) ? (td.style.fontSize ? parseFloat(td.style.fontSize) : 10.5) : /info|rating|total/.test(cls) || !noBorder ? 12 : 13, b: td.tagName === 'TH' || /dom/.test(trc) || td.dataset.b === '1', color: /dom/.test(trc) ? '5A4210' : (td.classList.contains('mark') ? '0E6B5C' : '') };
        if (td.dataset.fg) st.color = td.dataset.fg.replace('#', '').toUpperCase();
        const center = td.classList.contains('mark') || td.classList.contains('lvh') || td.classList.contains('n') || td.classList.contains('hc') || /total|signs/.test(cls) || td.getAttribute('align') === 'center' || td.style.textAlign === 'center';
        const jc = center ? 'center' : (td.getAttribute('align') === 'left' ? 'left' : '');
        let inner = '';
        if (g.origin) { const lines = await inlines(td, st, wd / 15 - 10); inner = lines.map(l => para(l.join(''), { jc, after: 0 })).join(''); }
        x += `<w:tc><w:tcPr><w:tcW w:w="${wd}" w:type="dxa"/>${span > 1 ? `<w:gridSpan w:val="${span}"/>` : ''}${vm}${fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>` : ''}<w:vAlign w:val="${noBorder ? 'center' : 'top'}"/></w:tcPr>${inner || '<w:p><w:pPr><w:bidi/></w:pPr></w:p>'}</w:tc>`;
      }
      x += `</w:tr>`;
    }
    return x + `</w:tbl>` + (onePage ? `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="60" w:lineRule="exact"/></w:pPr></w:p>` : para('', { after: 60 }));
  }
  async function block(n) {
    if (n.nodeType === 3) { const t = n.textContent.trim(); return t ? para(run(t, {})) : ''; }
    if (n.nodeType !== 1) return ''; const c = n.classList; const tag = n.tagName;
    if (tag === 'STYLE' || tag === 'SCRIPT') return '';
    if (tag === 'TABLE') return await table(n);
    if (c.contains('pbreak')) return para('', { pageBreak: true, after: 0 });
    if (c.contains('hline')) return para('', { line: true, after: 120 });
    if (c.contains('doc-title')) return para(run(n.textContent.trim(), { b: true, sz: 18, color: '0E6B5C' }), { jc: 'center', after: 40, keep: true });
    if (c.contains('doc-sub')) return para(run(n.textContent.trim(), { sz: 11, color: '666666' }), { jc: 'center', after: 120 });
    if (c.contains('dsec-t')) return para(run(n.textContent.trim(), { b: true, sz: 13, color: 'FFFFFF' }), { shade: '0E6B5C', before: 120, after: 60, keep: true, jc: n.style.textAlign === 'center' ? 'center' : '' });
    if (c.contains('dlabel')) return para(run(n.textContent.trim(), { b: true, sz: 13, color: '0E6B5C' }), { before: 60, after: 20, keep: true });
    if (c.contains('dtext')) { const lines = await inlines(n, { sz: 13 }); return lines.map(l => para(l.join('') || run(' ', {}), { border: true, after: 0 })).join('') + para('', { after: 40 }); }
    if (c.contains('footnote')) return para(run(n.textContent.trim(), { sz: 9.5, color: '777777' }), { jc: 'center', before: 240 });
    if (c.contains('kpis')) { const t = document.createElement('table'); t.className = 'dtbl total'; const tr = t.insertRow(); [...n.children].forEach(d => { const td = tr.insertCell(); td.innerHTML = d.innerHTML.replace(/<b>/, '<b>').replace(/<\/b>/, '</b><br>'); }); return await table(t); }
    if (c.contains('bachart')) return [...n.querySelectorAll('.barow')].map(r => para(run(r.querySelector('.bal')?.textContent + ': ', { b: true, sz: 12 }) + run([...r.querySelectorAll('.bar span')].map(s => s.textContent).join(' ← '), { sz: 12 }))).join('');
    if (c.contains('dfiles')) { const t = document.createElement('table'); t.className = 'dhead'; let tr; [...n.querySelectorAll('figure')].forEach((f, i) => { if (i % 3 === 0) tr = t.insertRow(); const td = tr.insertCell(); td.setAttribute('align', 'center'); td.innerHTML = f.innerHTML; }); return await table(t); }
    if (c.contains('cover')) { let x = ''; for (const ch of n.children) { if (ch.classList.contains('kpis')) x += await block(ch); else x += para(run(ch.textContent.trim(), { b: ch.classList.contains('ct'), sz: ch.classList.contains('ct') ? 28 : 16, color: ch.classList.contains('ct') ? '0E6B5C' : '' }), { jc: 'center', before: ch.classList.contains('ct') ? 600 : 80 }); } return x; }
    if (tag === 'IMG') return para(await imgRun(n), { jc: 'center' });
    if (c.contains('small')) { const lines = await inlines(n, { sz: 10.5, color: '444444' }); return lines.map(l => para(l.join(''))).join(''); }
    // عنصر عام: إذا احتوى عناصر كتلية نعالجها، وإلا فقرة
    const hasBlock = [...n.children].some(ch => ['TABLE', 'DIV', 'P', 'FIGURE', 'SVG', 'IMG'].includes(ch.tagName.toUpperCase()) || ch.tagName === 'svg');
    if (hasBlock) { let x = ''; for (const ch of n.childNodes) x += await block(ch); return x; }
    const lines = await inlines(n, {}); return lines.map(l => l.length ? para(l.join('')) : '').join('');
  }
  let body = ''; for (const ch of root.childNodes) body += await block(ch);
  root.remove();
  const sect = `<w:sectPr><w:pgSz w:w="${pageW}" w:h="${pageH}"${landscape ? ' w:orient="landscape"' : ''}/><w:pgMar w:top="${mar}" w:right="${mar}" w:bottom="${mar}" w:left="${mar}" w:header="400" w:footer="400" w:gutter="0"/><w:bidi/></w:sectPr>`;
  const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
  const files = [
    { name: '[Content_Types].xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpg" ContentType="image/jpeg"/><Default Extension="gif" ContentType="image/gif"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>` },
    { name: '_rels/.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>` },
    { name: 'docProps/core.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${xmlEsc(title)}</dc:title><dc:creator>${xmlEsc(S.settings.supervisor || S.settings.orgLeft)}</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().slice(0, 19)}Z</dcterms:created></cp:coreProperties>` },
    { name: 'word/_rels/document.xml.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdS" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rIdT" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>${media.map(m => `<Relationship Id="${m.rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${m.name}"/>`).join('')}</Relationships>` },
    { name: 'word/settings.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:defaultTabStop w:val="720"/><w:characterSpacingControl w:val="doNotCompress"/><w:themeFontLang w:val="en-US" w:bidi="ar-SA"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>` },
    { name: 'word/styles.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="${DX_FONT}"/><w:sz w:val="28"/><w:szCs w:val="28"/><w:lang w:val="en-US" w:bidi="ar-SA"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:bidi/><w:spacing w:after="60" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:pPr><w:bidi/></w:pPr><w:rPr><w:rtl/></w:rPr></w:style><w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:bidiVisual/><w:tblCellMar><w:left w:w="108" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>` },
    { name: 'word/document.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${NS}><w:body>${body}${sect}</w:body></w:document>` }
  ];
  media.forEach(m => { const bin = atob(m.b64); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); files.push({ name: 'word/media/' + m.name, data: u8 }); });
  return new Blob([zipStore(files)], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}
