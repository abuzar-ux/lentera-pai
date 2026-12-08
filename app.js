/* Lentera PAI: kode bersama untuk portal murid, halaman materi, dan portal guru. */
(function () {
  'use strict';
  const LP = (window.LP = {});
  const API = (window.LENTERA || {}).api || '';

  /* ---------- server ---------- */
  LP.panggil = async function (aksi, data, ambil) {
    if (!API) throw new Error('Alamat server belum diatur di config.js.');
    let res;
    try {
      if (ambil) {
        const q = new URLSearchParams(Object.assign({ aksi: aksi }, data || {}));
        res = await fetch(API + (API.includes('?') ? '&' : '?') + q.toString());
      } else {
        res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ aksi: aksi }, data || {})) });
      }
    } catch (e) {
      throw new Error('Tidak tersambung ke server. Periksa koneksi internet lalu coba lagi.');
    }
    let j;
    try { j = await res.json(); } catch (e) { throw new Error('Server sedang sibuk. Coba lagi sebentar.'); }
    if (!j.ok) { const err = new Error(j.pesan || 'Terjadi kesalahan.'); err.kode = j.kode; throw err; }
    return j;
  };

  /* ---------- teks ---------- */
  const AR = '\\u0600-\\u06FF\\u0750-\\u077F\\u08A0-\\u08FF\\uFB50-\\uFDFF\\uFE70-\\uFEFF';
  const reAr = new RegExp('[' + AR + ']+(?:[\\s\\u060C\\u061B\\u061F\\u06D4\\u06DD۝0-9٠-٩()]+[' + AR + ']+)*', 'g');
  LP.adaArab = (s) => new RegExp('[' + AR + ']').test(String(s || ''));
  LP.esc = function (s) {
    return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  };
  // Teks satu baris: escape, tebal **x**, miring _x_, dan bungkus tulisan Arab.
  LP.baris = function (s) {
    return LP.esc(s)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[\s(“"])_(.+?)_(?=[\s.,;:!?)”"]|$)/g, '$1<em>$2</em>')
      .replace(reAr, (m) => '<span class="ar-i" lang="ar" dir="rtl">' + m + '</span>');
  };
  // Teks panjang: paragraf dipisah baris kosong, baris berawalan "- " menjadi daftar.
  LP.teks = function (s) {
    const blok = String(s || '').replace(/\r/g, '').split(/\n\s*\n/);
    return blok.map((b) => {
      const baris = b.split('\n').filter((x) => x.trim());
      if (!baris.length) return '';
      if (baris.every((x) => /^\s*[-•]\s+/.test(x))) return '<ul>' + baris.map((x) => '<li>' + LP.baris(x.replace(/^\s*[-•]\s+/, '')) + '</li>').join('') + '</ul>';
      if (baris.every((x) => /^\s*\d+[.)]\s+/.test(x))) return '<ol>' + baris.map((x) => '<li>' + LP.baris(x.replace(/^\s*\d+[.)]\s+/, '')) + '</li>').join('') + '</ol>';
      return '<p>' + baris.map(LP.baris).join('<br>') + '</p>';
    }).join('');
  };

  /* ---------- warna & gambar ---------- */
  LP.cariMapel = (peng, id) => ((peng && peng.mapel) || []).find((m) => m.id === id) || { id: id, nama: id || 'PAI', warna: '#1d4f91' };
  LP.cariJenjang = (peng, id) => ((peng && peng.jenjang) || []).find((j) => j.id === id) || { id: id, nama: id || '', kelas: [] };
  LP.pakaiWarna = function (warna, el) {
    el = el || document.documentElement;
    el.style.setProperty('--mapel', warna);
    el.style.setProperty('--mapel-muda', LP.campur(warna, '#ffffff', 0.88));
  };
  LP.campur = function (a, b, t) {
    const h = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16));
    const A = h(a), B = h(b);
    return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
  };
  let nPola = 0;
  // Pola bintang delapan (rub el hizb) yang berulang, untuk pita kepala.
  LP.pola = function (warnaGaris, tebal) {
    const id = 'pola' + (++nPola);
    const g = warnaGaris || 'rgba(255,255,255,.16)';
    const w = tebal || 1.2;
    return '<svg class="pola" aria-hidden="true"><defs><pattern id="' + id + '" width="80" height="80" patternUnits="userSpaceOnUse">' +
      '<g fill="none" stroke="' + g + '" stroke-width="' + w + '">' +
      '<rect x="24" y="24" width="32" height="32"/><rect x="24" y="24" width="32" height="32" transform="rotate(45 40 40)"/>' +
      '<circle cx="40" cy="40" r="7"/><path d="M40 0v17.4M40 62.6V80M0 40h17.4M62.6 40H80M0 0l24 24M80 0L56 24M0 80l24-24M80 80L56 56"/>' +
      '</g></pattern></defs><rect width="100%" height="100%" fill="url(#' + id + ')"/></svg>';
  };
  LP.bintang8 = function (isi, garis) {
    return '<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="' + (isi || '#c99a2e') + '" stroke="' + (garis || '#8a6a12') + '" stroke-width="1.2" stroke-linejoin="round">' +
      '<rect x="9" y="9" width="22" height="22"/><rect x="9" y="9" width="22" height="22" transform="rotate(45 20 20)"/></g>' +
      '<circle cx="20" cy="20" r="5.2" fill="#fff"/></svg>';
  };
  LP.ikonMapel = function (id, warna) {
    const c = warna || 'currentColor';
    const s = '<svg viewBox="0 0 48 48" fill="none" stroke="' + c + '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
    if (/aqidah|akidah|tauhid/.test(id)) return s + '<rect x="13" y="13" width="22" height="22"/><rect x="13" y="13" width="22" height="22" transform="rotate(45 24 24)"/><circle cx="24" cy="24" r="4"/></svg>';
    if (/fiqih|fikih|fiqh/.test(id)) return s + '<path d="M24 6c7 10 12 16 12 23a12 12 0 0 1-24 0c0-7 5-13 12-23z"/><path d="M19 30a5 5 0 0 0 5 5"/></svg>';
    if (/siroh|sirah|tarikh|sejarah|ski/.test(id)) return s + '<circle cx="12" cy="36" r="4"/><circle cx="36" cy="12" r="4"/><path d="M15 33c6-6 0-12 8-14s9-2 10-4"/><path d="M30 34h8M34 30v8"/></svg>';
    if (/quran|hadits|hadis/.test(id)) return s + '<path d="M8 12c6-2 11-1 16 3 5-4 10-5 16-3v24c-6-2-11-1-16 3-5-4-10-5-16-3z"/><path d="M24 15v24"/></svg>';
    if (/akhlak/.test(id)) return s + '<path d="M24 40S8 30 8 19a8 8 0 0 1 16-3 8 8 0 0 1 16 3c0 11-16 21-16 21z"/></svg>';
    return s + '<path d="M10 8h22l6 6v26H10z"/><path d="M16 20h16M16 27h16M16 34h10"/></svg>';
  };
  LP.ikonBintang = (nyala) => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" fill="' + (nyala ? '#f2b705' : '#e3e0d8') + '" stroke="' + (nyala ? '#c48a00' : '#cfcac0') + '" stroke-width="1.2" stroke-linejoin="round"/></svg>';

  /* ---------- pesan & dialog ---------- */
  LP.toast = function (pesan) {
    let t = document.querySelector('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = pesan;
    t.classList.add('tampil');
    clearTimeout(t._w);
    t._w = setTimeout(() => t.classList.remove('tampil'), 2600);
  };
  // dialog({judul, isi (HTML), tombol:[{teks, nilai, kelas}]}) -> Promise nilai tombol (null bila ditutup)
  LP.dialog = function (o) {
    return new Promise((selesai) => {
      const l = document.createElement('div');
      l.className = 'layar-dialog';
      l.innerHTML = '<div class="dialog" role="dialog" aria-modal="true"><h3></h3><div class="isi-dialog"></div><div class="aksi"></div></div>';
      l.querySelector('h3').textContent = o.judul || '';
      l.querySelector('.isi-dialog').innerHTML = o.isi || '';
      const aksi = l.querySelector('.aksi');
      (o.tombol || [{ teks: 'Tutup', nilai: null }]).forEach((b) => {
        const t = document.createElement('button');
        t.className = 'btn ' + (b.kelas || '');
        t.textContent = b.teks;
        t.onclick = () => tutup(b.nilai === undefined ? b.teks : b.nilai);
        aksi.appendChild(t);
      });
      function tutup(v) { document.removeEventListener('keydown', esc); l.remove(); selesai(v); }
      function esc(e) { if (e.key === 'Escape') tutup(null); }
      l.addEventListener('click', (e) => { if (e.target === l) tutup(null); });
      document.addEventListener('keydown', esc);
      document.body.appendChild(l);
      if (o.siap) o.siap(l.querySelector('.dialog'), tutup);
      const f = l.querySelector('input, textarea, select') || aksi.lastChild;
      if (f) f.focus();
    });
  };
  LP.salin = async function (teks) {
    try { await navigator.clipboard.writeText(teks); return true; } catch (e) {
      const t = document.createElement('textarea');
      t.value = teks; document.body.appendChild(t); t.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
      t.remove();
      return ok;
    }
  };

  /* ---------- acak terkendali ---------- */
  LP.benih = function (s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  LP.acak = function (arr, benih) {
    const a = arr.slice();
    let s = benih === undefined ? Math.floor(Math.random() * 1e9) : benih;
    const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    if (a.length > 1 && a.every((x, i) => x === arr[i])) a.push(a.shift());
    return a;
  };
  const huruf = (i) => String.fromCharCode(65 + i);
  LP.huruf = huruf;

  /* ---------- isi materi ---------- */
  LP.renderMateri = function (d) {
    d = d || {};
    const bagian = d.bagian || [];
    let html = '<div class="tata"><article class="kolom-baca">';
    if (d.pengantar) html += '<div class="bagian" style="font-size:17.5px">' + LP.teks(d.pengantar) + '</div>';
    bagian.forEach((b, i) => {
      html += '<section class="bagian" id="bag-' + i + '"><h2><span class="no">' + (i + 1) + '</span><span>' + LP.baris(b.judul || 'Bagian ' + (i + 1)) + '</span></h2>';
      html += LP.teks(b.isi);
      if (b.poin && b.poin.length) html += '<ul class="poin">' + b.poin.map((p) => '<li>' + LP.baris(p) + '</li>').join('') + '</ul>';
      (b.dalil || []).forEach((x) => { html += LP.renderDalil(x); });
      if (b.kotak && (b.kotak.isi || b.kotak.judul)) {
        const j = ['info', 'ingat', 'kisah'].includes(b.kotak.jenis) ? b.kotak.jenis : 'info';
        html += '<div class="kotak ' + j + '"><h4>' + LP.baris(b.kotak.judul || { info: 'Info', ingat: 'Ingat', kisah: 'Kisah' }[j]) + '</h4>' + LP.teks(b.kotak.isi) + '</div>';
      }
      html += '</section>';
    });
    if ((d.kataKunci || []).length) {
      html += '<section class="bagian" id="bag-istilah"><h2>Istilah penting</h2><div class="glosarium">' +
        d.kataKunci.map((k) => '<div><b>' + LP.baris(k.istilah) + '</b>' + LP.baris(k.arti) + '</div>').join('') + '</div></section>';
    }
    if ((d.rangkuman || []).length) {
      html += '<section class="rangkuman bagian" id="bag-rangkuman"><h2>Rangkuman</h2><ul>' + d.rangkuman.map((r) => '<li>' + LP.baris(r) + '</li>').join('') + '</ul></section>';
    }
    if ((d.refleksi || []).length) {
      html += '<section class="bagian" id="bag-refleksi"><h2>Refleksi diri</h2><ol>' + d.refleksi.map((r) => '<li>' + LP.baris(r) + '</li>').join('') + '</ol></section>';
    }
    html += '</article><aside>';
    if ((d.tujuan || []).length) html += '<div class="kartu tujuan"><h3>Tujuan pembelajaran</h3><ol>' + d.tujuan.map((t) => '<li>' + LP.baris(t) + '</li>').join('') + '</ol></div>';
    if (bagian.length > 1) {
      html += '<nav class="kartu tujuan daftar-isi" aria-label="Daftar isi"><h3>Daftar isi</h3>' + bagian.map((b, i) => '<a href="#bag-' + i + '">' + (i + 1) + '. ' + LP.esc(b.judul || '') + '</a>').join('') +
        ((d.kataKunci || []).length ? '<a href="#bag-istilah">Istilah penting</a>' : '') + ((d.rangkuman || []).length ? '<a href="#bag-rangkuman">Rangkuman</a>' : '') + '</nav>';
    }
    html += '</aside></div>';
    return html;
  };
  LP.renderDalil = function (x) {
    if (!x || !(x.arab || x.arti)) return '';
    return '<figure class="dalil" style="margin-inline:0">' +
      (x.arab ? '<div class="ar" lang="ar" dir="rtl">' + LP.esc(x.arab) + '</div>' : '') +
      (x.latin ? '<div class="latin">' + LP.esc(x.latin) + '</div>' : '') +
      (x.arti ? '<div class="arti">“' + LP.baris(x.arti) + '”</div>' : '') +
      (x.sumber ? '<figcaption><span class="sumber">' + LP.esc(x.sumber) + '</span></figcaption>' : '') + '</figure>';
  };

  /* ---------- game ---------- */
  const IKON_GAME = {
    pasangkan: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><rect x="4" y="6" width="12" height="9" rx="2"/><rect x="24" y="25" width="12" height="9" rx="2"/><rect x="4" y="25" width="12" height="9" rx="2"/><rect x="24" y="6" width="12" height="9" rx="2"/><path d="M16 10.5l8 19M16 29.5l8-19"/></svg>',
    benarSalah: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="20" r="9"/><path d="M8 20l3 3 5-6"/><circle cx="29" cy="20" r="9"/><path d="M26 17l6 6M32 17l-6 6"/></svg>',
    urutkan: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><rect x="12" y="5" width="24" height="7" rx="2"/><rect x="12" y="16.5" width="24" height="7" rx="2"/><rect x="12" y="28" width="24" height="7" rx="2"/><path d="M5 8v24M2 29l3 3 3-3"/></svg>',
    susunKata: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><rect x="3" y="13" width="10" height="12" rx="2"/><rect x="15" y="13" width="10" height="12" rx="2"/><rect x="27" y="13" width="10" height="12" rx="2"/><path d="M6 21l2-5 2 5M7 19.5h2M18 16h2.5a1.7 1.7 0 0 1 0 3.4H18zM18 19.4h3a1.8 1.8 0 0 1 0 3.6h-3zM33.5 17a3 3 0 1 0 0 4.6"/></svg>'
  };
  LP.daftarGame = function (g) {
    g = g || {};
    const out = [];
    if (g.pasangkan && (g.pasangkan.pasangan || []).length >= 2) out.push({ k: 'pasangkan', nama: g.pasangkan.judul || 'Pasangkan', ket: 'Hubungkan istilah dengan artinya.' });
    if (g.benarSalah && (g.benarSalah.pernyataan || []).length) out.push({ k: 'benarSalah', nama: g.benarSalah.judul || 'Benar atau Salah', ket: 'Tebak cepat: pernyataan ini benar atau salah?' });
    if (g.urutkan && (g.urutkan.langkah || []).length >= 3) out.push({ k: 'urutkan', nama: g.urutkan.judul || 'Urutkan', ket: g.urutkan.petunjuk || 'Susun langkah-langkah sesuai urutan yang benar.' });
    if (g.susunKata && (g.susunKata.kata || []).length) out.push({ k: 'susunKata', nama: g.susunKata.judul || 'Susun Kata', ket: 'Susun huruf acak menjadi istilah yang tepat.' });
    return out;
  };
  LP.renderGame = function (wadah, g) {
    const daftar = LP.daftarGame(g);
    if (!daftar.length) { wadah.innerHTML = '<p class="redup">Materi ini belum memiliki game.</p>'; return; }
    wadah.innerHTML = '<div class="pilih-game">' + daftar.map((x) => '<button class="kartu-game" data-game="' + x.k + '" aria-pressed="false" style="color:var(--mapel)">' + IKON_GAME[x.k] + '<b style="color:var(--tinta)">' + LP.esc(x.nama) + '</b><span>' + LP.esc(x.ket) + '</span></button>').join('') + '</div><div class="kartu arena" aria-live="polite"></div>';
    const arena = wadah.querySelector('.arena');
    const mulai = (k) => {
      wadah.querySelectorAll('.kartu-game').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.game === k)));
      const info = daftar.find((x) => x.k === k);
      GAME[k](arena, g[k], info.nama, () => mulai(k));
    };
    wadah.querySelectorAll('.kartu-game').forEach((b) => b.addEventListener('click', () => { mulai(b.dataset.game); arena.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }));
    mulai(daftar[0].k);
  };
  function layarSelesai(el, nama, bintang, ket, ulang) {
    el.innerHTML = '<div class="selesai"><h2>Selesai, hebat!</h2><div class="bintang">' + [1, 2, 3].map((i) => LP.ikonBintang(i <= bintang)).join('') + '</div><p class="redup">' + LP.esc(ket) + '</p><button class="btn utama">Main lagi</button></div>';
    el.querySelector('button').onclick = ulang;
  }
  function kepalaArena(nama, kanan) { return '<div class="arena-kepala"><h3 style="margin:0">' + LP.esc(nama) + '</h3><span class="skor-mini">' + kanan + '</span></div>'; }

  const GAME = {
    pasangkan(el, g, nama, ulang) {
      const pas = LP.acak(g.pasangan).slice(0, 8);
      const kiri = LP.acak(pas.map((p, i) => ({ i, t: p.kiri })));
      const kanan = LP.acak(pas.map((p, i) => ({ i, t: p.kanan })));
      let pilih = null, cocok = 0, salah = 0;
      el.innerHTML = kepalaArena(nama, '<span class="cocok">0</span> / ' + pas.length + ' cocok') +
        '<p class="redup kecil">' + LP.esc(g.petunjuk || 'Klik satu kotak di kiri, lalu pasangannya di kanan.') + '</p>' +
        '<div class="pasang"><div class="kol">' + kiri.map((x) => '<button class="ubin" data-s="k" data-i="' + x.i + '">' + LP.baris(x.t) + '</button>').join('') + '</div>' +
        '<div class="kol">' + kanan.map((x) => '<button class="ubin" data-s="n" data-i="' + x.i + '">' + LP.baris(x.t) + '</button>').join('') + '</div></div>';
      el.querySelectorAll('.ubin').forEach((b) => b.addEventListener('click', () => {
        if (b.classList.contains('cocok')) return;
        if (!pilih || pilih.dataset.s === b.dataset.s) {
          if (pilih) pilih.classList.remove('dipilih');
          pilih = b; b.classList.add('dipilih'); return;
        }
        const a = pilih; pilih = null; a.classList.remove('dipilih');
        if (a.dataset.i === b.dataset.i) {
          a.classList.add('cocok'); b.classList.add('cocok'); a.disabled = b.disabled = true;
          cocok++; el.querySelector('.cocok').textContent = cocok;
          if (cocok === pas.length) setTimeout(() => layarSelesai(el, nama, salah === 0 ? 3 : salah <= 2 ? 2 : 1, 'Semua pasangan cocok dengan ' + salah + ' kali keliru.', ulang), 500);
        } else {
          salah++;
          [a, b].forEach((x) => { x.classList.remove('keliru'); void x.offsetWidth; x.classList.add('keliru'); });
        }
      }));
    },
    benarSalah(el, g, nama, ulang) {
      const soal = LP.acak(g.pernyataan).slice(0, 12);
      let i = 0, skor = 0;
      const tampil = () => {
        const s = soal[i];
        el.innerHTML = kepalaArena(nama, 'Soal ' + (i + 1) + ' / ' + soal.length + ' · Skor ' + skor) +
          '<div class="bs-kartu"><div class="bs-pernyataan">' + LP.baris(s.teks) + '</div><div class="bs-tombol"><button class="btn" data-j="1">Benar</button><button class="btn" data-j="0">Salah</button></div><div class="umpan-wadah"></div></div>';
        el.querySelectorAll('.bs-tombol .btn').forEach((b) => b.addEventListener('click', () => {
          const jawab = b.dataset.j === '1';
          const tepat = jawab === !!s.benar;
          if (tepat) skor++;
          el.querySelectorAll('.bs-tombol .btn').forEach((x) => { x.disabled = true; });
          b.classList.add('utama');
          const u = el.querySelector('.umpan-wadah');
          u.innerHTML = '<div class="umpan ' + (tepat ? 'ya' : 'tidak') + '"><b>' + (tepat ? 'Tepat!' : 'Kurang tepat.') + '</b> Pernyataan ini <b>' + (s.benar ? 'benar' : 'salah') + '</b>. ' + LP.baris(s.alasan || '') + '</div><p style="margin-top:14px"><button class="btn utama lanjut">' + (i + 1 < soal.length ? 'Lanjut' : 'Lihat hasil') + '</button></p>';
          u.querySelector('.lanjut').onclick = () => { i++; if (i < soal.length) tampil(); else layarSelesai(el, nama, skor / soal.length >= 0.9 ? 3 : skor / soal.length >= 0.6 ? 2 : 1, 'Kamu menjawab tepat ' + skor + ' dari ' + soal.length + ' pernyataan.', ulang); };
          u.querySelector('.lanjut').focus();
        }));
      };
      tampil();
    },
    urutkan(el, g, nama, ulang) {
      const benar = g.langkah.slice(0, 10);
      let susun = LP.acak(benar.map((t, i) => ({ t, i })));
      let coba = 0;
      el.innerHTML = kepalaArena(nama, 'Percobaan <span class="coba">0</span>') +
        '<p class="redup kecil">' + LP.esc(g.petunjuk || 'Geser kotak, atau pakai tombol panah, sampai urutannya benar. Lalu klik Periksa.') + '</p><ol class="urut-daftar"></ol><div class="umpan-wadah"></div><p style="margin-top:16px"><button class="btn utama periksa">Periksa urutan</button></p>';
      const ol = el.querySelector('ol');
      let seret = null;
      const gambar = (tanda) => {
        ol.innerHTML = susun.map((x, k) => '<li draggable="true" data-k="' + k + '" class="' + (tanda ? (x.i === k ? 'benar' : 'salah') : '') + '"><span class="nomor">' + (k + 1) + '</span><span class="teks">' + LP.baris(x.t) + '</span>' +
          '<button class="btn ikon" data-gerak="-1" aria-label="Naikkan"' + (k === 0 ? ' disabled' : '') + '>↑</button><button class="btn ikon" data-gerak="1" aria-label="Turunkan"' + (k === susun.length - 1 ? ' disabled' : '') + '>↓</button></li>').join('');
        ol.querySelectorAll('li').forEach((li) => {
          li.addEventListener('dragstart', () => { seret = +li.dataset.k; li.classList.add('seret'); });
          li.addEventListener('dragend', () => li.classList.remove('seret'));
          li.addEventListener('dragover', (e) => e.preventDefault());
          li.addEventListener('drop', (e) => { e.preventDefault(); const ke = +li.dataset.k; if (seret === null || seret === ke) return; const [x] = susun.splice(seret, 1); susun.splice(ke, 0, x); seret = null; gambar(); });
        });
        ol.querySelectorAll('[data-gerak]').forEach((b) => b.addEventListener('click', () => {
          const k = +b.closest('li').dataset.k, ke = k + +b.dataset.gerak;
          [susun[k], susun[ke]] = [susun[ke], susun[k]];
          gambar();
          const t = ol.querySelector('li[data-k="' + ke + '"] [data-gerak="' + b.dataset.gerak + '"]');
          if (t && !t.disabled) t.focus();
        }));
      };
      gambar();
      el.querySelector('.periksa').onclick = () => {
        coba++; el.querySelector('.coba').textContent = coba;
        const keliru = susun.filter((x, k) => x.i !== k).length;
        gambar(true);
        const u = el.querySelector('.umpan-wadah');
        if (!keliru) { setTimeout(() => layarSelesai(el, nama, coba === 1 ? 3 : coba === 2 ? 2 : 1, 'Urutan benar pada percobaan ke-' + coba + '.', ulang), 700); u.innerHTML = '<div class="umpan ya"><b>MasyaAllah, urutannya benar!</b></div>'; }
        else u.innerHTML = '<div class="umpan tidak">Masih ada <b>' + keliru + '</b> kotak di posisi yang keliru (ditandai merah). Perbaiki lalu periksa lagi.</div>';
      };
    },
    susunKata(el, g, nama, ulang) {
      const kata = LP.acak(g.kata).slice(0, 8);
      let i = 0, salah = 0, bantuan = 0;
      const tampil = () => {
        const target = String(kata[i].jawab || '').toUpperCase().trim();
        const hurufTarget = target.replace(/\s+/g, '').split('');
        let acakH = LP.acak(hurufTarget.map((h, k) => ({ h, k })));
        const isi = [];
        el.innerHTML = kepalaArena(nama, 'Kata ' + (i + 1) + ' / ' + kata.length) +
          '<div class="sk-petunjuk">' + LP.baris(kata[i].petunjuk || '') + '</div><div class="sk-slot"></div><div class="sk-huruf"></div>' +
          '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><button class="btn kecil hapus">Hapus semua</button><button class="btn kecil bantu">Bantuan huruf pertama</button></div><div class="umpan-wadah"></div>';
        const slot = el.querySelector('.sk-slot'), pilihan = el.querySelector('.sk-huruf');
        const gambar = () => {
          let p = 0;
          slot.innerHTML = target.split('').map((c) => {
            if (/\s/.test(c)) return '<span class="spasi"></span>';
            const x = isi[p]; const k = p++;
            return '<span data-p="' + k + '" class="' + (x ? 'isi-h' : '') + '">' + (x ? LP.esc(x.h) : '') + '</span>';
          }).join('');
          pilihan.innerHTML = acakH.map((x, k) => '<button data-k="' + k + '"' + (isi.includes(x) ? ' disabled' : '') + '>' + LP.esc(x.h) + '</button>').join('');
          pilihan.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
            const x = acakH[+b.dataset.k]; const kosong = hurufTarget.findIndex((_, k) => !isi[k]);
            if (kosong < 0) return; isi[kosong] = x; gambar(); periksa();
          }));
          slot.querySelectorAll('span[data-p]').forEach((s) => s.addEventListener('click', () => { const k = +s.dataset.p; if (isi[k] && !isi[k].kunci) { isi[k] = undefined; slot.classList.remove('salah'); gambar(); } }));
        };
        const periksa = () => {
          if (hurufTarget.some((_, k) => !isi[k])) return;
          const jawab = isi.map((x) => x.h).join('');
          if (jawab === hurufTarget.join('')) {
            slot.classList.add('benar');
            el.querySelector('.umpan-wadah').innerHTML = '<div class="umpan ya" style="text-align:center"><b>Benar: ' + LP.esc(target) + '</b></div>';
            setTimeout(() => { i++; if (i < kata.length) tampil(); else layarSelesai(el, nama, salah + bantuan === 0 ? 3 : salah + bantuan <= 3 ? 2 : 1, 'Semua kata tersusun. Keliru ' + salah + ' kali, bantuan ' + bantuan + ' kali.', ulang); }, 1100);
          } else {
            salah++; slot.classList.add('salah');
            el.querySelector('.umpan-wadah').innerHTML = '<div class="umpan tidak" style="text-align:center">Belum tepat. Klik huruf di kotak atas untuk menghapusnya.</div>';
          }
        };
        el.querySelector('.hapus').onclick = () => { for (let k = 0; k < isi.length; k++) if (isi[k] && !isi[k].kunci) isi[k] = undefined; slot.classList.remove('salah'); el.querySelector('.umpan-wadah').innerHTML = ''; gambar(); };
        el.querySelector('.bantu').onclick = (e) => {
          if (isi[0] && isi[0].kunci) return;
          bantuan++;
          for (let k = 0; k < isi.length; k++) if (isi[k] && !isi[k].kunci) isi[k] = undefined;
          const x = acakH.find((a) => a.h === hurufTarget[0]);
          isi[0] = x; x.kunci = true; e.target.disabled = true; slot.classList.remove('salah'); gambar();
        };
        gambar();
      };
      tampil();
    }
  };

  /* ---------- latihan soal ---------- */
  LP.renderLatihan = function (wadah, m, opsi) {
    opsi = opsi || {};
    const lat = (m.data && m.data.latihan) || {};
    const pg = lat.pilihanGanda || [];
    const ur = lat.uraian || [];
    if (!pg.length && !ur.length) { wadah.innerHTML = '<p class="redup">Materi ini belum memiliki latihan soal.</p>'; return; }
    const kunciSimpan = 'lentera_lat_' + m.id;
    let st = { jawab: [], uraian: [] };
    if (!opsi.guru) { try { st = Object.assign(st, JSON.parse(localStorage.getItem(kunciSimpan) || '{}')); } catch (e) { /* abaikan */ } }
    let murid = {};
    try { murid = JSON.parse(localStorage.getItem('lentera_murid') || '{}'); } catch (e) { /* abaikan */ }
    const simpan = () => { if (!opsi.guru) try { localStorage.setItem(kunciSimpan, JSON.stringify(st)); } catch (e) { /* abaikan */ } };

    let html = '';
    if (opsi.guru) html += '<div class="kotak ingat"><h4>Mode guru</h4><p style="margin:0">Kunci jawaban ditampilkan. Murid tidak melihat tampilan ini.</p></div>';
    else html += '<div class="kartu identitas"><label class="isian">Nama lengkap<input class="isi" id="lt-nama" autocomplete="name" maxlength="60"></label><label class="isian">Kelas<input class="isi" id="lt-kelas" maxlength="30"></label><label class="isian">No. absen<input class="isi" id="lt-absen" inputmode="numeric" maxlength="10"></label></div>';
    if (pg.length) html += '<h2>Pilihan ganda</h2><p class="redup kecil">Pilih satu jawaban. Benar atau salahnya langsung terlihat beserta pembahasannya.</p><div class="progres"><i></i></div>';
    pg.forEach((s, i) => {
      html += '<div class="kartu soal" data-i="' + i + '"><div class="soal-kepala"><span class="no">' + (i + 1) + '</span><div><div class="soal-teks">' + LP.teks(s.soal) + '</div>' +
        (s.arab ? '<div class="ar" lang="ar" dir="rtl" style="font-size:1.5em">' + LP.esc(s.arab) + '</div>' : '') + '</div></div><div class="opsi">' +
        (s.opsi || []).map((o, k) => '<button data-k="' + k + '"><b>' + huruf(k) + '</b><span>' + LP.baris(o) + '</span></button>').join('') + '</div><div class="pembahasan-wadah"></div></div>';
    });
    if (ur.length) {
      html += '<h2 style="margin-top:32px">Uraian</h2><p class="redup kecil">Tulis jawabanmu dengan kalimat sendiri. Jawaban ini dibaca dan dinilai oleh guru.</p>';
      ur.forEach((s, i) => {
        html += '<div class="kartu soal"><div class="soal-kepala"><span class="no">' + (i + 1) + '</span><div class="soal-teks">' + LP.teks(s.soal) + '</div></div>' +
          (opsi.guru ? '<div class="pembahasan"><b>Kunci/rambu jawaban:</b> ' + LP.teks(s.kunciJawaban || '-') + '</div>' : '<textarea class="isi" data-u="' + i + '" style="margin-top:12px" placeholder="Tulis jawabanmu di sini"></textarea>') + '</div>';
      });
    }
    if (!opsi.guru) html += '<div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;margin-top:20px"><button class="btn utama kirim">Kirim jawaban ke guru</button><span class="redup kecil status-kirim"></span></div><div class="hasil-wadah"></div>';
    wadah.innerHTML = html;

    const tampilJawab = (kartu, i, k) => {
      const s = pg[i];
      kartu.querySelectorAll('.opsi button').forEach((b) => {
        b.disabled = true;
        const kk = +b.dataset.k;
        if (kk === Number(s.kunci)) b.classList.add('benar');
        else if (kk === k) b.classList.add('salah');
      });
      const tepat = k === Number(s.kunci);
      kartu.querySelector('.pembahasan-wadah').innerHTML = '<div class="pembahasan">' + (opsi.guru ? '<b>Kunci: ' + huruf(Number(s.kunci)) + '.</b> ' : '<b style="color:' + (tepat ? 'var(--benar)' : 'var(--salah)') + '">' + (tepat ? 'Jawabanmu benar.' : 'Jawabanmu belum tepat. Jawaban yang benar: ' + huruf(Number(s.kunci)) + '.') + '</b> ') + LP.teks(s.pembahasan || '') + '</div>';
    };
    const progres = () => {
      const n = st.jawab.filter((x) => x !== null && x !== undefined).length;
      const bar = wadah.querySelector('.progres i');
      if (bar) bar.style.width = (pg.length ? (n / pg.length) * 100 : 0) + '%';
    };
    wadah.querySelectorAll('.soal[data-i]').forEach((kartu) => {
      const i = +kartu.dataset.i;
      if (opsi.guru) { tampilJawab(kartu, i, -1); return; }
      if (st.jawab[i] !== null && st.jawab[i] !== undefined) tampilJawab(kartu, i, st.jawab[i]);
      kartu.querySelectorAll('.opsi button').forEach((b) => b.addEventListener('click', () => {
        st.jawab[i] = +b.dataset.k; simpan(); tampilJawab(kartu, i, +b.dataset.k); progres();
      }));
    });
    progres();
    if (opsi.guru) return;

    const nama = wadah.querySelector('#lt-nama'), kelas = wadah.querySelector('#lt-kelas'), absen = wadah.querySelector('#lt-absen');
    nama.value = murid.nama || ''; kelas.value = murid.kelas || ''; absen.value = murid.absen || '';
    wadah.querySelectorAll('textarea[data-u]').forEach((t) => {
      t.value = st.uraian[+t.dataset.u] || '';
      t.addEventListener('input', () => { st.uraian[+t.dataset.u] = t.value; simpan(); });
    });
    const tombol = wadah.querySelector('.kirim'), status = wadah.querySelector('.status-kirim');
    tombol.onclick = async () => {
      if (!nama.value.trim()) { LP.toast('Isi namamu dulu di bagian atas.'); nama.focus(); nama.scrollIntoView({ block: 'center' }); return; }
      const kosong = pg.filter((_, i) => st.jawab[i] === null || st.jawab[i] === undefined).length;
      if (kosong) {
        const lanjut = await LP.dialog({ judul: 'Masih ada soal kosong', isi: '<p>' + kosong + ' soal pilihan ganda belum kamu jawab. Soal kosong dihitung salah.</p>', tombol: [{ teks: 'Kembali menjawab', nilai: false }, { teks: 'Tetap kirim', nilai: true, kelas: 'utama' }] });
        if (!lanjut) return;
      }
      murid = { nama: nama.value.trim(), kelas: kelas.value.trim(), absen: absen.value.trim() };
      try { localStorage.setItem('lentera_murid', JSON.stringify(murid)); } catch (e) { /* abaikan */ }
      tombol.disabled = true; status.textContent = 'Mengirim...';
      try {
        const jawaban = pg.map((_, i) => (st.jawab[i] === undefined ? null : st.jawab[i]));
        const r = await LP.panggil('kirimHasil', Object.assign({ materiId: m.id, jawaban: jawaban, uraian: ur.map((_, i) => st.uraian[i] || '') }, murid));
        status.textContent = '';
        const h = wadah.querySelector('.hasil-wadah');
        h.innerHTML = '<div class="kartu hasil-akhir" style="margin-top:20px"><p class="redup" style="margin:0">Nilai pilihan ganda</p><div class="nilai">' + r.skor + '</div><p>Benar ' + r.benar + ' dari ' + r.jumlah + ' soal. Jawabanmu sudah tersimpan dan bisa dilihat guru.</p><button class="btn ulang">Ulangi latihan</button></div>';
        h.scrollIntoView({ behavior: 'smooth', block: 'center' });
        h.querySelector('.ulang').onclick = () => { st = { jawab: [], uraian: [] }; simpan(); LP.renderLatihan(wadah, m, opsi); wadah.scrollIntoView({ behavior: 'smooth' }); };
      } catch (e) {
        status.textContent = '';
        LP.toast(e.message);
      } finally { tombol.disabled = false; }
    };
  };

  /* ---------- versi cetak ---------- */
  LP.bangunCetak = function (m, peng, pilih) {
    const d = m.data || {};
    const mp = LP.cariMapel(peng, m.mapel), jj = LP.cariJenjang(peng, m.jenjang);
    const b = LP.benih(m.id || m.judul || 'x');
    let h = '<div class="ck-kop"><div><small>' + LP.esc((peng.namaAplikasi || 'Lentera PAI') + (peng.sekolah ? ' · ' + peng.sekolah : '')) + '</small><h1>' + LP.baris(m.judul) + '</h1><div>' +
      LP.esc([mp.nama, (jj.nama || '') + (m.kelas ? ' Kelas ' + m.kelas : ''), m.bab ? 'Bab ' + m.bab : ''].filter(Boolean).join(' · ')) + '</div></div><div class="kanan">' +
      (peng.guru ? 'Guru: ' + LP.esc(peng.guru) + '<br>' : '') + LP.esc(m.buku || '') + (d.meta && d.meta.durasi ? '<br>' + LP.esc(d.meta.durasi) : '') + '</div></div>';
    if (pilih.kegiatan || pilih.latihan) h += '<div class="ck-id"><span>Nama:</span><span>Kelas:</span><span>No. absen:</span></div>';
    if (pilih.materi) {
      if ((d.tujuan || []).length) h += '<h2>Tujuan pembelajaran</h2><ol>' + d.tujuan.map((t) => '<li>' + LP.baris(t) + '</li>').join('') + '</ol>';
      if (d.pengantar) h += LP.teks(d.pengantar);
      (d.bagian || []).forEach((x, i) => {
        h += '<h2>' + (i + 1) + '. ' + LP.baris(x.judul) + '</h2>' + LP.teks(x.isi);
        if ((x.poin || []).length) h += '<ul>' + x.poin.map((p) => '<li>' + LP.baris(p) + '</li>').join('') + '</ul>';
        (x.dalil || []).forEach((y) => { h += LP.renderDalil(y); });
        if (x.kotak && x.kotak.isi) h += '<div class="kotak"><h4>' + LP.baris(x.kotak.judul || 'Info') + '</h4>' + LP.teks(x.kotak.isi) + '</div>';
      });
      if ((d.kataKunci || []).length) h += '<h2>Istilah penting</h2><table>' + d.kataKunci.map((k) => '<tr><th style="width:30%">' + LP.baris(k.istilah) + '</th><td>' + LP.baris(k.arti) + '</td></tr>').join('') + '</table>';
      if ((d.rangkuman || []).length) h += '<h2>Rangkuman</h2><ul>' + d.rangkuman.map((r) => '<li>' + LP.baris(r) + '</li>').join('') + '</ul>';
    }
    const g = d.game || {};
    const kunci = [];
    if (pilih.kegiatan) {
      const daftar = LP.daftarGame(g);
      if (daftar.length) h += '<h2 style="break-before:' + (pilih.materi ? 'page' : 'auto') + '">Lembar kegiatan</h2>';
      let no = 0;
      daftar.forEach((x) => {
        no++;
        if (x.k === 'pasangkan') {
          const pas = g.pasangkan.pasangan.slice(0, 10);
          const kanan = LP.acak(pas.map((p, i) => ({ i, t: p.kanan })), b + 1);
          h += '<h3>Kegiatan ' + no + ': ' + LP.esc(x.nama) + '</h3><p>Tulis huruf pasangan yang tepat di dalam kotak.</p><table><tr><th>Istilah</th><th style="width:60px">Huruf</th><th>Pasangan</th></tr>' +
            pas.map((p, i) => '<tr><td>' + (i + 1) + '. ' + LP.baris(p.kiri) + '</td><td><span class="ck-kotak"></span></td><td>' + huruf(i) + '. ' + LP.baris(kanan[i].t) + '</td></tr>').join('') + '</table>';
          kunci.push('<p><b>' + LP.esc(x.nama.replace(/[?:.!]+$/, '')) + ':</b> ' + pas.map((p, i) => (i + 1) + '-' + huruf(kanan.findIndex((k) => k.i === i))).join(', ') + '</p>');
        }
        if (x.k === 'benarSalah') {
          const ps = g.benarSalah.pernyataan;
          h += '<h3>Kegiatan ' + no + ': ' + LP.esc(x.nama) + '</h3><p>Tulis B jika pernyataan benar dan S jika salah.</p><table><tr><th style="width:36px">No</th><th>Pernyataan</th><th style="width:60px">B/S</th></tr>' +
            ps.map((p, i) => '<tr><td>' + (i + 1) + '</td><td>' + LP.baris(p.teks) + '</td><td><span class="ck-kotak"></span></td></tr>').join('') + '</table>';
          kunci.push('<p><b>' + LP.esc(x.nama.replace(/[?:.!]+$/, '')) + ':</b> ' + ps.map((p, i) => (i + 1) + '-' + (p.benar ? 'B' : 'S')).join(', ') + '</p>');
        }
        if (x.k === 'urutkan') {
          const ls = g.urutkan.langkah.slice(0, 12);
          const ac = LP.acak(ls.map((t, i) => ({ t, i })), b + 2);
          h += '<h3>Kegiatan ' + no + ': ' + LP.esc(x.nama) + '</h3><p>' + LP.esc(g.urutkan.petunjuk || 'Tulis nomor urutan yang benar di dalam kotak.') + '</p><table>' +
            ac.map((a) => '<tr><td style="width:60px"><span class="ck-kotak"></span></td><td>' + LP.baris(a.t) + '</td></tr>').join('') + '</table>';
          kunci.push('<p><b>' + LP.esc(x.nama.replace(/[?:.!]+$/, '')) + ' (dari atas ke bawah):</b> ' + ac.map((a) => a.i + 1).join(', ') + '</p>');
        }
        if (x.k === 'susunKata') {
          const ks = g.susunKata.kata.slice(0, 10);
          h += '<h3>Kegiatan ' + no + ': ' + LP.esc(x.nama) + '</h3><p>Susun huruf acak menjadi istilah yang sesuai petunjuk.</p><table><tr><th>Petunjuk</th><th>Huruf acak</th><th>Jawaban</th></tr>' +
            ks.map((k, i) => { const t = String(k.jawab || '').toUpperCase(); return '<tr><td>' + (i + 1) + '. ' + LP.baris(k.petunjuk) + '</td><td class="ck-huruf">' + LP.esc(LP.acak(t.replace(/\s+/g, '').split(''), b + 3 + i).join('')) + '</td><td class="ck-jawab">' + t.split('').map((c) => (/\s/.test(c) ? '&nbsp;&nbsp;' : '<span class="ck-kotak" style="width:18px;height:22px;margin-right:2px"></span>')).join('') + '</td></tr>'; }).join('') + '</table>';
          kunci.push('<p><b>' + LP.esc(x.nama.replace(/[?:.!]+$/, '')) + ':</b> ' + ks.map((k, i) => (i + 1) + '. ' + LP.esc(String(k.jawab || '').toUpperCase())).join(', ') + '</p>');
        }
      });
    }
    const lat = d.latihan || {};
    if (pilih.latihan && ((lat.pilihanGanda || []).length || (lat.uraian || []).length)) {
      h += '<h2 style="break-before:' + (pilih.materi || pilih.kegiatan ? 'page' : 'auto') + '">Latihan soal</h2>';
      if ((lat.pilihanGanda || []).length) {
        h += '<h3>A. Pilihan ganda</h3><p>Berilah tanda silang (X) pada huruf A, B, C, atau D di depan jawaban yang paling tepat.</p>';
        lat.pilihanGanda.forEach((s, i) => {
          h += '<div class="ck-soal">' + (i + 1) + '. ' + LP.baris(String(s.soal || '').replace(/\n+/g, ' ')) + (s.arab ? '<div class="ar" lang="ar" dir="rtl">' + LP.esc(s.arab) + '</div>' : '') +
            '<div class="ck-opsi">' + (s.opsi || []).map((o, k) => '<div>' + huruf(k) + '. ' + LP.baris(o) + '</div>').join('') + '</div></div>';
        });
        kunci.unshift('<p><b>Pilihan ganda:</b> ' + lat.pilihanGanda.map((s, i) => (i + 1) + '-' + huruf(Number(s.kunci))).join(', ') + '</p>');
      }
      if ((lat.uraian || []).length) {
        h += '<h3>B. Uraian</h3><p>Jawablah pertanyaan berikut dengan jelas.</p>';
        lat.uraian.forEach((s, i) => { h += '<div class="ck-soal">' + (i + 1) + '. ' + LP.baris(String(s.soal || '').replace(/\n+/g, ' ')) + '<div class="ck-garis"></div><div class="ck-garis"></div><div class="ck-garis"></div><div class="ck-garis"></div></div>'; });
        kunci.push('<h3>Rambu jawaban uraian</h3>' + lat.uraian.map((s, i) => '<p>' + (i + 1) + '. ' + LP.baris(s.kunciJawaban || '-') + '</p>').join(''));
      }
    }
    if (pilih.kunci && kunci.length) h += '<div class="ck-kunci"><h2>Kunci jawaban (untuk guru)</h2>' + kunci.join('') + '</div>';
    h += '<div class="ck-kaki">' + LP.esc((peng.namaAplikasi || 'Lentera PAI') + ' · ' + mp.nama + ' · ' + m.judul) + '</div>';
    return h;
  };
  LP.cetak = function (m, peng, pilih) {
    let c = document.getElementById('cetak');
    if (!c) { c = document.createElement('div'); c.id = 'cetak'; document.body.appendChild(c); }
    c.innerHTML = LP.bangunCetak(m, peng, pilih);
    const lama = document.title;
    document.title = (m.judul || 'Materi') + ' - ' + (peng.namaAplikasi || 'Lentera PAI');
    setTimeout(() => { window.print(); document.title = lama; }, 300);
  };
  LP.dialogCetak = async function (m, peng, guru) {
    const isi = '<p class="redup">Pilih bagian yang ingin dicetak. Bisa juga disimpan sebagai PDF dari jendela cetak.</p><div style="display:grid;gap:10px">' +
      [['materi', 'Materi bacaan', true], ['kegiatan', 'Lembar kegiatan (versi kertas dari game)', true], ['latihan', 'Latihan soal', true]].concat(guru ? [['kunci', 'Kunci jawaban (halaman terpisah)', false]] : [])
        .map((x) => '<label style="display:flex;gap:10px;align-items:center;font-weight:600"><input type="checkbox" data-c="' + x[0] + '"' + (x[2] ? ' checked' : '') + ' style="width:20px;height:20px"> ' + x[1] + '</label>').join('') + '</div>';
    let pilih = null;
    const ok = await LP.dialog({ judul: 'Cetak materi', isi: isi, tombol: [{ teks: 'Batal', nilai: false }, { teks: 'Cetak', nilai: true, kelas: 'utama' }], siap: (dlg) => { pilih = dlg; } });
    if (!ok) return;
    const p = {};
    pilih.querySelectorAll('[data-c]').forEach((c) => { p[c.dataset.c] = c.checked; });
    LP.cetak(m, peng, p);
  };
})();
