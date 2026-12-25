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
const susun = (log, o) => lembaran(log.filter(r => !r.batal), 'at', r => { const [nama, grade] = pisahJenis(r.jenis || ''); return { tgl: r.w.tgl, model: o.model(r.code), part: r.code || '', nama, grade, lot: r.lot || '', start: r.start ? wib(r.start).jam : '', finish: r.w.jam, kg: +r.kg, pic: r.by, ket: [r.ng ? 'MATERIAL NG' : '', r.ket || ''].filter(Boolean).join(' - '), ng: !!r.ng }; }, o); // ng = baris merah
/** dandori mold saja (stop trouble, stop total dan trial tidak ikut); tanpa part baru = mold dilepas */
const susunDandori = (log, o) => lembaran(log.filter(r => !r.trouble && !r.total && !r.uji && r.dStart && r.dEnd && (r.code || r.from)), 'dStart', r => {
  const c = r.code || r.from, a = r.dBy || '', b = r.fBy || a;
  return { tgl: r.w.tgl, part: c, model: (r.code && r.proj) || o.model(c), start: r.w.jam, finish: wib(r.dEnd).jam, pic: a && b !== a ? a + '/' + b : b, ket: r.code ? '' : 'Lepas mold' }; }, o);
/** kotak tanda tangan form material dan dandori: [judul, nama], kiri ke kanan. Ubah nama di sini, web dan Excel ikut. */
const TTD = [['Disetujui', 'Rizky'], ['Diperiksa', 'Zahrul'], ['Dibuat', 'Team Dandori']];
/** LIST BAD NEWS (tab SETTER). Ubah No Dokumen / revisi / tanda tangan di sini: web dan Excel ikut. */
const BADNEWS = {"rev": "0/0", "no": "KMI-ENG-FR-031", "ttd": [["Disetujui", "Rizky"], ["Diperiksa", "Zainal"], ["Dibuat", "Setter"]]};
/** kendala yang masuk List Bad News: stop trouble, kendala saat setting, stop total yang bermasalah.
 *  Tidak masuk: PM, libur, "Tidak ada order" tanpa keterangan, stop di bawah 1 menit. Yang masih berhenti = Open. */
const SEPF = ' | Perbaikan: ', pisahKet = s => { s = s || ''; const i = s.indexOf(SEPF); return i < 0 ? [s, ''] : [s.slice(0, i), s.slice(i + SEPF.length)]; };
function susunBadNews(log, { dari, sampai, mesin, st = {}, model = () => '' }) {
  const R = [], biasa = (y, k) => /^(Preventive|Libur)/.test(y) || (/^Tidak ada order/.test(y) && !k);
  const add = (m, x, a, b, mn, why, ket, by, fin, jenis) => {
    if (!a || (b && !(mn >= 1)) || (jenis === 'Stop total' && biasa(why, ket))) return;
    let [sebab, fix] = pisahKet(ket);
    if (!why || why === 'Lain-lain' || /^Tidak ada order/.test(why)) { why = (sebab && sebab !== '-' ? sebab : '') || 'Lain-lain (belum ditulis)'; sebab = ''; }
    R.push({ m, x, a, b, mn, why, ket: sebab === '-' ? '' : sebab, fix, pic: (by || '') + (fin && fin !== by ? '/' + fin : ''), jenis });
  };
  log.forEach(x => { const m = x.machine;
    if (x.trouble) add(m, x, x.xStart, x.xEnd, x.xMin, x.xWhy || '', x.xKet || '', x.xBy, x.xFin, 'Stop trouble');
    else if (x.total) add(m, x, x.oStart, x.oEnd, x.oMin, x.oWhy || '', x.oKet || '', x.oBy, x.oFin, 'Stop total');
    else if (x.sWhy && x.sStart) add(m, x, x.sStart, x.sEnd, x.sMin, x.sWhy, x.sKet || '', x.sBy, x.sFin, 'Setting'); });
  Object.entries(st || {}).forEach(([m, x]) => { // masih berhenti sekarang = Open
    if (x.phase === 'trouble') add(m, x, x.xStart, null, 0, x.xWhy || '', x.xKet || '', x.xBy, '', 'Stop trouble');
    if (x.phase === 'off') add(m, x, x.oStart, null, 0, x.oWhy || '', x.oKet || '', x.oBy, '', 'Stop total'); });
  const L = R.map(r => ({ ...r, w: wib(r.a) })).filter(r => (!dari || r.w.iso >= dari || !r.b) && (!sampai || r.w.iso <= sampai) && (!mesin || r.m.toUpperCase() === mesin))
    .sort((p, q) => (p.a < q.a ? -1 : 1)).map(r => ({ tgl: r.w.tgl, mesin: r.m.toUpperCase(), part: r.x.code || '', model: r.x.proj || model(r.x.code) || '', jenis: r.jenis,
      masalah: r.why, penyebab: r.ket, perbaikan: r.fix, start: r.w.jam, finish: r.b ? wib(r.b).jam : '', lama: r.b ? Math.round(r.mn) : '', pic: r.pic, status: r.b ? 'Close' : 'Open', tindakan: '' }));
  const n = Math.ceil(L.length / 20), out = [];
  for (let h = 0; h < n; h++) out.push({ nama: 'Hal ' + (h + 1), mesin: '', hal: h + 1, dari: n, baris: L.slice(h * 20, h * 20 + 20) });
  return out;
}
if (typeof module !== 'undefined') module.exports = { TTD, BADNEWS, susunBadNews, susun, susunDandori, pisahJenis, wib };
