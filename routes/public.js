const express = require('express');
const db = require('../database');
const router = express.Router();

// Get Public Zone Info & Tariffs
router.get('/zone/:code', (req, res) => {
    // Usually lookup by integration_code, but for simplicity let's support ID too if numeric, or just use ID in tests
    // But requirement says integration code.
    // Let's assume the parameter passed is the ID for now if it's a number, or handle integration_code column.
    // Ideally we should use integration_code.

    const code = req.params.code;

    // Try to find by integration_code first
    db.get(`SELECT id, name FROM wifi_zones WHERE integration_code = ?`, [code], (err, zone) => {
        if (err) return res.status(500).json({ error: err.message });

        // Fallback to ID for easier testing if needed, or if code is just ID
        if (!zone && !isNaN(code)) {
             db.get(`SELECT id, name FROM wifi_zones WHERE id = ?`, [code], (err, zoneById) => {
                 if(err) return res.status(500).json({ error: err.message });
                 if(!zoneById) return res.status(404).json({ error: 'Zone not found' });
                 return sendResponse(zoneById);
             });
        } else if (zone) {
            sendResponse(zone);
        } else {
            res.status(404).json({ error: 'Zone not found' });
        }
    });

    function sendResponse(zone) {
        db.all(`SELECT id, name, price, duration FROM tariffs WHERE wifi_zone_id = ?`, [zone.id], (err, tariffs) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ zone, tariffs });
        });
    }
});

// Simulate Payment
router.post('/payment/simulate', (req, res) => {
    const { tariff_id, amount, zone_code } = req.body;

    // 1. Find the zone
    // (Simulating finding zone ID from code again or passing ID)
    // For safety, let's verify tariff exists and get its zone
    db.get(`SELECT wifi_zone_id, price FROM tariffs WHERE id = ?`, [tariff_id], (err, tariff) => {
        if (err || !tariff) return res.status(400).json({ error: 'Tariff not found' });
        if (parseFloat(tariff.price) !== parseFloat(amount)) return res.status(400).json({ error: 'Amount mismatch' });

        const zoneId = tariff.wifi_zone_id;

        // 2. Find an available ticket
        db.get(`SELECT id, username, password FROM tickets WHERE wifi_zone_id = ? AND tariff_id = ? AND status = 'available' LIMIT 1`,
            [zoneId, tariff_id], (err, ticket) => {
            if (err) return res.status(500).json({ error: err.message });
            if (!ticket) return res.status(404).json({ error: 'No tickets available' });

            // 3. Mark ticket as sold (In transaction)
            db.serialize(() => {
                db.run("BEGIN TRANSACTION");

                // Update ticket
                db.run(`UPDATE tickets SET status = 'sold', sold_at = CURRENT_TIMESTAMP WHERE id = ?`, [ticket.id]);

                // Credit User Balance (We need to know who owns the zone)
                db.get(`SELECT user_id FROM wifi_zones WHERE id = ?`, [zoneId], (err, zoneOwner) => {
                    if (err || !zoneOwner) {
                         db.run("ROLLBACK");
                         return res.status(500).json({ error: 'Owner not found' });
                    }

                    // Add transaction record
                    db.run(`INSERT INTO transactions (user_id, type, amount, status, reference) VALUES (?, 'payment_in', ?, 'completed', ?)`,
                        [zoneOwner.user_id, amount, 'SIM_' + Date.now()]);

                    // Update User Balance
                    db.run(`UPDATE users SET balance = balance + ? WHERE id = ?`, [amount, zoneOwner.user_id]);

                    db.run("COMMIT", () => {
                        res.json({ success: true, ticket: { username: ticket.username, password: ticket.password } });
                    });
                });
            });
        });
    });
});

module.exports = router;
