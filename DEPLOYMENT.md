# Portfolio Dashboard Deployment Guide

This guide covers multiple deployment options for your Portfolio Dashboard application.

## 🚀 Quick Deployment Options

### 1. Vercel (Recommended for Free Hosting)

**Prerequisites:**
- GitHub account
- Vercel account

**Steps:**
1. Push your code to GitHub
2. Connect your GitHub repository to Vercel
3. Set environment variables in Vercel dashboard:
   - `JWT_SECRET`: Generate a strong secret key
   - `NODE_ENV`: `production`
4. Deploy automatically

**Environment Variables Setup:**
```bash
# Generate a secure JWT secret
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### 2. Heroku

**Prerequisites:**
- Heroku account
- Heroku CLI

**Steps:**
1. Login to Heroku:
   ```bash
   heroku login
   ```

2. Create app:
   ```bash
   heroku create your-portfolio-app
   ```

3. Set environment variables:
   ```bash
   heroku config:set JWT_SECRET=your-secret-key
   heroku config:set NODE_ENV=production
   ```

4. Deploy:
   ```bash
   git push heroku main
   ```

### 3. Railway

**Prerequisites:**
- Railway account
- GitHub repository

**Steps:**
1. Connect GitHub to Railway
2. Select your repository
3. Set environment variables in Railway dashboard
4. Deploy automatically

### 4. DigitalOcean App Platform

**Prerequisites:**
- DigitalOcean account
- GitHub repository

**Steps:**
1. Create new app in DigitalOcean dashboard
2. Connect GitHub repository
3. Set build command: `npm install`
4. Set run command: `npm start`
5. Configure environment variables

## 🐳 Docker Deployment

### Build and Run Locally
```bash
# Build image
docker build -t portfolio-dashboard .

# Run container
docker run -p 3000:3000 -e JWT_SECRET=your-secret-key portfolio-dashboard
```

### Docker Compose
Create `docker-compose.yml`:
```yaml
version: '3.8'
services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - JWT_SECRET=your-secret-key
      - NODE_ENV=production
    volumes:
      - ./data:/app/data
```

Run:
```bash
docker-compose up -d
```

## 🔧 Environment Variables

### Required Variables
- `JWT_SECRET`: Secret key for JWT authentication
- `NODE_ENV`: Set to `production` for production
- `PORT`: Server port (default: 3000)

### Security Notes
1. **Never commit `.env` file** to version control
2. **Use strong JWT secrets** (at least 64 characters)
3. **Set NODE_ENV=production** in production
4. **Use HTTPS** in production

## 📋 Pre-Deployment Checklist

### Security
- [ ] Generate strong JWT secret
- [ ] Set NODE_ENV=production
- [ ] Remove any debug code
- [ ] Enable HTTPS

### Database
- [ ] Initialize production database
- [ ] Set up database backups
- [ ] Test database migrations

### Performance
- [ ] Enable compression
- [ ] Set up caching headers
- [ ] Monitor resource usage

### Monitoring
- [ ] Set up error monitoring
- [ ] Configure logging
- [ ] Set up uptime monitoring

## 🌐 Domain Configuration

### Custom Domain with Vercel
1. Go to Vercel dashboard
2. Select your project
3. Go to Settings → Domains
4. Add your custom domain
5. Update DNS records as instructed

### Custom Domain with Heroku
```bash
# Add custom domain
heroku domains:add yourdomain.com

# Configure DNS
# CNAME record: yourdomain.com -> your-app.herokuapp.com
```

## 🔍 Post-Deployment Testing

### Essential Tests
1. **User Registration/Login**
2. **Portfolio Creation**
3. **Transaction Adding**
4. **Real-time Updates**
5. **Mobile Responsiveness**
6. **Error Handling**

### Load Testing
```bash
# Install artillery for load testing
npm install -g artillery

# Create test config
artillery run load-test.yml
```

## 📊 Monitoring and Analytics

### Recommended Tools
- **Error Monitoring**: Sentry
- **Performance**: Vercel Analytics / New Relic
- **Uptime**: Uptime Robot
- **Logging**: Winston / Papertrail

### Health Check Endpoint
Add to `server.js`:
```javascript
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});
```

## 🔄 Continuous Deployment

### GitHub Actions
Create `.github/workflows/deploy.yml`:
```yaml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Deploy to Vercel
        uses: amondnet/vercel-action@v20
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.ORG_ID }}
          vercel-project-id: ${{ secrets.PROJECT_ID }}
```

## 🆘 Troubleshooting

### Common Issues

**Database Connection Error**
- Check file permissions
- Ensure database path is correct
- Verify SQLite3 installation

**JWT Authentication Issues**
- Verify JWT_SECRET is set
- Check token expiration
- Ensure proper header format

**WebSocket Connection Issues**
- Check CORS settings
- Verify Socket.io configuration
- Ensure proper port access

**Deployment Failures**
- Check build logs
- Verify all dependencies
- Ensure proper start script

### Debug Mode
Add to production debugging:
```javascript
if (process.env.NODE_ENV === 'development') {
    app.use((req, res, next) => {
        console.log(`${req.method} ${req.path}`);
        next();
    });
}
```

## 📞 Support

For deployment issues:
1. Check platform-specific documentation
2. Review error logs
3. Test in local environment first
4. Contact platform support if needed

---

**Your Portfolio Dashboard is now ready for production deployment!** 🎉
