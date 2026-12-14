/* SDBHSM v2 - skrip ringan (tanpa inline script, sesuai CSP) */
(function () {
  'use strict';

  // Konfirmasi sebelum aksi hapus / reset
  document.addEventListener('submit', function (e) {
    var f = e.target;
    var msg = f.getAttribute('data-confirm');
    if (msg && !window.confirm(msg)) e.preventDefault();
  });

  // Tombol cetak
  document.querySelectorAll('[data-print]').forEach(function (b) {
    b.addEventListener('click', function () { window.print(); });
  });

  // Sidebar admin (layar kecil)
  document.querySelectorAll('[data-toggle-sidebar]').forEach(function (b) {
    b.addEventListener('click', function () {
      var s = document.querySelector('.sidebar');
      if (s) s.classList.toggle('open');
    });
  });

  // Tampilkan / sembunyikan password
  document.querySelectorAll('[data-toggle-password]').forEach(function (b) {
    b.addEventListener('click', function () {
      var i = document.getElementById(b.getAttribute('data-toggle-password'));
      if (!i) return;
      i.type = i.type === 'password' ? 'text' : 'password';
      b.querySelector('i').className = i.type === 'password' ? 'bi bi-eye' : 'bi bi-eye-slash';
    });
  });

  // Video YouTube dimuat saat diklik (hemat kuota & privasi)
  document.querySelectorAll('[data-yt]').forEach(function (el) {
    el.addEventListener('click', function (e) {
      e.preventDefault();
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + el.getAttribute('data-yt') + '?autoplay=1&rel=0';
      f.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture';
      f.allowFullscreen = true;
      f.title = 'Video';
      el.replaceWith(f);
    });
  });

  // Grafik dashboard admin
  var chartEl = document.getElementById('chartPerQuestion');
  if (chartEl && window.Chart) {
    var d = JSON.parse(chartEl.getAttribute('data-chart'));
    new window.Chart(chartEl, {
      type: 'bar',
      data: {
        labels: d.labels,
        datasets: [
          { label: 'Side A', data: d.a, backgroundColor: '#ed7d31', borderRadius: 6 },
          { label: 'Side B', data: d.b, backgroundColor: '#4472c4', borderRadius: 6 },
          { label: 'Jawaban "sadar"', data: d.s, backgroundColor: '#70ad47', borderRadius: 6 },
        ],
      },
      options: { responsive: true, maintainAspectRatio: false, animation: false, plugins: { legend: { position: 'bottom' } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } },
    });
  }
  var monthEl = document.getElementById('chartPerMonth');
  if (monthEl && window.Chart) {
    var m = JSON.parse(monthEl.getAttribute('data-chart'));
    new window.Chart(monthEl, {
      type: 'bar',
      data: { labels: m.labels, datasets: [{ label: 'Konseli mulai konseling', data: m.values, backgroundColor: '#c9962b', borderRadius: 6 }] },
      options: { responsive: true, maintainAspectRatio: false, animation: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } },
    });
  }
})();
