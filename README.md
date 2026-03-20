# Portfolio Dashboard

A modern, full-stack portfolio dashboard with real-time data visualization, user authentication, and persistent data storage. Built with Node.js, Express, and modern web technologies.

## 🌟 Features

### 📊 **Dashboard Overview**
- Real-time portfolio value tracking
- Daily gains/losses calculations
- Active holdings count and best performer tracking
- Auto-refreshing data with WebSocket updates

### 📈 **Interactive Charts**
- **Performance Chart**: Line chart showing portfolio value over time
- **Allocation Chart**: Doughnut chart displaying asset allocation by sector
- Multiple time periods (1M, 3M, 6M, 1Y, ALL)
- Built with Chart.js for smooth animations

### 💼 **Portfolio Management**
- User authentication (login/register)
- Personal holdings management
- Real-time price updates
- Search and filter holdings
- Transaction history tracking

### 🔄 **Transaction System**
- Add buy/sell transactions
- Automatic portfolio calculations
- Transaction history with smart date formatting
- Real-time portfolio updates

### 🎨 **Design Features**
- **Dark Mode**: Toggle between light and dark themes
- **Responsive Design**: Optimized for desktop, tablet, and mobile
- **Modern UI**: Clean, professional interface with smooth animations
- **Real-time Updates**: WebSocket-powered live data

## 🛠 Technology Stack

### Backend
- **Node.js** with Express.js
- **SQLite** database for data persistence
- **JWT** authentication
- **Socket.io** for real-time updates
- **Helmet.js** for security
- **Rate limiting** for API protection

### Frontend
- **HTML5** semantic markup
- **CSS3** with modern features and variables
- **JavaScript ES6+** with async/await
- **Chart.js** for data visualization
- **Font Awesome** icons

### Deployment
- **Vercel** ready configuration
- **Heroku** compatible
- **Docker** containerization
- **Environment variable** management

## 🚀 Quick Start

### Local Development

1. **Clone and install:**
   ```bash
   git clone <your-repo>
   cd portfolio-dashboard
   npm install
   ```

2. **Initialize database:**
   ```bash
   npm run init-db
   ```

3. **Start development server:**
   ```bash
   npm start
   ```

4. **Visit:** `http://localhost:3000`

5. **Demo credentials:** demo@example.com / demo123

## 🌐 Deployment Options

### Vercel (Recommended - Free)
1. Push to GitHub
2. Connect to Vercel
3. Set environment variables
4. Auto-deploy

### Heroku
1. Create Heroku app
2. Set environment variables
3. Push to Heroku

### Docker
```bash
docker build -t portfolio-dashboard .
docker run -p 3000:3000 portfolio-dashboard
```

## 📋 Environment Variables

Create `.env` file:
```env
JWT_SECRET=your-super-secret-jwt-key
NODE_ENV=development
PORT=3000
```

For production, see `.env.example` and `DEPLOYMENT.md`.

## 📁 Project Structure

```
portfolio-dashboard/
├── server.js              # Express backend server
├── package.json           # Dependencies and scripts
├── .env.example           # Environment variables template
├── vercel.json           # Vercel deployment config
├── Procfile              # Heroku deployment config
├── Dockerfile            # Docker container config
├── DEPLOYMENT.md         # Detailed deployment guide
├── scripts/
│   └── init-database.js   # Database initialization
└── public/
    ├── index.html          # Frontend application
    ├── styles.css          # Styling
    └── script.js          # Frontend JavaScript
```

## 🔧 API Endpoints

### Authentication
- `POST /api/register` - User registration
- `POST /api/login` - User login

### Portfolio
- `GET /api/holdings` - Get user holdings
- `POST /api/holdings` - Add/update holding
- `GET /api/transactions` - Get transaction history
- `POST /api/transactions` - Add transaction
- `GET /api/portfolio/summary` - Get portfolio statistics

### Market Data
- `GET /api/stock/:symbol` - Get stock price data

## 🎯 Usage Examples

### Add Transaction
```javascript
const transaction = {
    symbol: 'AAPL',
    type: 'buy',
    shares: 10,
    price: 175.20,
    transaction_date: '2024-03-15'
};

fetch('/api/transactions', {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(transaction)
});
```

### Get Portfolio Summary
```javascript
fetch('/api/portfolio/summary', {
    headers: {
        'Authorization': `Bearer ${token}`
    }
})
.then(response => response.json())
.then(data => {
    console.log('Total Value:', data.totalValue);
    console.log('Today\'s Gain:', data.todayChange);
});
```

## 🔒 Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Rate limiting on API endpoints
- SQL injection prevention
- XSS protection with Helmet.js
- CORS configuration

## 📱 Mobile Responsiveness

- Touch-friendly interface
- Responsive grid layouts
- Optimized charts for mobile
- Adaptive navigation

## 🔄 Real-time Features

- Live portfolio updates via WebSocket
- Real-time price updates
- Instant transaction processing
- Live chart updates

## 🧪 Testing

### Run Tests
```bash
npm test
```

### Manual Testing Checklist
- [ ] User registration and login
- [ ] Portfolio creation and management
- [ ] Transaction adding and history
- [ ] Real-time updates
- [ ] Mobile responsiveness
- [ ] Dark mode functionality

## 📊 Monitoring & Analytics

### Production Monitoring
- Error tracking with console logs
- Performance metrics
- Database query monitoring
- WebSocket connection tracking

### Health Check
Access `/health` endpoint for service status.

## 🤝 Contributing

1. Fork the repository
2. Create feature branch
3. Make your changes
4. Add tests if applicable
5. Submit pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For issues and questions:
1. Check the [DEPLOYMENT.md](DEPLOYMENT.md) guide
2. Review existing issues
3. Create new issue with detailed description

---

**Built with ❤️ for modern portfolio management**
