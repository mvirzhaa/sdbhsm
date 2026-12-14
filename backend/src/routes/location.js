'use strict';
/** Rute web untuk persetujuan & pencatatan lokasi konseli (dipanggil oleh public/js/app.js). */
const express = require('express');
const location = require('../services/location');
const { flash, requireLogin } = require('../lib/middleware');

const router = express.Router();

// Persetujuan dari kartu di beranda atau halaman Akun (form biasa)
router.post('/lokasi/izin', requireLogin, async (req, res) => {
  const consent = req.body.consent === 'ya';
  await location.setConsent(req.user.member_id, consent);
  flash(req, consent ? 'success' : 'info', consent
    ? 'Terima kasih. Lokasi perkiraan Anda akan dicatat untuk peta sebaran.'
    : 'Lokasi tidak dicatat. Riwayat lokasi Anda (bila ada) sudah dihapus.');
  res.redirect(req.body.back === 'profil' ? '/profil' : '/dashboard');
});

// Koordinat dari browser (fetch + header x-csrf-token)
router.post('/lokasi', requireLogin, async (req, res) => {
  try {
    const r = await location.record(req.user.member_id, { ...req.body, source: 'web' });
    res.json({ data: r });
  } catch (e) {
    res.status(e.status || 500).json({ error: { message: e.message } });
  }
});

module.exports = router;
