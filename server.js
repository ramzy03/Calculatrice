const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const session = require('express-session');
const db = require('./database');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static('public'));

app.use(session({
    secret: 'evoltvix_secret_key',
    resave: false,
    saveUninitialized: true
}));

// Basic route to check server status
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
});

const authRoutes = require('./routes/auth');
const zoneRoutes = require('./routes/zones');
const tariffRoutes = require('./routes/tariffs');
const ticketRoutes = require('./routes/tickets');
const publicRoutes = require('./routes/public');
const withdrawalRoutes = require('./routes/withdrawals');

app.use('/api/auth', authRoutes);
app.use('/api/zones', zoneRoutes);
app.use('/api/tariffs', tariffRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/withdrawals', withdrawalRoutes);

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
