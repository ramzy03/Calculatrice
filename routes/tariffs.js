const express = require('express');
const db = require('../database');
const router = express.Router();

// Middleware
function requireAuth(req, res, next) {
    if (!req.session.userId) {
        return res.status(401).json({ error: 'Unauthorized' });
    }
    next();
}

router.use(requireAuth);

// Create Tariff
router.post('/', (req, res) => {
    const { wifi_zone_id, name, duration, price } = req.body;

    // Verify user owns the zone
    db.get(`SELECT id FROM wifi_zones WHERE id = ? AND user_id = ?`, [wifi_zone_id, req.session.userId], (err, zone) => {
        if (err || !zone) return res.status(400).json({ error: 'Invalid Zone' });

        const stmt = db.prepare(`INSERT INTO tariffs (wifi_zone_id, name, duration, price) VALUES (?, ?, ?, ?)`);
        stmt.run(wifi_zone_id, name, duration, price, function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ message: 'Tariff created', tariffId: this.lastID });
        });
        stmt.finalize();
    });
});

// List Tariffs
router.get('/', (req, res) => {
    // Optionally filter by zone_id if provided in query
    const zoneId = req.query.zone_id;
    let query = `SELECT tariffs.*, wifi_zones.name as zone_name FROM tariffs JOIN wifi_zones ON tariffs.wifi_zone_id = wifi_zones.id WHERE wifi_zones.user_id = ?`;
    let params = [req.session.userId];

    if (zoneId) {
        query += ` AND wifi_zone_id = ?`;
        params.push(zoneId);
    }

    db.all(query, params, (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ tariffs: rows });
    });
});

module.exports = router;
