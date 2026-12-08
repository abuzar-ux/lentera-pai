/* Lentera PAI: portal guru. */
{
  const el = (id) => document.getElementById(id);
  const S = { pin: '', peng: null, materi: [], sumber: [], edit: null, kotor: false, hal: 'materi' };
  el('logo').innerHTML = LP.bintang8();
  el('pola-masuk').innerHTML = LP.pola('rgba(255,255,255,.09)', 1.2);
  const g = (aksi, data) => LP.panggil(aksi, Object.assign({ pin: S.pin }, data || {}));
  const awal = (location.hash.match(/^#paket=(.+)$/) || [])[1] || '';
  if (awal) history.replaceState(null, '', location.pathname + location.search);

  /* ---------- masuk ---------- */
  async function masuk(pin, diam) {
    el('pesan-masuk').classList.add('tersembunyi');
    el('tombol-masuk').disabled = true;
    try {
      const r = await LP.panggil('masuk', { pin: pin });
      S.pin = pin; S.peng = r.pengaturan;
      if (el('ingat').checked) { try { localStorage.setItem('lentera_pin', pin); } catch (e) { /* abaikan */ } }
      el('layar-masuk').classList.add('tersembunyi');
      el('aplikasi').classList.remove('tersembunyi');
      el('nav').classList.remove('tersembunyi');
      el('keluar').classList.remove('tersembunyi');
      siapkan();
      await muatMateri();
      if (awal) bukaPaketDariLink(awal);
    } catch (e) {
      try { localStorage.removeItem('lentera_pin'); } catch (e2) { /* abaikan */ }
      if (!diam) { el('pesan-masuk').textContent = e.message; el('pesan-masuk').classList.remove('tersembunyi'); }
    } finally { el('tombol-masuk').disabled = false; }
  }
  el('form-masuk').addEventListener('submit', (e) => { e.preventDefault(); masuk(el('pin').value.trim()); });
  el('keluar').onclick = () => { try { localStorage.removeItem('lentera_pin'); } catch (e) { /* abaikan */ } location.reload(); };
  let simpanPin = '';
  try { simpanPin = localStorage.getItem('lentera_pin') || ''; } catch (e) { simpanPin = ''; }
  if (simpanPin) masuk(simpanPin, true);
  if (awal && !simpanPin) { el('pesan-masuk').textContent = 'Ada paket materi dari Studio Claude. Masukkan PIN untuk membukanya.'; el('pesan-masuk').classList.remove('tersembunyi'); el('pesan-masuk').style.background = 'var(--mapel-muda)'; el('pesan-masuk').style.color = 'var(--mapel)'; }

  function siapkan() {
    const p = S.peng;
    el('nama-app').textContent = p.namaAplikasi || 'Lentera PAI';
    const studio = el('ke-studio');
    const urlStudio = p.studioUrl || (window.LENTERA || {}).studio;
    if (urlStudio) { studio.href = urlStudio; studio.onclick = null; }
    else { studio.removeAttribute('href'); studio.onclick = () => { LP.toast('Isi dulu link Studio Claude di menu Pengaturan.'); pindah('pengaturan'); }; }
    isiPilihan(el('f-jenjang'), [['', 'Semua jenjang']].concat(p.jenjang.map((j) => [j.id, j.nama])), el('f-jenjang').value);
    isiKelasFilter();
    isiPilihan(el('f-mapel'), [['', 'Semua mapel']].concat(p.mapel.map((m) => [m.id, m.nama])), el('f-mapel').value);
    isiPilihan(el('u-jenjang'), p.jenjang.map((j) => [j.id, j.nama]), el('u-jenjang').value);
    isiKelasUnggah();
    isiPilihan(el('u-mapel'), p.mapel.map((m) => [m.id, m.nama]).concat([['umum', 'Umum / semua mapel']]), el('u-mapel').value);
    el('link-murid').value = new URL('./', location.href).href;
  }
  function isiPilihan(sel, daftar, nilai) {
    sel.innerHTML = daftar.map((x) => '<option value="' + LP.esc(x[0]) + '">' + LP.esc(x[1]) + '</option>').join('');
    if (daftar.some((x) => x[0] === nilai)) sel.value = nilai;
  }
  function isiKelasFilter() {
    const j = LP.cariJenjang(S.peng, el('f-jenjang').value);
    isiPilihan(el('f-kelas'), [['', 'Semua kelas']].concat((el('f-jenjang').value ? j.kelas : []).map((k) => [k, 'Kelas ' + k])), el('f-kelas').value);
  }
  function isiKelasUnggah() {
    const j = LP.cariJenjang(S.peng, el('u-jenjang').value);
    isiPilihan(el('u-kelas'), j.kelas.map((k) => [k, 'Kelas ' + k]).concat([['semua', 'Semua kelas']]), el('u-kelas').value);
  }
  el('f-jenjang').onchange = () => { isiKelasFilter(); gambarMateri(); };
  el('f-kelas').onchange = gambarMateri;
  el('f-mapel').onchange = gambarMateri;
  el('u-jenjang').onchange = isiKelasUnggah;

  /* ---------- navigasi ---------- */
  function pindah(h) {
    S.hal = h;
    document.querySelectorAll('[data-hal]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.hal === h)));
    ['materi', 'pustaka', 'hasil', 'pengaturan'].forEach((x) => el('hal-' + x).classList.toggle('tersembunyi', x !== h));
    if (h === 'pustaka') muatSumber();
    if (h === 'hasil') siapHasil();
    if (h === 'pengaturan') isiPengaturan();
    window.scrollTo(0, 0);
  }
  document.querySelectorAll('[data-hal]').forEach((b) => b.addEventListener('click', () => pindah(b.dataset.hal)));

  /* ---------- daftar materi ---------- */
  async function muatMateri() {
    try { S.materi = (await g('daftarMateri')).materi; gambarMateri(); }
    catch (e) { el('daftar-materi').innerHTML = '<div class="galat">' + LP.esc(e.message) + '</div>'; }
  }
  const kunciGrup = (m) => m.jenjang + '|' + m.kelas + '|' + m.mapel;
  function gambarMateri() {
    const fj = el('f-jenjang').value, fk = el('f-kelas').value, fm = el('f-mapel').value;
    const tampil = S.materi.filter((m) => (!fj || m.jenjang === fj) && (!fk || m.kelas === fk) && (!fm || m.mapel === fm));
    if (!S.materi.length) {
      el('daftar-materi').innerHTML = '<div class="kartu kosong-besar"><h2>Belum ada materi</h2><p>Buat materi dari ebook lewat Studio Claude, tulis sendiri, atau pasang 3 contoh materi (Aqidah, Fiqih, Siroh) untuk melihat hasilnya. Contoh boleh dihapus kapan saja.</p>' +
        '<button class="btn utama" id="pasang-contoh">Pasang 3 contoh materi</button></div>';
      el('pasang-contoh').onclick = pasangContoh;
      return;
    }
    if (!tampil.length) { el('daftar-materi').innerHTML = '<div class="kartu kosong-besar"><p>Tidak ada materi untuk pilihan ini.</p></div>'; return; }
    const grup = {};
    tampil.forEach((m) => { (grup[kunciGrup(m)] = grup[kunciGrup(m)] || []).push(m); });
    const urutJ = S.peng.jenjang.map((j) => j.id), urutM = S.peng.mapel.map((m) => m.id);
    const kunci = Object.keys(grup).sort((a, b) => {
      const [ja, ka, ma] = a.split('|'), [jb, kb, mb] = b.split('|');
      return (urutJ.indexOf(ja) - urutJ.indexOf(jb)) || ka.localeCompare(kb, 'id', { numeric: true }) || (urutM.indexOf(ma) - urutM.indexOf(mb));
    });
    el('daftar-materi').innerHTML = kunci.map((k) => {
      const daftar = grup[k].sort((a, b) => a.urutan - b.urutan);
      const [j, kls, mp] = k.split('|');
      const M = LP.cariMapel(S.peng, mp), J = LP.cariJenjang(S.peng, j);
      return '<div class="kartu grup" data-grup="' + LP.esc(k) + '"><div class="grup-kepala"><h2><i style="background:' + LP.esc(M.warna) + '"></i>' + LP.esc(M.nama) + ' · ' + LP.esc(J.nama) + ' kelas ' + LP.esc(kls) + '</h2>' +
        '<button class="btn kecil" data-link-kelas="' + LP.esc(k) + '">Link kelas untuk murid</button></div>' +
        daftar.map((m, i) => {
          const r = m.ringkas || {};
          const ket = [m.buku, r.bagian ? r.bagian + ' bagian' : '', (r.game || []).length ? r.game.length + ' game' : '', r.pg ? r.pg + ' PG' : '', r.uraian ? r.uraian + ' uraian' : ''].filter(Boolean).join(' · ');
          return '<div class="baris" data-id="' + LP.esc(m.id) + '"><div class="geser"><button class="btn ikon" data-naik aria-label="Naikkan"' + (i === 0 ? ' disabled' : '') + '>↑</button><button class="btn ikon" data-turun aria-label="Turunkan"' + (i === daftar.length - 1 ? ' disabled' : '') + '>↓</button></div>' +
            '<div class="nama"><b>Bab ' + LP.esc(m.bab || (i + 1)) + ' · ' + LP.esc(m.judul) + '</b><small>' + LP.esc(ket) + '</small></div>' +
            '<div class="aksi-baris"><button class="lencana status ' + (m.status === 'terbit' ? 'terbit' : 'draf') + '" data-status title="Klik untuk mengubah">' + (m.status === 'terbit' ? 'Terbit' : 'Draf') + '</button>' +
            '<a class="btn kecil" href="materi.html?id=' + encodeURIComponent(m.id) + '&guru=1" target="_blank" rel="noopener">Lihat</a><button class="btn kecil" data-edit>Edit</button><button class="btn kecil" data-link>Bagikan</button><button class="btn kecil" data-nilai>Nilai</button><button class="btn kecil bahaya" data-hapus>Hapus</button></div></div>';
        }).join('') + '</div>';
    }).join('');
    const cari = (b) => S.materi.find((m) => m.id === b.closest('.baris').dataset.id);
    el('daftar-materi').querySelectorAll('[data-naik],[data-turun]').forEach((b) => b.onclick = () => geser(cari(b), b.hasAttribute('data-naik') ? -1 : 1));
    el('daftar-materi').querySelectorAll('[data-status]').forEach((b) => b.onclick = () => ubahStatus(cari(b)));
    el('daftar-materi').querySelectorAll('[data-edit]').forEach((b) => b.onclick = () => bukaEdit(cari(b)));
    el('daftar-materi').querySelectorAll('[data-link]').forEach((b) => b.onclick = () => bagikan(cari(b)));
    el('daftar-materi').querySelectorAll('[data-nilai]').forEach((b) => b.onclick = () => { pindah('hasil'); el('h-materi').value = cari(b).id; muatHasil(); });
    el('daftar-materi').querySelectorAll('[data-hapus]').forEach((b) => b.onclick = () => hapus(cari(b)));
    el('daftar-materi').querySelectorAll('[data-link-kelas]').forEach((b) => b.onclick = () => {
      const [j, k, m] = b.dataset.linkKelas.split('|');
      bagikanLink('Link kelas untuk murid', new URL('./?' + new URLSearchParams({ j: j, k: k, m: m }), location.href).href, 'Murid langsung melihat daftar materi kelas dan mapel ini.');
    });
  }
  async function geser(m, arah) {
    const daftar = S.materi.filter((x) => kunciGrup(x) === kunciGrup(m)).sort((a, b) => a.urutan - b.urutan);
    const i = daftar.indexOf(m), j = i + arah;
    if (j < 0 || j >= daftar.length) return;
    [daftar[i], daftar[j]] = [daftar[j], daftar[i]];
    daftar.forEach((x, k) => { x.urutan = k + 1; });
    gambarMateri();
    try { await g('urutMateri', { ids: daftar.map((x) => x.id) }); }
    catch (e) { LP.toast(e.message); muatMateri(); }
  }
  async function ubahStatus(m) {
    const baru = m.status === 'terbit' ? 'draf' : 'terbit';
    try { await g('statusMateri', { id: m.id, status: baru }); m.status = baru; gambarMateri(); LP.toast(baru === 'terbit' ? 'Materi diterbitkan. Murid sudah bisa membukanya.' : 'Materi disembunyikan dari murid.'); }
    catch (e) { LP.toast(e.message); }
  }
  async function hapus(m) {
    const ya = await LP.dialog({ judul: 'Hapus materi?', isi: '<p>Materi <b>' + LP.esc(m.judul) + '</b> akan dihapus dan link-nya tidak bisa dibuka murid lagi. Nilai latihan yang sudah masuk tetap tersimpan.</p>', tombol: [{ teks: 'Batal', nilai: false }, { teks: 'Hapus', nilai: true, kelas: 'utama' }] });
    if (!ya) return;
    try { await g('hapusMateri', { id: m.id }); S.materi = S.materi.filter((x) => x.id !== m.id); gambarMateri(); LP.toast('Materi dihapus.'); }
    catch (e) { LP.toast(e.message); }
  }
  function bagikan(m) {
    const url = new URL('materi.html?id=' + encodeURIComponent(m.id), location.href).href;
    bagikanLink(m.judul, url, m.status === 'terbit' ? 'Bagikan link ini lewat WhatsApp atau tampilkan kode QR di layar kelas.' : 'Materi ini masih draf. Terbitkan dulu agar murid bisa membukanya.');
  }
  function bagikanLink(judul, url, ket) {
    let qr = '';
    if (window.qrcode) { const q = window.qrcode(0, 'M'); q.addData(url); q.make(); qr = '<div class="qr">' + q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }) + '</div>'; }
    LP.dialog({
      judul: judul,
      isi: '<p class="catatan">' + LP.esc(ket) + '</p><div class="link-kotak"><input class="isi" readonly value="' + LP.esc(url) + '"><button class="btn utama" data-salin>Salin</button></div>' + qr,
      tombol: [{ teks: 'Tutup', nilai: null }],
      siap: (d) => { d.querySelector('[data-salin]').onclick = async () => LP.toast((await LP.salin(url)) ? 'Link tersalin.' : 'Salin manual dari kotak di atas.'); }
    });
  }

  /* ---------- contoh & impor paket ---------- */
  async function pasangContoh() {
    const b = el('pasang-contoh'); b.disabled = true; b.textContent = 'Memasang...';
    try {
      const daftar = await (await fetch('contoh.json')).json();
      for (const p of daftar) {
        const m = normalPaket(p);
        m.status = 'terbit';
        await g('simpanMateri', { materi: m });
      }
      await muatMateri();
      LP.toast('3 contoh materi terpasang dan sudah terbit.');
    } catch (e) { LP.toast(e.message); b.disabled = false; b.textContent = 'Pasang 3 contoh materi'; }
  }
  const cocok = (daftar, nilai) => {
    const v = String(nilai || '').toLowerCase().trim();
    if (!v) return '';
    const x = daftar.find((d) => d.id.toLowerCase() === v || d.nama.toLowerCase() === v) || daftar.find((d) => d.nama.toLowerCase().replace(/[^a-z0-9]/g, '').includes(v.replace(/[^a-z0-9]/g, '')) || v.includes(d.id.toLowerCase()));
    return x ? x.id : '';
  };
  // Ubah paket dari Studio / berkas JSON menjadi objek materi siap edit.
  function normalPaket(p) {
    if (typeof p === 'string') p = JSON.parse(p);
    const m = p.materi || p;
    const data = m.data || m;
    const meta = Object.assign({}, data.meta || {}, m.meta || {});
    const sumber = Object.assign({}, meta, m);
    const jenjang = cocok(S.peng.jenjang, sumber.jenjang);
    const kelasDaftar = LP.cariJenjang(S.peng, jenjang).kelas;
    const ROMAWI = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10, XI: 11, XII: 12 };
    let kelas = String(sumber.kelas || '').trim().replace(/^kelas\s+/i, '');
    if (ROMAWI[kelas.toUpperCase()]) kelas = String(ROMAWI[kelas.toUpperCase()]);
    const bersih = JSON.parse(JSON.stringify(data));
    delete bersih.data; delete bersih.materi;
    ['judul', 'jenjang', 'kelas', 'mapel', 'buku', 'bab', 'status', 'id', 'format', 'versi'].forEach((k) => { delete bersih[k]; });
    bersih.meta = { durasi: meta.durasi || '' };
    if (!bersih.bagian && !bersih.pengantar) throw new Error('Paket ini tidak berisi materi Lentera PAI.');
    return {
      judul: sumber.judul || 'Materi baru', jenjang: jenjang, mapel: cocok(S.peng.mapel, sumber.mapel),
      kelas: kelasDaftar.includes(kelas) ? kelas : (kelasDaftar.find((k) => k.replace(/\D/g, '') === kelas.replace(/\D/g, '') && kelas) || ''),
      buku: sumber.buku || '', bab: String(sumber.bab || ''), data: bersih
    };
  }
  async function bacaPaketLink(s) {
    const b64 = s.replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b64 + '==='.slice((b64.length + 3) % 4));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const teks = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    return JSON.parse(teks);
  }
  window.addEventListener('hashchange', () => {
    const k = (location.hash.match(/^#paket=(.+)$/) || [])[1];
    if (!k || !S.pin) return;
    history.replaceState(null, '', location.pathname + location.search);
    bukaPaketDariLink(k);
  });
  async function bukaPaketDariLink(s) {
    try { bukaEdit(null, normalPaket(await bacaPaketLink(s))); LP.toast('Paket dari Studio Claude terbuka. Periksa lalu simpan.'); }
    catch (e) { LP.dialog({ judul: 'Paket tidak terbaca', isi: '<p>' + LP.esc(e.message) + '</p><p>Coba tombol Salin paket di Studio, lalu pakai menu Impor paket di sini.</p>' }); }
  }
  el('impor').onclick = () => {
    LP.dialog({
      judul: 'Impor paket materi',
      isi: '<p class="catatan">Tempel paket dari Studio Claude (tombol "Salin paket"), atau pilih berkas .json.</p><textarea class="isi" id="impor-teks" style="min-height:160px" placeholder="Tempel di sini"></textarea><label class="isian" style="margin-top:12px">atau berkas .json<input class="isi" type="file" id="impor-berkas" accept=".json,application/json,text/plain"></label><p class="galat tersembunyi" id="impor-galat" style="margin-top:12px"></p>',
      tombol: [{ teks: 'Batal', nilai: null }, { teks: 'Buka di editor', nilai: 'buka', kelas: 'utama' }],
      siap: (d, tutup) => {
        const t = d.querySelector('#impor-teks');
        d.querySelector('#impor-berkas').onchange = async (e) => { if (e.target.files[0]) t.value = await e.target.files[0].text(); };
        const tombol = d.querySelector('.aksi .utama');
        tombol.onclick = async () => {
          try {
            let isi = t.value.trim();
            if (!isi) throw new Error('Paket masih kosong.');
            const mLink = isi.match(/#paket=([A-Za-z0-9_-]+)/);
            const p = mLink ? await bacaPaketLink(mLink[1]) : JSON.parse(isi.replace(/^```(json)?|```$/g, ''));
            const m = normalPaket(p);
            tutup(null); bukaEdit(null, m);
          } catch (e) { const ga = d.querySelector('#impor-galat'); ga.textContent = 'Paket tidak terbaca: ' + e.message; ga.classList.remove('tersembunyi'); }
        };
      }
    });
  };
  el('tulis-manual').onclick = () => bukaEdit(null, {
    judul: '', jenjang: el('f-jenjang').value, kelas: el('f-kelas').value, mapel: el('f-mapel').value, buku: '', bab: '',
    data: { meta: { durasi: '' }, pengantar: '', tujuan: [''], bagian: [{ judul: '', isi: '', dalil: [] }], kataKunci: [], rangkuman: [], refleksi: [], game: {}, latihan: { pilihanGanda: [], uraian: [] } }
  });

  /* ---------- editor ---------- */
  const T = (l, extra) => Object.assign({ l: l, t: 'teks' }, extra || {});
  const A = (l, extra) => Object.assign({ l: l, t: 'area' }, extra || {});
  const SKEMA = {
    pengantar: A('Pengantar / apersepsi'),
    tujuan: { l: 'Tujuan pembelajaran', t: 'daftar', item: { t: 'teks' }, tambah: 'Tambah tujuan' },
    bagian: { l: 'Bagian materi', t: 'daftar', tambah: 'Tambah bagian', judulItem: (x) => x.judul, item: { t: 'obj', f: {
      judul: T('Judul bagian'),
      isi: A('Isi. Pisahkan paragraf dengan baris kosong, awali baris dengan "- " untuk daftar, **teks** untuk tebal.', { tinggi: 200 }),
      poin: { l: 'Poin penting', t: 'daftar', item: { t: 'teks' }, tambah: 'Tambah poin' },
      dalil: { l: 'Dalil', t: 'daftar', tambah: 'Tambah dalil', judulItem: (x) => x.sumber, item: { t: 'obj', f: { arab: A('Teks Arab berharakat', { ar: true }), latin: T('Latin (boleh kosong)'), arti: A('Terjemah'), sumber: T('Sumber, misal QS. Al-Ma\'idah: 6 atau HR. Muslim') } } },
      kotak: { l: 'Kotak catatan (boleh kosong)', t: 'obj', f: { jenis: { l: 'Jenis', t: 'pilih', opsi: [['info', 'Info'], ['ingat', 'Ingat'], ['kisah', 'Kisah']] }, judul: T('Judul kotak'), isi: A('Isi kotak') } }
    } } },
    kataKunci: { l: 'Istilah penting', t: 'daftar', tambah: 'Tambah istilah', judulItem: (x) => x.istilah, item: { t: 'obj', baris: true, f: { istilah: T('Istilah'), arti: T('Arti') } } },
    rangkuman: { l: 'Rangkuman', t: 'daftar', item: { t: 'teks' }, tambah: 'Tambah poin' },
    refleksi: { l: 'Pertanyaan refleksi', t: 'daftar', item: { t: 'teks' }, tambah: 'Tambah pertanyaan' },
    game: { l: 'Game', t: 'obj', f: {
      pasangkan: { l: 'Pasangkan', t: 'obj', f: { judul: T('Judul game'), pasangan: { l: 'Pasangan (2 sampai 8)', t: 'daftar', tambah: 'Tambah pasangan', item: { t: 'obj', baris: true, f: { kiri: T('Kiri'), kanan: T('Kanan') } } } } },
      benarSalah: { l: 'Benar atau salah', t: 'obj', f: { judul: T('Judul game'), pernyataan: { l: 'Pernyataan', t: 'daftar', tambah: 'Tambah pernyataan', judulItem: (x) => x.teks, item: { t: 'obj', f: { teks: A('Pernyataan'), benar: { l: 'Pernyataan ini benar', t: 'cek' }, alasan: T('Penjelasan singkat') } } } } },
      urutkan: { l: 'Urutkan', t: 'obj', f: { judul: T('Judul game'), petunjuk: T('Petunjuk'), langkah: { l: 'Langkah, tulis sesuai urutan yang benar (game akan mengacaknya)', t: 'daftar', item: { t: 'teks' }, tambah: 'Tambah langkah' } } },
      susunKata: { l: 'Susun kata', t: 'obj', f: { judul: T('Judul game'), kata: { l: 'Kata', t: 'daftar', tambah: 'Tambah kata', judulItem: (x) => x.jawab, item: { t: 'obj', baris: true, f: { jawab: T('Jawaban (huruf latin)'), petunjuk: T('Petunjuk') } } } } }
    } },
    latihan: { l: 'Latihan soal', t: 'obj', f: {
      pilihanGanda: { l: 'Pilihan ganda', t: 'daftar', tambah: 'Tambah soal', judulItem: (x) => x.soal, item: { t: 'obj', f: {
        soal: A('Soal'), arab: A('Teks Arab pada soal (boleh kosong)', { ar: true }),
        opsi: { l: 'Pilihan jawaban (urut A, B, C, D)', t: 'daftar', item: { t: 'teks' }, tambah: 'Tambah pilihan' },
        kunci: { l: 'Kunci jawaban', t: 'kunci' }, pembahasan: A('Pembahasan'), level: T('Level kognitif (misal C4)')
      } } },
      uraian: { l: 'Uraian', t: 'daftar', tambah: 'Tambah soal uraian', judulItem: (x) => x.soal, item: { t: 'obj', f: { soal: A('Soal'), kunciJawaban: A('Rambu jawaban untuk guru') } } }
    } }
  };
  const kunciAtas = ['pengantar', 'tujuan', 'bagian', 'kataKunci', 'rangkuman', 'refleksi', 'game', 'latihan'];

  function ubah() {
    S.kotor = true;
    clearTimeout(ubah._t);
    ubah._t = setTimeout(pratinjau, 350);
  }
  function bidang(sk, wadah, k, dalam) {
    const t = sk.t;
    if (t === 'teks' || t === 'area') {
      const lab = document.createElement('label'); lab.className = 'isian';
      if (sk.l) lab.append(sk.l);
      const inp = document.createElement(t === 'area' ? 'textarea' : 'input'); inp.className = 'isi';
      if (sk.ar) { inp.dir = 'rtl'; inp.lang = 'ar'; }
      if (sk.tinggi) inp.style.minHeight = sk.tinggi + 'px';
      inp.value = wadah[k] === undefined || wadah[k] === null ? '' : wadah[k];
      inp.oninput = () => { wadah[k] = inp.value; ubah(); };
      lab.appendChild(inp);
      return lab;
    }
    if (t === 'pilih') {
      const lab = document.createElement('label'); lab.className = 'isian'; lab.append(sk.l);
      const s = document.createElement('select'); s.className = 'isi';
      s.innerHTML = sk.opsi.map((o) => '<option value="' + o[0] + '">' + o[1] + '</option>').join('');
      s.value = wadah[k] || sk.opsi[0][0]; wadah[k] = s.value;
      s.onchange = () => { wadah[k] = s.value; ubah(); };
      lab.appendChild(s); return lab;
    }
    if (t === 'kunci') {
      const lab = document.createElement('label'); lab.className = 'isian'; lab.append(sk.l);
      const s = document.createElement('select'); s.className = 'isi';
      s.innerHTML = [0, 1, 2, 3, 4].map((i) => '<option value="' + i + '">' + LP.huruf(i) + '</option>').join('');
      s.value = String(Number(wadah[k]) || 0); wadah[k] = Number(s.value);
      s.onchange = () => { wadah[k] = Number(s.value); ubah(); };
      lab.appendChild(s); return lab;
    }
    if (t === 'cek') {
      const lab = document.createElement('label'); lab.className = 'ed-cek';
      const c = document.createElement('input'); c.type = 'checkbox'; c.checked = !!wadah[k];
      c.onchange = () => { wadah[k] = c.checked; ubah(); };
      lab.append(c, sk.l); return lab;
    }
    let isi;
    if (t === 'obj') {
      if (!wadah[k] || typeof wadah[k] !== 'object' || Array.isArray(wadah[k])) wadah[k] = {};
      const v = wadah[k];
      isi = document.createElement('div'); isi.className = sk.baris ? 'ed-baris' : 'ed-obj';
      Object.keys(sk.f).forEach((f) => isi.appendChild(bidang(sk.f[f], v, f, dalam + 1)));
    } else {
      if (!Array.isArray(wadah[k])) wadah[k] = [];
      const arr = wadah[k];
      isi = document.createElement('div'); isi.className = 'ed-daftar';
      const sederhana = sk.item.t === 'teks' || sk.item.t === 'area';
      const gambar = (fokus) => {
        isi.innerHTML = '';
        arr.forEach((x, i) => {
          const tombol = document.createElement('span'); tombol.className = 'ed-tombol';
          tombol.innerHTML = '<button type="button" class="btn" title="Naikkan"' + (i === 0 ? ' disabled' : '') + '>↑</button><button type="button" class="btn" title="Turunkan"' + (i === arr.length - 1 ? ' disabled' : '') + '>↓</button><button type="button" class="btn bahaya" title="Hapus">✕</button>';
          const [naik, turun, buang] = tombol.querySelectorAll('button');
          naik.onclick = () => { [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; gambar(); ubah(); };
          turun.onclick = () => { [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; gambar(); ubah(); };
          buang.onclick = () => { arr.splice(i, 1); gambar(); ubah(); };
          if (sederhana) {
            const row = document.createElement('div'); row.className = 'ed-sederhana';
            row.append(bidang({ t: sk.item.t }, arr, i, dalam + 1), tombol);
            isi.appendChild(row);
          } else {
            const it = document.createElement('div'); it.className = 'ed-item';
            const kep = document.createElement('div'); kep.className = 'ed-item-kepala';
            const ringkas = sk.judulItem ? sk.judulItem(x || {}) : '';
            kep.innerHTML = '<b>' + (i + 1) + '</b><span class="j">' + LP.esc(String(ringkas || '').slice(0, 80)) + '</span>';
            kep.appendChild(tombol);
            it.append(kep, bidang(sk.item, arr, i, dalam + 1));
            isi.appendChild(it);
          }
        });
        const tambah = document.createElement('button'); tambah.type = 'button'; tambah.className = 'btn kecil'; tambah.textContent = '+ ' + (sk.tambah || 'Tambah');
        tambah.onclick = () => { arr.push(sederhana ? '' : {}); gambar(true); ubah(); };
        isi.appendChild(tambah);
        if (fokus) { const it = isi.querySelectorAll(sederhana ? '.ed-sederhana' : '.ed-item'); const t = it.length && it[it.length - 1].querySelector('.isi'); if (t) t.focus(); }
      };
      gambar();
    }
    if (dalam === 0) {
      const d = document.createElement('details'); d.className = 'ed-bagian';
      if (['bagian', 'tujuan'].includes(k)) d.open = true;
      const s = document.createElement('summary'); s.textContent = sk.l; d.appendChild(s);
      const dl = document.createElement('div'); dl.className = 'ed-dalam'; dl.appendChild(isi); d.appendChild(dl);
      return d;
    }
    if (sk.l) { const f = document.createElement('fieldset'); f.className = 'ed-set'; const lg = document.createElement('legend'); lg.textContent = sk.l; f.append(lg, isi); return f; }
    return isi;
  }

  function bukaEdit(m, baru) {
    const src = baru || m;
    if (m && !baru) {
      // ambil data lengkap dulu
      el('ed-form').innerHTML = '<div class="muat">Memuat materi...</div>';
      el('editor').classList.remove('tersembunyi');
      document.body.style.overflow = 'hidden';
      g('ambilMateri', { id: m.id }).then((r) => isiEditor(r.materi)).catch((e) => { LP.toast(e.message); tutupEdit(true); });
      return;
    }
    el('editor').classList.remove('tersembunyi');
    document.body.style.overflow = 'hidden';
    isiEditor(JSON.parse(JSON.stringify(src)));
  }
  function isiEditor(m) {
    m.data = m.data || {};
    m.data.meta = m.data.meta || {};
    S.edit = m; S.kotor = !m.id;
    el('ed-judul').textContent = m.id ? 'Edit materi' : 'Materi baru';
    const f = el('ed-form');
    f.innerHTML = '<div class="kartu panel-kartu"><div class="form-grid">' +
      '<label class="isian" style="grid-column:1/-1">Judul materi<input class="isi" id="e-judul" maxlength="200"></label>' +
      '<label class="isian">Jenjang<select class="isi" id="e-jenjang"></select></label><label class="isian">Kelas<select class="isi" id="e-kelas"></select></label>' +
      '<label class="isian">Mapel<select class="isi" id="e-mapel"></select></label><label class="isian">Bab ke-<input class="isi" id="e-bab" maxlength="30" placeholder="1"></label>' +
      '<label class="isian">Buku sumber<input class="isi" id="e-buku" maxlength="200"></label><label class="isian">Alokasi waktu<input class="isi" id="e-durasi" maxlength="40" placeholder="2 x 40 menit"></label></div></div><div id="e-isi"></div>' +
      '<details class="ed-bagian"><summary>Edit sebagai JSON (lanjutan)</summary><div class="ed-dalam"><textarea class="isi" id="e-json" style="min-height:280px;font-family:monospace;font-size:13px"></textarea><button type="button" class="btn kecil" id="e-terap">Terapkan JSON</button></div></details>';
    const pj = el('e-jenjang');
    isiPilihan(pj, [['', 'Pilih jenjang']].concat(S.peng.jenjang.map((j) => [j.id, j.nama])), m.jenjang);
    const isiK = () => isiPilihan(el('e-kelas'), [['', 'Pilih kelas']].concat(LP.cariJenjang(S.peng, pj.value).kelas.map((k) => [k, 'Kelas ' + k])), m.kelas);
    isiK();
    isiPilihan(el('e-mapel'), [['', 'Pilih mapel']].concat(S.peng.mapel.map((x) => [x.id, x.nama])), m.mapel);
    el('e-judul').value = m.judul || ''; el('e-bab').value = m.bab || ''; el('e-buku').value = m.buku || ''; el('e-durasi').value = m.data.meta.durasi || '';
    const ikat = (id, fn) => { el(id).addEventListener('input', () => { fn(el(id).value); ubah(); }); el(id).addEventListener('change', () => { fn(el(id).value); ubah(); }); };
    ikat('e-judul', (v) => { m.judul = v; }); ikat('e-bab', (v) => { m.bab = v; }); ikat('e-buku', (v) => { m.buku = v; });
    ikat('e-durasi', (v) => { m.data.meta.durasi = v; });
    ikat('e-jenjang', (v) => { m.jenjang = v; isiK(); m.kelas = el('e-kelas').value; });
    ikat('e-kelas', (v) => { m.kelas = v; }); ikat('e-mapel', (v) => { m.mapel = v; });
    const isi = el('e-isi');
    kunciAtas.forEach((k) => isi.appendChild(bidang(SKEMA[k], m.data, k, 0)));
    const dj = f.querySelector('details:last-child');
    dj.addEventListener('toggle', () => { if (dj.open) el('e-json').value = JSON.stringify(m.data, null, 2); });
    el('e-terap').onclick = () => {
      try { m.data = JSON.parse(el('e-json').value); m.data.meta = m.data.meta || {}; isiEditor(m); S.kotor = true; LP.toast('JSON diterapkan.'); }
      catch (e) { LP.toast('JSON tidak valid: ' + e.message); }
    };
    pratinjau();
    f.scrollTop = 0;
  }
  function pratinjau() {
    const m = S.edit; if (!m) return;
    const M = LP.cariMapel(S.peng, m.mapel);
    const p = el('ed-pratinjau');
    LP.pakaiWarna(M.warna, p);
    const lat = m.data.latihan || {};
    p.innerHTML = '<p class="lencana">' + LP.esc(M.nama || 'Mapel belum dipilih') + (m.bab ? ' · Bab ' + LP.esc(m.bab) : '') + '</p><h1 style="margin-top:10px">' + LP.baris(m.judul || 'Judul materi') + '</h1>' + LP.renderMateri(m.data) +
      '<div class="kotak"><h4>Isi tambahan</h4><p style="margin:0">' + LP.daftarGame(m.data.game).length + ' game · ' + (lat.pilihanGanda || []).length + ' soal pilihan ganda · ' + (lat.uraian || []).length + ' soal uraian. Coba game dan latihan lewat tombol Lihat setelah disimpan.</p></div>';
  }
  async function simpan(status) {
    const m = S.edit;
    const kurang = [];
    if (!String(m.judul || '').trim()) kurang.push('judul');
    if (!m.jenjang) kurang.push('jenjang');
    if (!m.kelas) kurang.push('kelas');
    if (!m.mapel) kurang.push('mapel');
    if (kurang.length) { LP.toast('Lengkapi dulu: ' + kurang.join(', ') + '.'); el('ed-form').scrollTop = 0; return; }
    const tombol = [el('ed-draf'), el('ed-terbit')];
    tombol.forEach((b) => { b.disabled = true; });
    try {
      const r = await g('simpanMateri', { materi: { id: m.id, jenjang: m.jenjang, kelas: m.kelas, mapel: m.mapel, buku: m.buku, bab: m.bab, judul: m.judul, status: status, data: bersihkan(m.data), urutan: m.id ? m.urutan : 0 } });
      m.id = r.id; S.kotor = false;
      LP.toast(status === 'terbit' ? 'Tersimpan dan terbit.' : 'Tersimpan sebagai draf.');
      tutupEdit(true);
      await muatMateri();
    } catch (e) { LP.toast(e.message); }
    finally { tombol.forEach((b) => { b.disabled = false; }); }
  }
  // Buang baris kosong agar materi rapi.
  function bersihkan(d) {
    const x = JSON.parse(JSON.stringify(d));
    const kosong = (v) => v === '' || v === null || v === undefined || (typeof v === 'object' && !Array.isArray(v) && Object.values(v).every((y) => kosong(y) || y === false || y === 0 || y === 'info')) || (Array.isArray(v) && !v.length);
    const jalan = (v) => {
      if (Array.isArray(v)) return v.map(jalan).filter((y) => !kosong(y));
      if (v && typeof v === 'object') { Object.keys(v).forEach((k) => { v[k] = jalan(v[k]); if (kosong(v[k]) && typeof v[k] === 'object') delete v[k]; }); return v; }
      return v;
    };
    return jalan(x);
  }
  async function tutupEdit(paksa) {
    if (!paksa && S.kotor) {
      const ya = await LP.dialog({ judul: 'Tutup tanpa menyimpan?', isi: '<p>Perubahan yang belum disimpan akan hilang.</p>', tombol: [{ teks: 'Kembali', nilai: false }, { teks: 'Tutup', nilai: true, kelas: 'utama' }] });
      if (!ya) return;
    }
    el('editor').classList.add('tersembunyi');
    el('editor').classList.remove('lihat');
    document.body.style.overflow = '';
    S.edit = null; S.kotor = false;
  }
  el('ed-tutup').onclick = () => tutupEdit(false);
  el('ed-draf').onclick = () => simpan('draf');
  el('ed-terbit').onclick = () => simpan('terbit');
  el('ed-lihat').onclick = () => { const e = el('editor'); e.classList.toggle('lihat'); el('ed-lihat').textContent = e.classList.contains('lihat') ? 'Kembali mengedit' : 'Pratinjau'; };
  window.addEventListener('beforeunload', (e) => { if (S.edit && S.kotor) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------- pustaka sumber ---------- */
  const JENIS = { ebook: 'Ebook / buku', atp: 'ATP / silabus', modul: 'Modul ajar', lain: 'Lainnya' };
  async function muatSumber() {
    try { S.sumber = (await g('daftarSumber')).sumber; gambarSumber(); }
    catch (e) { el('daftar-sumber').innerHTML = '<div class="galat">' + LP.esc(e.message) + '</div>'; }
  }
  const ukuran = (b) => { b = Number(b) || 0; return b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; };
  const tanggal = (s) => { const d = new Date(s); return isNaN(d) ? '' : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }); };
  function gambarSumber() {
    if (!S.sumber.length) { el('daftar-sumber').innerHTML = '<div class="kosong-besar"><p>Belum ada berkas. Unggah ebook, ATP, atau modul ajar lewat formulir di atas.</p></div>'; return; }
    const urut = S.sumber.slice().sort((a, b) => String(b.diunggah).localeCompare(String(a.diunggah)));
    el('daftar-sumber').innerHTML = '<table class="tabel"><thead><tr><th>Jenis</th><th>Judul</th><th>Jenjang / kelas</th><th>Mapel</th><th>Diunggah</th><th></th></tr></thead><tbody>' +
      urut.map((s) => '<tr data-id="' + LP.esc(s.id) + '"><td>' + LP.esc(JENIS[s.jenis] || s.jenis) + '</td><td><b>' + LP.esc(s.judul) + '</b><br><small class="redup">' + LP.esc(s.namaFile) + ' · ' + ukuran(s.ukuran) + '</small></td><td>' +
        LP.esc(LP.cariJenjang(S.peng, s.jenjang).nama) + (s.kelas && s.kelas !== 'semua' ? ' kelas ' + LP.esc(s.kelas) : '') + '</td><td>' + LP.esc(s.mapel === 'umum' ? 'Umum' : LP.cariMapel(S.peng, s.mapel).nama) + '</td><td>' + tanggal(s.diunggah) + '</td>' +
        '<td style="white-space:nowrap">' + (/^https:\/\//.test(s.url) ? '<a class="btn kecil" href="' + LP.esc(s.url) + '" target="_blank" rel="noopener">Buka</a> ' : '') + '<button class="btn kecil bahaya" data-hapus>Hapus</button></td></tr>').join('') + '</tbody></table>';
    el('daftar-sumber').querySelectorAll('[data-hapus]').forEach((b) => b.onclick = async () => {
      const s = S.sumber.find((x) => x.id === b.closest('tr').dataset.id);
      const ya = await LP.dialog({ judul: 'Hapus berkas?', isi: '<p><b>' + LP.esc(s.judul) + '</b> akan dipindah ke Sampah Google Drive (masih bisa dipulihkan dari Drive selama 30 hari).</p>', tombol: [{ teks: 'Batal', nilai: false }, { teks: 'Hapus', nilai: true, kelas: 'utama' }] });
      if (!ya) return;
      try { await g('hapusSumber', { id: s.id }); S.sumber = S.sumber.filter((x) => x.id !== s.id); gambarSumber(); LP.toast('Berkas dihapus.'); }
      catch (e) { LP.toast(e.message); }
    });
  }
  el('form-unggah').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = el('u-berkas').files[0];
    if (!f) return;
    if (f.size > 35 * 1048576) { LP.toast('Berkas lebih dari 35 MB. Perkecil dulu PDF-nya (misal dengan ilovepdf.com) atau unggah per bab.'); return; }
    const st = el('status-unggah'), tb = el('tombol-unggah');
    tb.disabled = true; st.textContent = 'Membaca berkas...';
    try {
      const b64 = await new Promise((ok, gagal) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => gagal(new Error('Berkas tidak terbaca.')); r.readAsDataURL(f); });
      st.textContent = 'Mengunggah ' + ukuran(f.size) + ' ke Google Drive. Untuk ebook besar bisa sampai 1 menit...';
      const r = await g('unggahSumber', { berkas: { nama: f.name, mime: f.type || 'application/octet-stream', base64: b64 }, meta: { jenis: el('u-jenis').value, jenjang: el('u-jenjang').value, kelas: el('u-kelas').value, mapel: el('u-mapel').value, judul: el('u-judul').value } });
      S.sumber.push(r.sumber); gambarSumber();
      el('u-berkas').value = ''; el('u-judul').value = '';
      st.textContent = 'Terunggah: ' + r.sumber.judul;
      LP.toast('Berkas tersimpan di Google Drive.');
    } catch (e2) { st.textContent = ''; LP.toast(e2.message); }
    finally { tb.disabled = false; }
  });

  /* ---------- nilai murid ---------- */
  function siapHasil() {
    const sel = el('h-materi'), lama = sel.value;
    const urut = S.materi.slice().sort((a, b) => (a.mapel + a.jenjang + a.kelas).localeCompare(b.mapel + b.jenjang + b.kelas) || a.urutan - b.urutan);
    sel.innerHTML = '<option value="">Pilih materi</option>' + urut.map((m) => '<option value="' + LP.esc(m.id) + '">' + LP.esc(LP.cariMapel(S.peng, m.mapel).nama + ' ' + m.kelas + ' · Bab ' + (m.bab || m.urutan) + ' · ' + m.judul) + '</option>').join('');
    if (lama) sel.value = lama;
    if (!sel.value) el('isi-hasil').innerHTML = '<div class="kartu kosong-besar" style="margin-top:16px"><p>Pilih materi untuk melihat nilai latihan murid.</p></div>';
  }
  el('h-materi').onchange = () => muatHasil();
  async function muatHasil() {
    const id = el('h-materi').value;
    if (!id) return siapHasil();
    el('isi-hasil').innerHTML = '<div class="muat">Memuat nilai...</div>';
    try {
      const [h, mt] = await Promise.all([g('hasil', { materiId: id }), g('ambilMateri', { id: id })]);
      gambarHasil(h.hasil, mt.materi);
    } catch (e) { el('isi-hasil').innerHTML = '<div class="galat">' + LP.esc(e.message) + '</div>'; }
  }
  function gambarHasil(rows, m) {
    rows.sort((a, b) => String(b.waktu).localeCompare(String(a.waktu)));
    if (!rows.length) { el('isi-hasil').innerHTML = '<div class="kartu kosong-besar" style="margin-top:16px"><p>Belum ada murid yang mengirim latihan untuk materi ini.</p></div>'; return; }
    const nilai = rows.map((r) => Number(r.skor) || 0);
    const rata = Math.round(nilai.reduce((a, b) => a + b, 0) / nilai.length);
    el('isi-hasil').innerHTML = '<div class="statistik"><div class="kartu"><b>' + rows.length + '</b><small>kiriman</small></div><div class="kartu"><b>' + rata + '</b><small>rata-rata</small></div><div class="kartu"><b>' + Math.max(...nilai) + '</b><small>tertinggi</small></div><div class="kartu"><b>' + Math.min(...nilai) + '</b><small>terendah</small></div></div>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px"><button class="btn kecil" id="unduh-csv">Unduh Excel (CSV)</button><button class="btn kecil bahaya" id="hapus-semua">Hapus semua nilai materi ini</button></div>' +
      '<div class="kartu" style="overflow:auto"><table class="tabel"><thead><tr><th>Waktu</th><th>Nama</th><th>Kelas</th><th>Absen</th><th>Nilai</th><th>Benar</th><th></th></tr></thead><tbody>' +
      rows.map((r) => '<tr data-id="' + LP.esc(r.id) + '"><td>' + LP.esc(new Date(r.waktu).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })) + '</td><td><b>' + LP.esc(r.nama) + '</b></td><td>' + LP.esc(r.kelas) + '</td><td>' + LP.esc(r.absen) + '</td><td class="angka"><b>' + LP.esc(r.skor) + '</b></td><td class="angka">' + LP.esc(r.benar + '/' + r.jumlah) + '</td>' +
        '<td style="white-space:nowrap"><button class="btn kecil" data-rinci>Rincian</button> <button class="btn kecil bahaya" data-hapus>Hapus</button></td></tr>').join('') + '</tbody></table></div>';
    const cari = (b) => rows.find((r) => r.id === b.closest('tr').dataset.id);
    el('isi-hasil').querySelectorAll('[data-rinci]').forEach((b) => b.onclick = () => rinci(cari(b), m));
    el('isi-hasil').querySelectorAll('[data-hapus]').forEach((b) => b.onclick = async () => {
      const r = cari(b);
      const ya = await LP.dialog({ judul: 'Hapus nilai?', isi: '<p>Nilai <b>' + LP.esc(r.nama) + '</b> (' + LP.esc(r.skor) + ') akan dihapus.</p>', tombol: [{ teks: 'Batal', nilai: false }, { teks: 'Hapus', nilai: true, kelas: 'utama' }] });
      if (!ya) return;
      try { await g('hapusHasil', { ids: [r.id] }); muatHasil(); } catch (e) { LP.toast(e.message); }
    });
    el('hapus-semua').onclick = async () => {
      const ya = await LP.dialog({ judul: 'Hapus semua nilai?', isi: '<p>' + rows.length + ' kiriman untuk materi <b>' + LP.esc(m.judul) + '</b> akan dihapus permanen.</p>', tombol: [{ teks: 'Batal', nilai: false }, { teks: 'Hapus semua', nilai: true, kelas: 'utama' }] });
      if (!ya) return;
      try { await g('hapusHasil', { semua: true, materiId: m.id }); muatHasil(); } catch (e) { LP.toast(e.message); }
    };
    el('unduh-csv').onclick = () => {
      const pg = ((m.data.latihan || {}).pilihanGanda || []), ur = ((m.data.latihan || {}).uraian || []);
      const kepala = ['Waktu', 'Nama', 'Kelas', 'Absen', 'Nilai', 'Benar', 'Jumlah soal'].concat(pg.map((_, i) => 'PG ' + (i + 1)), ur.map((_, i) => 'Uraian ' + (i + 1)));
      const sel = (v) => '"' + String(v === undefined || v === null ? '' : v).replace(/"/g, '""') + '"';
      const isi = rows.map((r) => [new Date(r.waktu).toLocaleString('id-ID'), r.nama, r.kelas, r.absen, r.skor, r.benar, r.jumlah].concat(pg.map((_, i) => (r.jawaban[i] === null || r.jawaban[i] === undefined ? '' : LP.huruf(r.jawaban[i]))), ur.map((_, i) => r.uraian[i] || '')).map(sel).join(';'));
      const blob = new Blob(['﻿' + [kepala.map(sel).join(';')].concat(isi).join('\r\n')], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'Nilai - ' + m.judul.replace(/[^\w\s-]/g, '').slice(0, 60) + '.csv'; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
  }
  function rinci(r, m) {
    const pg = (m.data.latihan || {}).pilihanGanda || [], ur = (m.data.latihan || {}).uraian || [];
    const isi = '<p class="catatan">' + LP.esc(r.kelas + ' · absen ' + r.absen + ' · nilai ' + r.skor) + '</p>' +
      (pg.length ? '<table class="tabel"><tr><th>No</th><th>Jawaban</th><th>Kunci</th></tr>' + pg.map((s, i) => { const j = r.jawaban[i]; const ok = j !== null && j !== undefined && Number(j) === Number(s.kunci); return '<tr><td>' + (i + 1) + '</td><td style="color:' + (ok ? 'var(--benar)' : 'var(--salah)') + ';font-weight:700">' + (j === null || j === undefined ? 'kosong' : LP.huruf(j)) + (ok ? ' ✓' : ' ✗') + '</td><td>' + LP.huruf(Number(s.kunci)) + '</td></tr>'; }).join('') + '</table>' : '') +
      ur.map((s, i) => '<h4 style="margin:16px 0 4px">Uraian ' + (i + 1) + '</h4><p class="catatan" style="margin:0 0 6px">' + LP.baris(s.soal) + '</p><div class="kotak" style="margin:0">' + LP.teks(r.uraian[i] || '(kosong)') + '</div>').join('');
    LP.dialog({ judul: r.nama, isi: isi });
  }

  /* ---------- pengaturan ---------- */
  function isiPengaturan() {
    const p = S.peng;
    el('a-nama').value = p.namaAplikasi || ''; el('a-sekolah').value = p.sekolah || ''; el('a-guru').value = p.guru || ''; el('a-studio').value = p.studioUrl || '';
    el('a-jenjang').innerHTML = ''; p.jenjang.forEach(tambahJenjang);
    el('a-mapel').innerHTML = ''; p.mapel.forEach(tambahMapel);
  }
  function tambahJenjang(j) {
    j = j || {};
    const d = document.createElement('div'); d.className = 'baris-atur'; d.dataset.id = j.id || '';
    d.innerHTML = '<input class="isi" placeholder="Nama jenjang, misal SMP / MTs" maxlength="40"><input class="isi" placeholder="Kelas, misal 7, 8, 9"><button type="button" class="btn ikon bahaya" aria-label="Hapus jenjang">✕</button>';
    const [n, k] = d.querySelectorAll('input'); n.value = j.nama || ''; k.value = (j.kelas || []).join(', ');
    d.querySelector('button').onclick = () => d.remove();
    el('a-jenjang').appendChild(d);
  }
  function tambahMapel(m) {
    m = m || {};
    const d = document.createElement('div'); d.className = 'baris-atur mapel'; d.dataset.id = m.id || '';
    d.innerHTML = '<input class="isi" placeholder="Nama mapel, misal Akhlak" maxlength="40"><input type="color" aria-label="Warna mapel"><button type="button" class="btn ikon bahaya" aria-label="Hapus mapel">✕</button>';
    d.querySelector('.isi').value = m.nama || ''; d.querySelector('[type=color]').value = m.warna || '#5b3f8c';
    d.querySelector('button').onclick = () => d.remove();
    el('a-mapel').appendChild(d);
  }
  el('tambah-jenjang').onclick = () => tambahJenjang();
  el('tambah-mapel').onclick = () => tambahMapel();
  el('form-atur').addEventListener('submit', async (e) => {
    e.preventDefault();
    const jenjang = [...el('a-jenjang').children].map((d) => { const [n, k] = d.querySelectorAll('input'); return { id: d.dataset.id || n.value, nama: n.value.trim(), kelas: k.value.split(',').map((x) => x.trim()).filter(Boolean) }; }).filter((j) => j.nama);
    const mapel = [...el('a-mapel').children].map((d) => ({ id: d.dataset.id || d.querySelector('.isi').value, nama: d.querySelector('.isi').value.trim(), warna: d.querySelector('[type=color]').value })).filter((m) => m.nama);
    if (!jenjang.length || !mapel.length) { LP.toast('Minimal satu jenjang dan satu mapel.'); return; }
    try {
      const r = await g('simpanPengaturan', { pengaturan: { namaAplikasi: el('a-nama').value, sekolah: el('a-sekolah').value, guru: el('a-guru').value, studioUrl: el('a-studio').value.trim(), jenjang: jenjang, mapel: mapel } });
      S.peng = r.pengaturan; siapkan(); isiPengaturan(); gambarMateri();
      LP.toast('Pengaturan tersimpan.');
    } catch (e2) { LP.toast(e2.message); }
  });
  el('form-pin').addEventListener('submit', async (e) => {
    e.preventDefault();
    const a = el('pin-baru').value.trim(), b = el('pin-ulang').value.trim();
    if (a !== b) { LP.toast('Kedua PIN tidak sama.'); return; }
    try {
      await g('gantiPin', { pinBaru: a });
      S.pin = a;
      try { if (localStorage.getItem('lentera_pin')) localStorage.setItem('lentera_pin', a); } catch (e2) { /* abaikan */ }
      el('form-pin').reset(); LP.toast('PIN guru sudah diganti.');
    } catch (e2) { LP.toast(e2.message); }
  });
  el('salin-murid').onclick = async () => LP.toast((await LP.salin(el('link-murid').value)) ? 'Link tersalin.' : 'Salin manual dari kotak.');
}
