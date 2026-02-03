# Railway Deployment Guide for FIND FIND Backend

## Prerequisites
1. GitHub account
2. Railway account (sign up at https://railway.app)

## Deployment Steps

### 1. Push Code to GitHub
```bash
cd backend
git init
git add .
git commit -m "Initial backend commit"
git branch -M main
git remote add origin YOUR_GITHUB_REPO_URL
git push -u origin main
```

### 2. Deploy on Railway

1. Go to https://railway.app
2. Click "Start a New Project"
3. Select "Deploy from GitHub repo"
4. Choose your repository
5. Railway will auto-detect it's a Node.js project

### 3. Add MySQL Database

1. In your Railway project, click "New"
2. Select "Database" → "Add MySQL"
3. Railway will create a MySQL instance

### 4. Configure Environment Variables

Click on your backend service → "Variables" tab, add:

```
PORT=3001
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# Railway will provide these automatically from MySQL service:
MYSQL_HOST=${{MySQL.MYSQL_HOST}}
MYSQL_PORT=${{MySQL.MYSQL_PORT}}
MYSQL_USER=${{MySQL.MYSQL_USER}}
MYSQL_PASSWORD=${{MySQL.MYSQL_PASSWORD}}
MYSQL_DATABASE=${{MySQL.MYSQL_DATABASE}}

# Or use the connection URL:
DATABASE_URL=${{MySQL.DATABASE_URL}}
```

### 5. Update Database Config

Your `backend/config/db.js` should use Railway's environment variables:

```javascript
const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
    host: process.env.MYSQL_HOST || process.env.DB_HOST || 'localhost',
    user: process.env.MYSQL_USER || process.env.DB_USER || 'root',
    password: process.env.MYSQL_PASSWORD || process.env.DB_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || process.env.DB_NAME || 'booking_restaurant',
    port: process.env.MYSQL_PORT || process.env.DB_PORT || 3306,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

module.exports = pool;
```

### 6. Initialize Database

After deployment, you need to create tables. You can:

**Option A: Use Railway's MySQL Console**
1. Click on MySQL service
2. Go to "Data" tab
3. Run your SQL schema

**Option B: Create an init endpoint (temporary)**
Add to `server.js`:
```javascript
app.get('/api/init-db', async (req, res) => {
    // Add your CREATE TABLE queries here
    // Remove this endpoint after first run!
});
```

### 7. Get Your Backend URL

After deployment, Railway will provide a URL like:
`https://your-app-name.up.railway.app`

### 8. Update Frontend API URL

Update `frontend/src/services/api.js`:
```javascript
const API_URL = Platform.select({
    android: 'https://your-app-name.up.railway.app/api',
    ios: 'https://your-app-name.up.railway.app/api',
    web: 'https://your-app-name.up.railway.app/api',
    default: 'https://your-app-name.up.railway.app/api',
});
```

## Important Notes

- Railway free tier includes 500 hours/month
- Database storage is limited on free tier
- For production, consider upgrading to paid plan
- Set up proper CORS settings for your domain
- Use strong JWT_SECRET in production
- Consider using cloud storage (AWS S3, Cloudinary) for uploaded images

## Troubleshooting

- Check Railway logs if deployment fails
- Ensure all environment variables are set
- Verify database connection
- Test endpoints using Railway's domain
