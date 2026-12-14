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
          { label: (d.names || [])[0] || 'Side A', data: d.a, backgroundColor: '#ed7d31', borderRadius: 6 },
          { label: (d.names || [])[1] || 'Side B', data: d.b, backgroundColor: '#4472c4', borderRadius: 6 },
          { label: (d.names || [])[2] || 'Jawaban "sadar"', data: d.s, backgroundColor: '#70ad47', borderRadius: 6 },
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
      data: { labels: m.labels, datasets: [{ label: m.name || 'Konseli mulai konseling', data: m.values, backgroundColor: '#c9962b', borderRadius: 6 }] },
      options: { responsive: true, maintainAspectRatio: false, animation: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } },
    });
  }

  // ---------------- Jawaban lewat suara (Web Speech API) ----------------
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  document.querySelectorAll('[data-voice-for]').forEach(function (btn) {
    var input = document.getElementById(btn.getAttribute('data-voice-for'));
    var status = document.getElementById(btn.getAttribute('data-voice-status'));
    if (!SR || !input) { btn.classList.add('d-none'); if (status) status.textContent = btn.getAttribute('data-msg-unsupported') || ''; return; }
    var rec = null, listening = false, base = '';
    var lang = (document.documentElement.lang || 'id') === 'en' ? 'en-US' : 'id-ID';
    function setUi(on) {
      listening = on;
      btn.classList.toggle('btn-danger', on);
      btn.classList.toggle('btn-outline-primary', !on);
      btn.classList.toggle('voice-on', on);
      btn.querySelector('i').className = on ? 'bi bi-stop-circle-fill' : 'bi bi-mic-fill';
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (status) status.textContent = on ? btn.getAttribute('data-msg-listening') : '';
    }
    btn.addEventListener('click', function () {
      if (listening && rec) { rec.stop(); return; }
      rec = new SR();
      rec.lang = lang; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
      base = input.value.trim();
      rec.onstart = function () { setUi(true); };
      rec.onresult = function (e) {
        var txt = '';
        for (var i = 0; i < e.results.length; i++) txt += e.results[i][0].transcript;
        input.value = (base ? base + ' ' : '') + txt.trim();
      };
      rec.onerror = function (e) {
        if (status) status.textContent = e.error === 'not-allowed' || e.error === 'service-not-allowed'
          ? btn.getAttribute('data-msg-denied') : btn.getAttribute('data-msg-error');
      };
      rec.onend = function () { var msg = status && status.textContent; setUi(false); if (status && msg && msg !== btn.getAttribute('data-msg-listening')) status.textContent = msg; input.focus(); };
      try { rec.start(); } catch (err) { setUi(false); }
    });
  });

  // ---------------- Lokasi peserta (hanya bila sudah setuju) ----------------
  var bpMeta = document.querySelector('meta[name="base-path"]');
  var bp = bpMeta ? bpMeta.getAttribute('content') : '';
  var meta = document.querySelector('meta[name="csrf-token"]');
  if (document.body.getAttribute('data-loc') === '1' && navigator.geolocation && meta) {
    var key = 'sdbhsm-loc-sent';
    var sent = null;
    try { sent = window.sessionStorage.getItem(key); } catch (e) { /* abaikan */ }
    if (!sent) {
      navigator.geolocation.getCurrentPosition(function (pos) {
        fetch(bp + '/lokasi', {
          method: 'POST', credentials: 'same-origin',
          headers: { 'content-type': 'application/json', 'x-csrf-token': meta.getAttribute('content') },
          body: JSON.stringify({ latitude: pos.coords.latitude, longitude: pos.coords.longitude, accuracy: pos.coords.accuracy }),
        }).then(function () { try { window.sessionStorage.setItem(key, '1'); } catch (e) { /* abaikan */ } });
      }, function () { /* ditolak browser: tidak apa-apa */ }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
    }
  }

  // ---------------- Peta sebaran (admin) ----------------
  var mapEl = document.getElementById('sebaranMap');
  if (mapEl && window.L) {
    var pts = JSON.parse(mapEl.getAttribute('data-points') || '[]');
    var map = window.L.map(mapEl, { scrollWheelZoom: false }).setView([-2.5, 118], 5);
    // Garis batas negara (offline) sebagai dasar bila ubin peta tidak dapat dimuat
    fetch(bp + '/public/vendor/geo/asia-tenggara.geojson').then(function (r) { return r.json(); }).then(function (g) {
      window.L.geoJSON(g, { style: function (f) { var id = f.properties.name === 'Indonesia'; return { color: '#9aa3b5', weight: 1, fillColor: id ? '#e8e2cf' : '#f1efe8', fillOpacity: 1 }; } }).addTo(map).bringToBack();
    }).catch(function () {});
    window.L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', { subdomains: 'abcd', maxZoom: 19, attribution: '&copy; OpenStreetMap &copy; CARTO' }).addTo(map);
    var colors = { web: '#1f3a68', android: '#70ad47', ios: '#ed7d31' };
    var group = window.L.markerClusterGroup ? window.L.markerClusterGroup({ showCoverageOnHover: false, maxClusterRadius: 40 }) : window.L.featureGroup();
    var esc = function (v) { var d = document.createElement('div'); d.textContent = v == null ? '' : String(v); return d.innerHTML; };
    pts.forEach(function (p) {
      var m = window.L.circleMarker([p.lat, p.lng], { radius: 8, color: '#fff', weight: 2, fillColor: colors[p.s] || '#1f3a68', fillOpacity: 0.95 });
      m.bindPopup('<b>' + esc(p.n) + '</b><br>' + esc(p.c || '-') + '<br><span class="text-muted">' + esc(p.s) + ' · ' + esc(p.w) + '</span><br><a href="' + bp + '/admin/konseli/' + Number(p.id) + '">' + esc(mapEl.getAttribute('data-label-detail')) + '</a>');
      group.addLayer(m);
    });
    group.addTo(map);
    mapEl.sdbhsmMap = { map: map, group: group };
    if (pts.length) map.fitBounds(group.getBounds().pad(0.3), { maxZoom: 9 });
    var legend = window.L.control({ position: 'bottomleft' });
    legend.onAdd = function () { var d = window.L.DomUtil.create('div', 'map-legend'); d.innerHTML = Object.keys(colors).map(function (k) { return '<span><i style="background:' + colors[k] + '"></i>' + (k === 'ios' ? 'iOS' : k.charAt(0).toUpperCase() + k.slice(1)) + '</span>'; }).join(''); return d; };
    legend.addTo(map);
  }
})();
