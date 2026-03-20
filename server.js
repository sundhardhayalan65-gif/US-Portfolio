const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { createServer } = require('http');
const { Server } = require('socket.io');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const validator = require('validator');
require('dotenv').config();

const app = express();
const server = createServer(app);
const io = new Server(server, {
    cors: {
        origin: process.env.NODE_ENV === 'production' ? false : ["http://localhost:3000"],
        methods: ["GET", "POST"]
    }
});

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100 // limit each IP to 100 requests per windowMs
});
app.use('/api/', limiter);

// Database setup
const dbPath = process.env.NODE_ENV === 'production' ? 
    './portfolio.db' : 
    './portfolio.db';
const db = new sqlite3.Database(dbPath);

// Initialize database tables
db.serialize(() => {
    // Users table
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        name TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Holdings table
    db.run(`CREATE TABLE IF NOT EXISTS holdings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        symbol TEXT NOT NULL,
        name TEXT NOT NULL,
        shares REAL NOT NULL,
        average_cost REAL NOT NULL,
        current_price REAL NOT NULL,
        last_updated DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id),
        UNIQUE(user_id, symbol)
    )`);

    // Transactions table
    db.run(`CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        symbol TEXT NOT NULL,
        type TEXT NOT NULL CHECK(type IN ('buy', 'sell')),
        shares REAL NOT NULL,
        price REAL NOT NULL,
        transaction_date DATE NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id)
    )`);

    // Stock prices cache
    db.run(`CREATE TABLE IF NOT EXISTS stock_prices (
        symbol TEXT PRIMARY KEY,
        price REAL NOT NULL,
        change REAL NOT NULL,
        change_percent REAL NOT NULL,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
});

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// Middleware for JWT authentication
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Access token required' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Invalid token' });
        }
        req.user = user;
        next();
    });
};

// Routes

// User registration
app.post('/api/register', async (req, res) => {
    const { email, password, name } = req.body;

    // Validation
    if (!email || !password || !name) {
        return res.status(400).json({ error: 'All fields are required' });
    }

    if (!validator.isEmail(email)) {
        return res.status(400).json({ error: 'Invalid email format' });
    }

    if (password.length < 6) {
        return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        
        db.run('INSERT INTO users (email, password, name) VALUES (?, ?, ?)', 
            [email, hashedPassword, name], 
            function(err) {
                if (err) {
                    if (err.message.includes('UNIQUE constraint failed')) {
                        return res.status(400).json({ error: 'Email already exists' });
                    }
                    return res.status(500).json({ error: 'Database error' });
                }
                
                const token = jwt.sign({ id: this.lastID, email }, JWT_SECRET);
                res.json({ token, user: { id: this.lastID, email, name } });
            }
        );
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// User login
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
    }

    db.get('SELECT * FROM users WHERE email = ?', [email], async (err, user) => {
        if (err) {
            return res.status(500).json({ error: 'Database error' });
        }

        if (!user) {
            return res.status(400).json({ error: 'Invalid credentials' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ error: 'Invalid credentials' });
        }

        const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET);
        res.json({ token, user: { id: user.id, email: user.email, name: user.name } });
    });
});

// Get user holdings
app.get('/api/holdings', authenticateToken, (req, res) => {
    db.all('SELECT * FROM holdings WHERE user_id = ?', [req.user.id], (err, holdings) => {
        if (err) {
            return res.status(500).json({ error: 'Database error' });
        }
        res.json(holdings);
    });
});

// Add or update holding
app.post('/api/holdings', authenticateToken, (req, res) => {
    const { symbol, name, shares, average_cost, current_price } = req.body;

    if (!symbol || !name || !shares || !average_cost || !current_price) {
        return res.status(400).json({ error: 'All fields are required' });
    }

    db.run(`INSERT OR REPLACE INTO holdings 
            (user_id, symbol, name, shares, average_cost, current_price, last_updated) 
            VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
        [req.user.id, symbol, name, shares, average_cost, current_price],
        function(err) {
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }
            
            // Emit real-time update
            io.emit('holding_updated', { user_id: req.user.id, holding: { symbol, name, shares, average_cost, current_price } });
            
            res.json({ id: this.lastID, message: 'Holding saved successfully' });
        }
    );
});

// Get transactions
app.get('/api/transactions', authenticateToken, (req, res) => {
    db.all('SELECT * FROM transactions WHERE user_id = ? ORDER BY transaction_date DESC LIMIT 50', 
        [req.user.id], 
        (err, transactions) => {
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }
            res.json(transactions);
        }
    );
});

// Add transaction
app.post('/api/transactions', authenticateToken, (req, res) => {
    const { symbol, type, shares, price, transaction_date } = req.body;

    if (!symbol || !type || !shares || !price || !transaction_date) {
        return res.status(400).json({ error: 'All fields are required' });
    }

    if (!['buy', 'sell'].includes(type)) {
        return res.status(400).json({ error: 'Type must be buy or sell' });
    }

    db.run('INSERT INTO transactions (user_id, symbol, type, shares, price, transaction_date) VALUES (?, ?, ?, ?, ?, ?)',
        [req.user.id, symbol, type, shares, price, transaction_date],
        function(err) {
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }
            
            // Update holdings based on transaction
            updateHoldingsFromTransaction(req.user.id, symbol, type, shares, price);
            
            // Emit real-time update
            io.emit('transaction_added', { user_id: req.user.id, transaction: { symbol, type, shares, price, transaction_date } });
            
            res.json({ id: this.lastID, message: 'Transaction added successfully' });
        }
    );
});

// Get portfolio summary
app.get('/api/portfolio/summary', authenticateToken, (req, res) => {
    db.all('SELECT * FROM holdings WHERE user_id = ?', [req.user.id], (err, holdings) => {
        if (err) {
            return res.status(500).json({ error: 'Database error' });
        }

        const totalValue = holdings.reduce((sum, holding) => sum + (holding.shares * holding.current_price), 0);
        const totalCost = holdings.reduce((sum, holding) => sum + (holding.shares * holding.average_cost), 0);
        const totalGain = totalValue - totalCost;
        const totalGainPercent = totalCost > 0 ? (totalGain / totalCost) * 100 : 0;

        // Get today's change (simplified - in production, you'd track historical prices)
        const todayChange = holdings.reduce((sum, holding) => {
            // This is a placeholder - in production, you'd get actual daily change
            return sum + (holding.shares * (Math.random() - 0.5) * 10);
        }, 0);

        res.json({
            totalValue,
            totalGain,
            totalGainPercent,
            todayChange,
            holdingsCount: holdings.length,
            bestPerformer: holdings.length > 0 ? 
                holdings.reduce((best, holding) => {
                    const gainPercent = ((holding.current_price - holding.average_cost) / holding.average_cost) * 100;
                    const bestGainPercent = ((best.current_price - best.average_cost) / best.average_cost) * 100;
                    return gainPercent > bestGainPercent ? holding : best;
                }) : null
        });
    });
});

// Get stock price (mock implementation - in production, use real API)
app.get('/api/stock/:symbol', (req, res) => {
    const { symbol } = req.params;
    
    // Mock stock data - in production, integrate with real stock API
    const mockPrices = {
        'AAPL': { price: 178.45, change: 2.34, changePercent: 1.33 },
        'GOOGL': { price: 142.67, change: -1.23, changePercent: -0.85 },
        'MSFT': { price: 412.35, change: 5.67, changePercent: 1.39 },
        'AMZN': { price: 156.78, change: 3.45, changePercent: 2.25 },
        'TSLA': { price: 245.67, change: -4.56, changePercent: -1.82 },
        'META': { price: 485.23, change: 8.90, changePercent: 1.87 },
        'NVDA': { price: 875.43, change: 15.67, changePercent: 1.82 },
        'JPM': { price: 198.76, change: 0.45, changePercent: 0.23 },
        'V': { price: 267.89, change: 1.23, changePercent: 0.46 },
        'JNJ': { price: 156.34, change: -0.78, changePercent: -0.50 }
    };

    const stockData = mockPrices[symbol.toUpperCase()] || {
        price: 100 + Math.random() * 900,
        change: (Math.random() - 0.5) * 20,
        changePercent: (Math.random() - 0.5) * 5
    };

    // Cache the price
    db.run(`INSERT OR REPLACE INTO stock_prices (symbol, price, change, change_percent, updated_at) 
            VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)`,
        [symbol.toUpperCase(), stockData.price, stockData.change, stockData.changePercent]
    );

    res.json({ symbol: symbol.toUpperCase(), ...stockData });
});

// Helper function to update holdings from transaction
function updateHoldingsFromTransaction(userId, symbol, type, shares, price) {
    db.get('SELECT * FROM holdings WHERE user_id = ? AND symbol = ?', [userId, symbol], (err, holding) => {
        if (err) return;

        if (holding) {
            // Update existing holding
            let newShares, newAverageCost;
            
            if (type === 'buy') {
                newShares = holding.shares + shares;
                const totalCost = (holding.shares * holding.average_cost) + (shares * price);
                newAverageCost = totalCost / newShares;
            } else {
                newShares = holding.shares - shares;
                newAverageCost = holding.average_cost; // Keep same average cost for sells
            }

            if (newShares > 0) {
                db.run('UPDATE holdings SET shares = ?, average_cost = ?, current_price = ?, last_updated = CURRENT_TIMESTAMP WHERE user_id = ? AND symbol = ?',
                    [newShares, newAverageCost, price, userId, symbol]
                );
            } else {
                // Remove holding if shares are zero
                db.run('DELETE FROM holdings WHERE user_id = ? AND symbol = ?', [userId, symbol]);
            }
        } else if (type === 'buy') {
            // Create new holding for buy transactions
            db.run('INSERT INTO holdings (user_id, symbol, name, shares, average_cost, current_price) VALUES (?, ?, ?, ?, ?, ?)',
                [userId, symbol, symbol, shares, price, price]
            );
        }
    });
}

// WebSocket connection for real-time updates
io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    socket.on('join_portfolio', (userId) => {
        socket.join(`portfolio_${userId}`);
    });

    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
    });
});

// Serve the frontend
app.get('/', (req, res) => {
    res.sendFile(__dirname + '/public/index.html');
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Something went wrong!' });
});

// Start server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Portfolio Dashboard server running on port ${PORT}`);
    console.log(`Open http://localhost:${PORT} in your browser`);
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('Shutting down gracefully...');
    db.close((err) => {
        if (err) {
            console.error('Error closing database:', err.message);
        }
        server.close(() => {
            console.log('Server closed');
            process.exit(0);
        });
    });
});
