const express = require('express');
const db = require('../database');
const router = express.Router();

// Middleware to check if user is logged in
function requireAuth(req, res, next) {
    if (!req.session.userId) {
        return res.status(401).json({ error: 'Unauthorized' });
    }
    next();
}

router.use(requireAuth);

// List Zones
router.get('/', (req, res) => {
    db.all(`SELECT * FROM wifi_zones WHERE user_id = ?`, [req.session.userId], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ zones: rows });
    });
});

// Create Zone
router.post('/', (req, res) => {
    const { name, description, ip_dns_vpn, contact, location } = req.body;

    // Generate a unique integration code (simple random string for now)
    const integration_code = Math.random().toString(36).substring(2, 15);

    const stmt = db.prepare(`INSERT INTO wifi_zones (user_id, name, description, ip_dns_vpn, contact, location, integration_code) VALUES (?, ?, ?, ?, ?, ?, ?)`);
    stmt.run(req.session.userId, name, description, ip_dns_vpn, contact, location, integration_code, function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Zone created', zoneId: this.lastID, integration_code });
    });
    stmt.finalize();
});

// Delete Zone
router.delete('/:id', (req, res) => {
    db.run(`DELETE FROM wifi_zones WHERE id = ? AND user_id = ?`, [req.params.id, req.session.userId], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        if (this.changes === 0) return res.status(404).json({ error: 'Zone not found' });
        res.json({ message: 'Zone deleted' });
    });
});

module.exports = router;
