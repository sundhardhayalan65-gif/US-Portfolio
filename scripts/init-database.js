// Database initialization script
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');

const db = new sqlite3.Database('./portfolio.db');

// Sample data for demonstration
const sampleUsers = [
    { email: 'demo@example.com', password: 'demo123', name: 'Demo User' }
];

const sampleHoldings = [
    { user_id: 1, symbol: 'AAPL', name: 'Apple Inc.', shares: 50, average_cost: 165.00, current_price: 178.45 },
    { user_id: 1, symbol: 'GOOGL', name: 'Alphabet Inc.', shares: 20, average_cost: 135.00, current_price: 142.67 },
    { user_id: 1, symbol: 'MSFT', name: 'Microsoft Corp.', shares: 30, average_cost: 395.00, current_price: 412.35 },
    { user_id: 1, symbol: 'AMZN', name: 'Amazon.com Inc.', shares: 25, average_cost: 145.00, current_price: 156.78 },
    { user_id: 1, symbol: 'TSLA', name: 'Tesla Inc.', shares: 15, average_cost: 235.00, current_price: 245.67 }
];

const sampleTransactions = [
    { user_id: 1, symbol: 'AAPL', type: 'buy', shares: 50, price: 165.00, transaction_date: '2024-01-15' },
    { user_id: 1, symbol: 'GOOGL', type: 'buy', shares: 20, price: 135.00, transaction_date: '2024-01-20' },
    { user_id: 1, symbol: 'MSFT', type: 'buy', shares: 30, price: 395.00, transaction_date: '2024-02-01' },
    { user_id: 1, symbol: 'AMZN', type: 'buy', shares: 25, price: 145.00, transaction_date: '2024-02-10' },
    { user_id: 1, symbol: 'TSLA', type: 'buy', shares: 15, price: 235.00, transaction_date: '2024-02-15' }
];

async function initializeDatabase() {
    console.log('Initializing database...');
    
    try {
        // Clear existing data
        await new Promise((resolve, reject) => {
            db.run('DELETE FROM transactions', (err) => err ? reject(err) : resolve());
        });
        
        await new Promise((resolve, reject) => {
            db.run('DELETE FROM holdings', (err) => err ? reject(err) : resolve());
        });
        
        await new Promise((resolve, reject) => {
            db.run('DELETE FROM users', (err) => err ? reject(err) : resolve());
        });
        
        // Insert sample users
        for (const user of sampleUsers) {
            const hashedPassword = await bcrypt.hash(user.password, 10);
            await new Promise((resolve, reject) => {
                db.run('INSERT INTO users (email, password, name) VALUES (?, ?, ?)', 
                    [user.email, hashedPassword, user.name], 
                    function(err) {
                        if (err) reject(err);
                        else resolve();
                    }
                );
            });
        }
        
        // Insert sample holdings
        for (const holding of sampleHoldings) {
            await new Promise((resolve, reject) => {
                db.run('INSERT INTO holdings (user_id, symbol, name, shares, average_cost, current_price) VALUES (?, ?, ?, ?, ?, ?)', 
                    [holding.user_id, holding.symbol, holding.name, holding.shares, holding.average_cost, holding.current_price], 
                    function(err) {
                        if (err) reject(err);
                        else resolve();
                    }
                );
            });
        }
        
        // Insert sample transactions
        for (const transaction of sampleTransactions) {
            await new Promise((resolve, reject) => {
                db.run('INSERT INTO transactions (user_id, symbol, type, shares, price, transaction_date) VALUES (?, ?, ?, ?, ?, ?)', 
                    [transaction.user_id, transaction.symbol, transaction.type, transaction.shares, transaction.price, transaction.transaction_date], 
                    function(err) {
                        if (err) reject(err);
                        else resolve();
                    }
                );
            });
        }
        
        console.log('Database initialized successfully!');
        console.log('Demo user created: demo@example.com / demo123');
        
    } catch (error) {
        console.error('Error initializing database:', error);
    } finally {
        db.close();
    }
}

initializeDatabase();
