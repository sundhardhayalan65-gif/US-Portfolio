// Portfolio Dashboard JavaScript with API Integration

// Global variables
let currentUser = null;
let authToken = null;
let holdingsData = [];
let transactionsData = [];

// API Base URL
const API_BASE = window.location.origin + '/api';

// Initialize the dashboard
document.addEventListener('DOMContentLoaded', function() {
    initializeTheme();
    checkAuthStatus();
    setupEventListeners();
});

// Authentication
function checkAuthStatus() {
    authToken = localStorage.getItem('authToken');
    if (authToken) {
        loadDashboard();
    } else {
        showAuthModal();
    }
}

function showAuthModal() {
    const authModal = `
        <div class="auth-modal" id="authModal">
            <div class="auth-content">
                <h2>Portfolio Dashboard</h2>
                <div class="auth-tabs">
                    <button class="auth-tab active" onclick="showLoginTab()">Login</button>
                    <button class="auth-tab" onclick="showRegisterTab()">Register</button>
                </div>
                
                <form id="loginForm" class="auth-form">
                    <div class="form-group">
                        <label for="loginEmail">Email</label>
                        <input type="email" id="loginEmail" required>
                    </div>
                    <div class="form-group">
                        <label for="loginPassword">Password</label>
                        <input type="password" id="loginPassword" required>
                    </div>
                    <button type="submit" class="btn-primary full-width">Login</button>
                </form>
                
                <form id="registerForm" class="auth-form" style="display: none;">
                    <div class="form-group">
                        <label for="registerName">Name</label>
                        <input type="text" id="registerName" required>
                    </div>
                    <div class="form-group">
                        <label for="registerEmail">Email</label>
                        <input type="email" id="registerEmail" required>
                    </div>
                    <div class="form-group">
                        <label for="registerPassword">Password</label>
                        <input type="password" id="registerPassword" required>
                    </div>
                    <button type="submit" class="btn-primary full-width">Register</button>
                </form>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', authModal);
    setupAuthForms();
}

function showLoginTab() {
    document.getElementById('loginForm').style.display = 'block';
    document.getElementById('registerForm').style.display = 'none';
    document.querySelectorAll('.auth-tab')[0].classList.add('active');
    document.querySelectorAll('.auth-tab')[1].classList.remove('active');
}

function showRegisterTab() {
    document.getElementById('loginForm').style.display = 'none';
    document.getElementById('registerForm').style.display = 'block';
    document.querySelectorAll('.auth-tab')[0].classList.remove('active');
    document.querySelectorAll('.auth-tab')[1].classList.add('active');
}

function setupAuthForms() {
    document.getElementById('loginForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;
        
        try {
            const response = await fetch(`${API_BASE}/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            
            const data = await response.json();
            if (response.ok) {
                authToken = data.token;
                currentUser = data.user;
                localStorage.setItem('authToken', authToken);
                document.getElementById('authModal').remove();
                loadDashboard();
            } else {
                showNotification(data.error || 'Login failed');
            }
        } catch (error) {
            showNotification('Network error');
        }
    });
    
    document.getElementById('registerForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('registerName').value;
        const email = document.getElementById('registerEmail').value;
        const password = document.getElementById('registerPassword').value;
        
        try {
            const response = await fetch(`${API_BASE}/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, password })
            });
            
            const data = await response.json();
            if (response.ok) {
                authToken = data.token;
                currentUser = data.user;
                localStorage.setItem('authToken', authToken);
                document.getElementById('authModal').remove();
                loadDashboard();
            } else {
                showNotification(data.error || 'Registration failed');
            }
        } catch (error) {
            showNotification('Network error');
        }
    });
}

// Load dashboard data
async function loadDashboard() {
    try {
        await Promise.all([
            loadHoldings(),
            loadTransactions(),
            loadPortfolioSummary()
        ]);
        
        renderHoldingsTable();
        renderTransactions();
        updateOverviewStats();
        initializeCharts();
        setupRealtimeUpdates();
    } catch (error) {
        console.error('Error loading dashboard:', error);
        showNotification('Error loading data');
    }
}

// API Functions
async function loadHoldings() {
    const response = await fetch(`${API_BASE}/holdings`, {
        headers: { 'Authorization': `Bearer ${authToken}` }
    });
    
    if (response.ok) {
        holdingsData = await response.json();
        // Get current prices for each holding
        for (let holding of holdingsData) {
            const priceData = await getStockPrice(holding.symbol);
            holding.current_price = priceData.price;
            holding.change = priceData.change;
            holding.changePercent = priceData.changePercent;
        }
    }
}

async function loadTransactions() {
    const response = await fetch(`${API_BASE}/transactions`, {
        headers: { 'Authorization': `Bearer ${authToken}` }
    });
    
    if (response.ok) {
        transactionsData = await response.json();
    }
}

async function loadPortfolioSummary() {
    const response = await fetch(`${API_BASE}/portfolio/summary`, {
        headers: { 'Authorization': `Bearer ${authToken}` }
    });
    
    if (response.ok) {
        const summary = await response.json();
        // Update overview stats with real data
        document.getElementById('totalValue').textContent = 
            '$' + summary.totalValue.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 });
        document.getElementById('todayGain').textContent = 
            (summary.todayChange >= 0 ? '+' : '') + '$' + summary.todayChange.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 });
        document.getElementById('totalHoldings').textContent = summary.holdingsCount;
        document.getElementById('bestPerformer').textContent = summary.bestPerformer ? summary.bestPerformer.symbol : 'N/A';
    }
}

async function getStockPrice(symbol) {
    const response = await fetch(`${API_BASE}/stock/${symbol}`);
    if (response.ok) {
        return await response.json();
    }
    return { price: 0, change: 0, changePercent: 0 };
}

async function addTransaction(transaction) {
    const response = await fetch(`${API_BASE}/transactions`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify(transaction)
    });
    
    if (response.ok) {
        await loadTransactions();
        await loadHoldings();
        await loadPortfolioSummary();
        renderTransactions();
        renderHoldingsTable();
        updateOverviewStats();
        return true;
    }
    return false;
}

// Theme management
function initializeTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeIcon(newTheme);
}

function updateThemeIcon(theme) {
    const themeIcon = document.querySelector('#themeToggle i');
    themeIcon.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
}

// Render holdings table
function renderHoldingsTable(filteredData = null) {
    const tbody = document.getElementById('holdingsTableBody');
    const data = filteredData || holdingsData;
    
    tbody.innerHTML = data.map(holding => `
        <tr>
            <td class="symbol-cell">${holding.symbol}</td>
            <td>${holding.name}</td>
            <td>${holding.shares}</td>
            <td>$${holding.price.toFixed(2)}</td>
            <td>$${(holding.shares * holding.price).toFixed(2)}</td>
            <td class="${holding.change >= 0 ? 'change-positive' : 'change-negative'}">
                ${holding.change >= 0 ? '+' : ''}${holding.change.toFixed(2)}
            </td>
            <td class="${holding.changePercent >= 0 ? 'change-positive' : 'change-negative'}">
                ${holding.changePercent >= 0 ? '+' : ''}${holding.changePercent.toFixed(2)}%
            </td>
            <td>
                <button class="btn-secondary" onclick="viewHoldingDetails('${holding.symbol}')">
                    <i class="fas fa-chart-line"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

// Render transactions
function renderTransactions() {
    const transactionsList = document.getElementById('transactionsList');
    
    transactionsList.innerHTML = transactionsData.map(transaction => `
        <div class="transaction-item">
            <div class="transaction-info">
                <div class="transaction-icon ${transaction.type}">
                    ${transaction.type === 'buy' ? 'BUY' : 'SELL'}
                </div>
                <div class="transaction-details">
                    <h4>${transaction.type.toUpperCase()} ${transaction.symbol}</h4>
                    <p>${transaction.shares} shares @ $${transaction.price.toFixed(2)}</p>
                </div>
            </div>
            <div class="transaction-amount">
                <div class="amount ${transaction.type === 'buy' ? 'change-negative' : 'change-positive'}">
                    ${transaction.type === 'buy' ? '-' : '+'}$${transaction.amount.toFixed(2)}
                </div>
                <div class="date">${formatDate(transaction.date)}</div>
            </div>
        </div>
    `).join('');
}

// Initialize charts
function initializeCharts() {
    // Performance Chart
    const performanceCtx = document.getElementById('performanceChart').getContext('2d');
    const performanceChart = new Chart(performanceCtx, {
        type: 'line',
        data: {
            labels: generateDateLabels(30),
            datasets: [{
                label: 'Portfolio Value',
                data: generatePerformanceData(30),
                borderColor: '#4f46e5',
                backgroundColor: 'rgba(79, 70, 229, 0.1)',
                borderWidth: 2,
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: false,
                    ticks: {
                        callback: function(value) {
                            return '$' + value.toLocaleString();
                        }
                    }
                }
            }
        }
    });

    // Allocation Chart
    const allocationCtx = document.getElementById('allocationChart').getContext('2d');
    const allocationChart = new Chart(allocationCtx, {
        type: 'doughnut',
        data: {
            labels: ['Technology', 'Healthcare', 'Finance', 'Consumer', 'Energy'],
            datasets: [{
                data: [45, 15, 20, 15, 5],
                backgroundColor: [
                    '#4f46e5',
                    '#10b981',
                    '#f59e0b',
                    '#ef4444',
                    '#8b5cf6'
                ],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });

    // Store chart instances for updates
    window.performanceChart = performanceChart;
    window.allocationChart = allocationChart;
}

// Setup event listeners
function setupEventListeners() {
    // Theme toggle
    document.getElementById('themeToggle').addEventListener('click', toggleTheme);
    
    // Search functionality
    document.getElementById('searchInput').addEventListener('input', function(e) {
        const searchTerm = e.target.value.toLowerCase();
        const filteredData = holdingsData.filter(holding => 
            holding.symbol.toLowerCase().includes(searchTerm) ||
            holding.name.toLowerCase().includes(searchTerm)
        );
        renderHoldingsTable(filteredData);
    });
    
    // Time period buttons
    document.querySelectorAll('.time-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.time-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            updatePerformanceChart(this.dataset.period);
        });
    });
    
    // Modal functionality
    const modal = document.getElementById('transactionModal');
    const addBtn = document.getElementById('addTransactionBtn');
    const closeBtn = document.getElementById('closeModal');
    const cancelBtn = document.getElementById('cancelBtn');
    const form = document.getElementById('transactionForm');
    
    addBtn.addEventListener('click', () => modal.classList.add('active'));
    closeBtn.addEventListener('click', () => modal.classList.remove('active'));
    cancelBtn.addEventListener('click', () => modal.classList.remove('active'));
    
    modal.addEventListener('click', function(e) {
        if (e.target === modal) {
            modal.classList.remove('active');
        }
    });
    
    if (form) {
        form.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const transaction = {
                symbol: document.getElementById('transactionSymbol').value.toUpperCase(),
                type: document.getElementById('transactionType').value,
                shares: parseFloat(document.getElementById('transactionShares').value),
                price: parseFloat(document.getElementById('transactionPrice').value),
                transaction_date: document.getElementById('transactionDate').value
            };
            
            const success = await addTransaction(transaction);
            if (success) {
                modal.classList.remove('active');
                form.reset();
                document.getElementById('transactionDate').valueAsDate = new Date();
                showNotification('Transaction added successfully!');
            } else {
                showNotification('Error adding transaction');
            }
        });
    }
    
    // Set today's date as default
    document.getElementById('transactionDate').valueAsDate = new Date();
}

function updateOverviewStats() {
    // This is now handled by loadPortfolioSummary()
}

// Chart helper functions
function generateDateLabels(days) {
    const labels = [];
    const today = new Date();
    
    for (let i = days - 1; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        labels.push(date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
    }
    
    return labels;
}

function generatePerformanceData(days) {
    const data = [];
    let baseValue = 100000;
    
    for (let i = 0; i < days; i++) {
        const change = (Math.random() - 0.3) * 2000;
        baseValue += change;
        data.push(Math.round(baseValue));
    }
    
    return data;
}

function updatePerformanceChart(period) {
    const days = {
        '1M': 30,
        '3M': 90,
        '6M': 180,
        '1Y': 365,
        'ALL': 730
    };
    
    const selectedDays = days[period] || 30;
    
    window.performanceChart.data.labels = generateDateLabels(selectedDays);
    window.performanceChart.data.datasets[0].data = generatePerformanceData(selectedDays);
    window.performanceChart.update();
}

// Transaction management
async function addTransaction(transaction) {
    const response = await fetch(`${API_BASE}/transactions`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify(transaction)
    });
    
    if (response.ok) {
        await loadTransactions();
        await loadHoldings();
        await loadPortfolioSummary();
        renderTransactions();
        renderHoldingsTable();
        updateOverviewStats();
        return true;
    }
    return false;
}

// Helper functions
function formatDate(dateString) {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    if (date.toDateString() === today.toDateString()) {
        return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
        return 'Yesterday';
    } else {
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
}

function viewHoldingDetails(symbol) {
    const holding = holdingsData.find(h => h.symbol === symbol);
    if (holding) {
        showNotification(`Viewing details for ${holding.symbol}: ${holding.name}`);
    }
}

function showNotification(message) {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: var(--primary-color);
        color: white;
        padding: 1rem 1.5rem;
        border-radius: var(--radius);
        box-shadow: var(--shadow-lg);
        z-index: 2000;
        animation: slideIn 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    // Remove after 3 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// Real-time updates with WebSocket
function setupRealtimeUpdates() {
    const socket = io();
    
    socket.on('connect', () => {
        if (currentUser) {
            socket.emit('join_portfolio', currentUser.id);
        }
    });
    
    socket.on('holding_updated', (data) => {
        if (data.user_id === currentUser.id) {
            loadHoldings();
            renderHoldingsTable();
            updateOverviewStats();
        }
    });
    
    socket.on('transaction_added', (data) => {
        if (data.user_id === currentUser.id) {
            loadTransactions();
            renderTransactions();
        }
    });
}
