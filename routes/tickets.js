const express = require('express');
const multer = require('multer');
const csv = require('csv-parser');
const fs = require('fs');
const db = require('../database');
const router = express.Router();
const upload = multer({ dest: 'uploads/' });

function requireAuth(req, res, next) {
    if (!req.session.userId) {
        return res.status(401).json({ error: 'Unauthorized' });
    }
    next();
}

router.use(requireAuth);

// Import CSV
router.post('/import', upload.single('csv'), (req, res) => {
    const { wifi_zone_id, tariff_id } = req.body;

    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    // Verify ownership
    db.get(`SELECT id FROM wifi_zones WHERE id = ? AND user_id = ?`, [wifi_zone_id, req.session.userId], (err, zone) => {
        if (err || !zone) {
            fs.unlinkSync(req.file.path);
            return res.status(400).json({ error: 'Invalid Zone' });
        }

        const results = [];
        fs.createReadStream(req.file.path)
            .pipe(csv())
            .on('data', (data) => results.push(data))
            .on('end', () => {
                // Assuming CSV has 'username' and 'password' columns (Mikhmon export)
                // Adjust based on actual CSV format. For now, assume headers: username, password

                let count = 0;
                const stmt = db.prepare(`INSERT INTO tickets (wifi_zone_id, tariff_id, username, password) VALUES (?, ?, ?, ?)`);

                db.serialize(() => {
                    db.run("BEGIN TRANSACTION");
                    results.forEach(row => {
                        // Mikhmon CSV usually has User/Password or just values. We need to map keys properly.
                        // If keys are different, we need to normalize.
                        // Let's assume keys are case-insensitive check or specific keys.
                        const username = row['Username'] || row['username'] || row['user'];
                        const password = row['Password'] || row['password'] || row['pass'];

                        if (username && password) {
                            stmt.run(wifi_zone_id, tariff_id, username, password);
                            count++;
                        }
                    });
                    db.run("COMMIT", () => {
                        stmt.finalize();
                        fs.unlinkSync(req.file.path);
                        res.json({ message: 'Import successful', count });
                    });
                });
            });
    });
});

// Stats (Tickets count)
router.get('/stats', (req, res) => {
    db.all(`SELECT
            COUNT(*) as total,
            SUM(CASE WHEN status = 'sold' THEN 1 ELSE 0 END) as sold,
            SUM(CASE WHEN status = 'available' THEN 1 ELSE 0 END) as available
            FROM tickets
            JOIN wifi_zones ON tickets.wifi_zone_id = wifi_zones.id
            WHERE wifi_zones.user_id = ?`,
            [req.session.userId], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(row[0]);
    });
});

module.exports = router;
