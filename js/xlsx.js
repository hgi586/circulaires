// Écriture d'un classeur Excel (.xlsx) à partir des feuilles du rapport, sans bibliothèque externe.
export const COLORS = { vert: "C6EFCE", jaune: "FFF2CC", rouge: "F8CBAD", gris: "EEEEEE", entete: "D9E2F3",
  bande: "DBE9F6", bande2: "F3F3F3" };

const enc = new TextEncoder();
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]))
  .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");

// ---------------------------------------------------------------- zip (sans compression)
const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();
function crc32(b) { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

function zip(files) {
  const parts = [], central = [];
  let offset = 0;
  const now = new Date();
  const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  for (const [name, text] of files) {
    const data = enc.encode(text), nm = enc.encode(name), crc = crc32(data);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
    h.setUint16(10, dosTime, true); h.setUint16(12, dosDate, true); h.setUint32(14, crc, true);
    h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nm.length, true);
    parts.push(new Uint8Array(h.buffer), nm, data);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true);
    c.setUint16(12, dosTime, true); c.setUint16(14, dosDate, true); c.setUint32(16, crc, true);
    c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, nm.length, true);
    c.setUint32(42, offset, true);
    central.push(new Uint8Array(c.buffer), nm);
    offset += 30 + nm.length + data.length;
  }
  const size = central.reduce((a, b) => a + b.length, 0);
  const e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true);
  e.setUint32(12, size, true); e.setUint32(16, offset, true);
  return new Blob([...parts, ...central, new Uint8Array(e.buffer)],
    { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

// ---------------------------------------------------------------- styles
const colLetter = (n) => { let s = ""; n++; while (n) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
const serial = (iso) => (Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) - Date.UTC(1899, 11, 30)) / 86400000;
const FMT = { money: 164, pct: 165, date: 166, num: 0, text: 0 };

class Styles {
  constructor(lang = "fr") {
    this.lang = lang;
    this.fills = ["none", "gray125", ...Object.keys(COLORS)];
    this.xfs = [[0, 0, 0, false]]; // [numFmt, fill, font, wrap]
    this.index = new Map([["0|0|0|false", 0]]);
  }
  id(kind, color, bold, wrap, title) {
    const fill = color && COLORS[color] ? this.fills.indexOf(color) : 0;
    const font = title ? 2 : bold ? 1 : 0;
    const key = [FMT[kind], fill, font, wrap].join("|");
    if (!this.index.has(key)) { this.index.set(key, this.xfs.length); this.xfs.push([FMT[kind], fill, font, wrap]); }
    return this.index.get(key);
  }
  xml() {
    const fills = this.fills.map((f) => f === "none" || f === "gray125"
      ? `<fill><patternFill patternType="${f}"/></fill>`
      : `<fill><patternFill patternType="solid"><fgColor rgb="FF${COLORS[f]}"/><bgColor indexed="64"/></patternFill></fill>`).join("");
    const xfs = this.xfs.map(([n, fi, fo, w]) =>
      `<xf numFmtId="${n}" fontId="${fo}" fillId="${fi}" borderId="0" xfId="0"` +
      `${n ? ' applyNumberFormat="1"' : ""}${fi ? ' applyFill="1"' : ""}${fo ? ' applyFont="1"' : ""} applyAlignment="1">` +
      `<alignment vertical="top"${w ? ' wrapText="1"' : ""}/></xf>`).join("");
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<numFmts count="3"><numFmt numFmtId="164" formatCode="' +
      (this.lang === "en" ? '&quot;$&quot;0.00' : '0.00&quot; $&quot;') + '"/>' +
      '<numFmt numFmtId="165" formatCode="' + (this.lang === "en" ? '0&quot;%&quot;' : '0&quot; %&quot;') + '"/><numFmt numFmtId="166" formatCode="yyyy\\-mm\\-dd"/></numFmts>' +
      '<fonts count="3"><font><sz val="10"/><name val="Arial"/></font><font><b/><sz val="10"/><name val="Arial"/></font>' +
      '<font><b/><sz val="14"/><name val="Arial"/></font></fonts>' +
      `<fills count="${this.fills.length}">${fills}</fills>` +
      '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      `<cellXfs count="${this.xfs.length}">${xfs}</cellXfs>` +
      '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  }
}

// ---------------------------------------------------------------- feuilles
function sheetXml(sh, st) {
  const links = [];
  const ncols = Math.max(sh.widths.length, ...sh.rows.map((r) => r.cells.length), 1);
  const rowsXml = sh.rows.map((row, ri) => {
    const cells = row.cells.map((raw, ci) => {
      let v = raw, color = row.color, bold = row.bold, wrap = sh.wrap, title = false;
      if (v && typeof v === "object" && "cell" in v) {
        color = v.color || color; bold = v.bold || bold; if (v.wrap) wrap = true; title = v.color === "titre"; v = v.cell;
      }
      const ref = colLetter(ci) + (ri + 1);
      if (v === null || v === undefined || v === "") {
        return color || bold ? `<c r="${ref}" s="${st.id("text", color, bold, wrap, title)}"/>` : "";
      }
      if (typeof v === "object" && v.t === "link") {
        links.push([ref, v.url]);
        return `<c r="${ref}" s="${st.id("text", color, bold, wrap)}" t="inlineStr"><is><t>${esc(v.text)}</t></is></c>`;
      }
      if (typeof v === "object" && v.t === "date") return `<c r="${ref}" s="${st.id("date", color, bold, wrap)}"><v>${serial(v.v)}</v></c>`;
      if (typeof v === "object" && (v.t === "money" || v.t === "pct")) {
        return `<c r="${ref}" s="${st.id(v.t, color, bold, wrap)}"><v>${v.v}</v></c>`;
      }
      if (typeof v === "number") return `<c r="${ref}" s="${st.id("num", color, bold, wrap)}"><v>${v}</v></c>`;
      return `<c r="${ref}" s="${st.id("text", color, bold, wrap, title)}" t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
    }).join("");
    return `<row r="${ri + 1}">${cells}</row>`;
  }).join("");
  const cols = sh.widths.length
    ? "<cols>" + sh.widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${(w * 5.3).toFixed(2)}" customWidth="1"/>`).join("") + "</cols>" : "";
  const view = sh.freeze
    ? `<sheetViews><sheetView workbookViewId="0"><pane ySplit="${sh.freeze}" topLeftCell="A${sh.freeze + 1}" activePane="bottomLeft" state="frozen"/>` +
      `<selection pane="bottomLeft" activeCell="A${sh.freeze + 1}" sqref="A${sh.freeze + 1}"/></sheetView></sheetViews>`
    : '<sheetViews><sheetView workbookViewId="0"/></sheetViews>';
  const hdrLen = sh.rows[0]?.cells.length || 1;
  const filter = sh.autofilter && sh.rows.length ? `<autoFilter ref="A1:${colLetter(hdrLen - 1)}${sh.rows.length}"/>` : "";
  const hl = links.length ? "<hyperlinks>" + links.map(([ref], i) => `<hyperlink ref="${ref}" r:id="rId${i + 1}"/>`).join("") + "</hyperlinks>" : "";
  const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
    'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    `<dimension ref="A1:${colLetter(ncols - 1)}${Math.max(sh.rows.length, 1)}"/>${view}<sheetFormatPr defaultRowHeight="13"/>${cols}` +
    `<sheetData>${rowsXml}</sheetData>${filter}${hl}` +
    '<pageMargins left="0.4" right="0.4" top="0.4" bottom="0.4" header="0.3" footer="0.3"/>' +
    '<pageSetup orientation="landscape"/></worksheet>';
  const rels = links.length ? '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    links.map(([, url], i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${esc(url)}" TargetMode="External"/>`).join("") +
    "</Relationships>" : null;
  return [xml, rels];
}

/** Feuilles du rapport → Blob .xlsx */
export function toXlsx(sheets, lang = "fr") {
  const st = new Styles(lang);
  const files = [];
  const names = [], defined = [];
  sheets.forEach((sh, i) => {
    const [xml, rels] = sheetXml(sh, st);
    files.push([`xl/worksheets/sheet${i + 1}.xml`, xml]);
    if (rels) files.push([`xl/worksheets/_rels/sheet${i + 1}.xml.rels`, rels]);
    names.push(`<sheet name="${esc(sh.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`);
    const q = "'" + sh.name.replace(/'/g, "''") + "'";
    if (sh.autofilter && sh.rows.length)
      defined.push(`<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">${esc(q)}!$A$1:$${colLetter((sh.rows[0]?.cells.length || 1) - 1)}$${sh.rows.length}</definedName>`);
    if (sh.freeze) defined.push(`<definedName name="_xlnm.Print_Titles" localSheetId="${i}">${esc(q)}!$1:$${sh.freeze}</definedName>`);
  });
  const ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
    sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("") +
    "</Types>";
  const rootRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>';
  const wb = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    `<bookViews><workbookView activeTab="0"/></bookViews><sheets>${names.join("")}</sheets>` +
    (defined.length ? `<definedNames>${defined.join("")}</definedNames>` : "") + "</workbook>";
  const wbRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("") +
    `<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
  // styles en dernier : les feuilles ont enregistré leurs combinaisons
  return zip([["[Content_Types].xml", ct], ["_rels/.rels", rootRels], ["xl/workbook.xml", wb],
    ["xl/_rels/workbook.xml.rels", wbRels], ...files, ["xl/styles.xml", st.xml()]]);
}
