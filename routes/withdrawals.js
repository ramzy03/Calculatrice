const express = require('express');
const db = require('../database');
const router = express.Router();

function requireAuth(req, res, next) {
    if (!req.session.userId) {
        return res.status(401).json({ error: 'Unauthorized' });
    }
    next();
}

router.use(requireAuth);

// Request Withdrawal
router.post('/', (req, res) => {
    const { amount, network, phone } = req.body;
    const userId = req.session.userId;

    if (!amount || amount <= 0) return res.status(400).json({ error: 'Invalid amount' });

    db.get(`SELECT balance FROM users WHERE id = ?`, [userId], (err, user) => {
        if (err) return res.status(500).json({ error: err.message });
        if (user.balance < amount) return res.status(400).json({ error: 'Insufficient balance' });

        // Apply commission (e.g., 10%)
        // The project description says commission is applied.
        // Does "amount to withdraw" include commission or is commission deducted from it?
        // Usually, user requests X, and receives X - commission.
        // OR user requests X, and X + commission is deducted.
        // Let's assume user requests to withdraw X (net) or gross?
        // "La commission plateforme (10 % par défaut) est appliquée automatiquement."
        // Let's assume the amount entered is the gross amount to be deducted from balance.
        // Net received = amount * 0.9.

        // Deduction from balance
        db.serialize(() => {
            db.run("BEGIN TRANSACTION");

            db.run(`INSERT INTO withdrawals (user_id, amount, network, phone, status) VALUES (?, ?, ?, ?, 'pending')`,
                [userId, amount, network, phone]);

            // Deduct from balance immediately or wait for approval?
            // "Si validé : le solde utilisateur est débité" -> implied it is NOT debit yet?
            // "Si rejeté : le solde est recrédité" -> This implies it WAS debited.
            // So we debit on request.

            db.run(`UPDATE users SET balance = balance - ? WHERE id = ?`, [amount, userId]);

            db.run("COMMIT", (err) => {
                if (err) return res.status(500).json({ error: err.message });
                res.json({ message: 'Withdrawal requested' });
            });
        });
    });
});

// List Withdrawals
router.get('/', (req, res) => {
    db.all(`SELECT * FROM withdrawals WHERE user_id = ? ORDER BY created_at DESC`, [req.session.userId], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ withdrawals: rows });
    });
});

module.exports = router;
