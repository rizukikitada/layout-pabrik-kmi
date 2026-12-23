// Menyusun data "Isi material" menjadi lembar form KMI-ENG-FR-010 (1 lembar per mesin, 20 baris per lembar).
// Dipakai oleh checksheet.html (web) dan buat-checksheet-material.js (Excel).
const wib = t => { const s = new Date(Date.parse(t) + 7 * 36e5).toISOString(); return { iso: s.slice(0, 10), tgl: s.slice(0, 10).split('-').reverse().join('/'), jam: s.slice(11, 16).replace(':', '.') }; };
// "PP - 90992" -> nama PP, grade 90992; "PC ABS 3000" -> PC ABS / 3000; lainnya apa adanya
function pisahJenis(j) {
  const m = /^(.*?)\s*-\s*(\S.*)$/.exec(j) || /^(.*\D)\s+(\d{3,})$/.exec(j);
  return m ? [m[1].trim(), m[2].trim()] : [j.replace(/\s*-\s*$/, '').trim(), ''];
}

function susun(log, { dari, sampai, ton, model }) {
  const per = {};
  log.filter(r => !r.batal).map(r => ({ ...r, w: wib(r.at) })).filter(r => (!dari || r.w.iso >= dari) && (!sampai || r.w.iso <= sampai)).sort((a, b) => (a.at < b.at ? -1 : 1)).forEach(r => (per[r.machine] = per[r.machine] || []).push(r));
  const urut = id => (/-n\d+$/.test(id) ? 100 : 0) + +/\d+$/.exec(id)[0], out = [];
  Object.keys(per).sort((a, b) => urut(a) - urut(b)).forEach(id => { const L = per[id], n = Math.ceil(L.length / 20), M = id.toUpperCase();
    for (let h = 0; h < n; h++) out.push({ nama: M + (n > 1 ? ` (${h + 1})` : ''), mesin: M, ton: ton(id) ? ton(id) + ' T' : '', hal: h + 1, dari: n,
      baris: L.slice(h * 20, h * 20 + 20).map(r => { const [nama, grade] = pisahJenis(r.jenis || ''); return { tgl: r.w.tgl, model: model(r.code), part: r.code || '', nama, grade, lot: r.lot || '', start: '', finish: r.w.jam, kg: +r.kg, pic: r.by, ket: '' }; }) }); });
  return out;
}
if (typeof module !== 'undefined') module.exports = { susun, pisahJenis, wib };
