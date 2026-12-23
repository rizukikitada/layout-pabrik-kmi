// Menyusun data dashboard menjadi lembar form (1 lembar per mesin, 20 baris per lembar):
// "Isi material" -> KMI-ENG-FR-010, "Waktu dandori" -> KMI-ENG-FR-011.
// Dipakai oleh checksheet.html (web) dan buat-checksheet-material.js / buat-checksheet-dandori.js (Excel).
const wib = t => { const s = new Date(Date.parse(t) + 7 * 36e5).toISOString(); return { iso: s.slice(0, 10), tgl: s.slice(0, 10).split('-').reverse().join('/'), jam: s.slice(11, 16).replace(':', '.') }; };
// "PP - 90992" -> nama PP, grade 90992; "PC ABS 3000" -> PC ABS / 3000; lainnya apa adanya
function pisahJenis(j) {
  const m = /^(.*?)\s*-\s*(\S.*)$/.exec(j) || /^(.*\D)\s+(\d{3,})$/.exec(j);
  return m ? [m[1].trim(), m[2].trim()] : [j.replace(/\s*-\s*$/, '').trim(), ''];
}

/** kelompokkan per mesin (mesin lama dulu), urut waktu, potong 20 baris per lembar */
function lembaran(log, waktu, isi, { dari, sampai, ton }) {
  const per = {};
  log.map(r => ({ ...r, w: wib(r[waktu]) })).filter(r => (!dari || r.w.iso >= dari) && (!sampai || r.w.iso <= sampai)).sort((a, b) => (a[waktu] < b[waktu] ? -1 : 1)).forEach(r => (per[r.machine] = per[r.machine] || []).push(r));
  const urut = id => (/-n\d+$/.test(id) ? 100 : 0) + +/\d+$/.exec(id)[0], out = [];
  Object.keys(per).sort((a, b) => urut(a) - urut(b)).forEach(id => { const L = per[id], n = Math.ceil(L.length / 20), M = id.toUpperCase();
    for (let h = 0; h < n; h++) out.push({ nama: M + (n > 1 ? ` (${h + 1})` : ''), mesin: M, ton: ton(id) ? ton(id) + ' T' : '', hal: h + 1, dari: n, baris: L.slice(h * 20, h * 20 + 20).map(isi) }); });
  return out;
}
const susun = (log, o) => lembaran(log.filter(r => !r.batal), 'at', r => { const [nama, grade] = pisahJenis(r.jenis || ''); return { tgl: r.w.tgl, model: o.model(r.code), part: r.code || '', nama, grade, lot: r.lot || '', start: '', finish: r.w.jam, kg: +r.kg, pic: r.by, ket: '' }; }, o);
/** dandori mold saja (stop trouble, stop total dan trial tidak ikut); tanpa part baru = mold dilepas */
const susunDandori = (log, o) => lembaran(log.filter(r => !r.trouble && !r.total && !r.uji && r.dStart && r.dEnd && (r.code || r.from)), 'dStart', r => {
  const c = r.code || r.from, a = r.dBy || '', b = r.fBy || a;
  return { tgl: r.w.tgl, part: c, model: (r.code && r.proj) || o.model(c), start: r.w.jam, finish: wib(r.dEnd).jam, pic: a && b !== a ? a + '/' + b : b, ket: r.code ? '' : 'Lepas mold' }; }, o);
/** kotak tanda tangan form material dan dandori: [judul, nama], kiri ke kanan. Ubah nama di sini, web dan Excel ikut. */
const TTD = [['Disetujui', 'Rizky'], ['Diperiksa', 'Zahrul'], ['Dibuat', 'Team Dandori']];
if (typeof module !== 'undefined') module.exports = { TTD, susun, susunDandori, pisahJenis, wib };
