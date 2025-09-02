# 🚀 Kala Crafts - Cloud Deployment Guide

## 🌟 **Recommended: Railway Deployment (Free Tier)**

### **Step 1: Prepare Your Repository**
1. **Push to GitHub**: Make sure your code is on GitHub
2. **Environment Variables**: Set up the following in Railway

### **Step 2: Railway Setup**
1. **Sign Up**: Go to https://railway.app
2. **Connect GitHub**: Link your GitHub account
3. **New Project**: Click "New Project" → "Deploy from GitHub repo"
4. **Select Repository**: Choose your `kala-crafts-connect` repository

### **Step 3: Add Services**
1. **Backend Service**: 
   - Select `backend` folder
   - Railway will auto-detect Node.js
   
2. **PostgreSQL Database**:
   - Click "New" → "Database" → "PostgreSQL"
   - Railway will provide connection string

3. **Redis (Optional)**:
   - Click "New" → "Database" → "Redis"

### **Step 4: Environment Variables**
Set these in Railway dashboard:

```bash
# Database
DATABASE_URL=postgresql://postgres:password@host:port/railway

# Security
JWT_SECRET=your-super-secret-jwt-key-here
ADMIN_EMAIL=admin@kalacrafts.com
ADMIN_PASSWORD=admin123secure

# Optional Services
REDIS_URL=redis://host:port
NODE_ENV=production
PORT=3001
```

### **Step 5: Deploy**
1. **Auto-Deploy**: Railway will automatically deploy on git push
2. **Custom Domain**: Add your domain in Railway settings
3. **Monitor**: Check logs in Railway dashboard

---

## 🎯 **Alternative: Render Deployment**

### **Step 1: Render Setup**
1. **Sign Up**: Go to https://render.com
2. **Connect GitHub**: Link your repository
3. **New Web Service**: Choose your repository

### **Step 2: Configure Service**
```yaml
# Build Command
npm install

# Start Command
npm start

# Environment
NODE_ENV=production
```

### **Step 3: Add Database**
1. **New PostgreSQL**: Add PostgreSQL service
2. **Internal Database URL**: Use provided connection string

---

## 🔧 **Alternative: Vercel + PlanetScale**

### **Frontend (Vercel)**
1. **Deploy Frontend**: 
   - Go to https://vercel.com
   - Import your repository
   - Set build command: `npm run build`
   - Set output directory: `dist`

### **Database (PlanetScale)**
1. **Sign Up**: Go to https://planetscale.com
2. **Create Database**: Create new MySQL database
3. **Connection String**: Use provided connection string

---

## 📊 **Service Comparison**

| Service | Free Tier | Database | Redis | Auto-Deploy | Custom Domain |
|---------|-----------|----------|-------|-------------|---------------|
| **Railway** | $5/month credit | ✅ PostgreSQL | ✅ | ✅ | ✅ |
| **Render** | 750 hours/month | ✅ PostgreSQL | ✅ | ✅ | ✅ |
| **Vercel** | Unlimited | ❌ | ❌ | ✅ | ✅ |
| **Heroku** | Paid only | ✅ | ✅ | ✅ | ✅ |

---

## 🚀 **Quick Start Commands**

### **Railway CLI (Optional)**
```bash
# Install Railway CLI
npm install -g @railway/cli

# Login
railway login

# Deploy
railway up
```

### **Manual Deployment**
1. **Push to GitHub**
2. **Connect to Railway/Render**
3. **Set Environment Variables**
4. **Deploy**

---

## 🔐 **Security Checklist**

- [ ] Change default admin password
- [ ] Use strong JWT secret
- [ ] Enable HTTPS
- [ ] Set up CORS properly
- [ ] Configure rate limiting
- [ ] Set up monitoring

---

## 📱 **Frontend Deployment**

### **Vercel (Recommended)**
1. **Connect Repository**: Link your GitHub repo
2. **Build Settings**:
   - Framework: Vite
   - Build Command: `npm run build`
   - Output Directory: `dist`
3. **Environment Variables**:
   ```bash
   VITE_API_URL=https://your-backend-url.com/api
   VITE_ADMIN_URL=https://your-backend-url.com/admin
   ```

### **Netlify**
1. **Connect Repository**: Link your GitHub repo
2. **Build Settings**:
   - Build Command: `npm run build`
   - Publish Directory: `dist`

---

## 🎉 **Post-Deployment**

1. **Test All Endpoints**: Verify API is working
2. **Check Admin Panel**: Access `/admin` route
3. **Test Frontend**: Verify all pages load
4. **Monitor Logs**: Check for any errors
5. **Set Up Monitoring**: Use Railway/Render monitoring tools

---

## 🆘 **Troubleshooting**

### **Common Issues**
1. **Build Failures**: Check Node.js version (18+)
2. **Database Connection**: Verify DATABASE_URL
3. **Environment Variables**: Ensure all required vars are set
4. **Port Issues**: Use PORT environment variable

### **Support**
- **Railway**: https://docs.railway.app
- **Render**: https://render.com/docs
- **Vercel**: https://vercel.com/docs

---

## 💡 **Pro Tips**

1. **Use Railway**: Best free tier with database
2. **Environment Variables**: Never commit secrets
3. **Monitoring**: Set up alerts for downtime
4. **Backups**: Enable automatic database backups
5. **CDN**: Use Cloudflare for better performance

---

**Ready to deploy? Choose Railway for the best free experience! 🚀**
