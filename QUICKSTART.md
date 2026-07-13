# 🚀 Quick Start Guide - BRIS Modern

Get up and running in 5 minutes!

## Prerequisites

Before you begin, ensure you have:
- ✅ Node.js 18+ installed ([Download](https://nodejs.org/))
- ✅ PostgreSQL 14+ installed ([Download](https://www.postgresql.org/download/))
- ✅ Git installed (optional, for version control)

## Step-by-Step Setup

### Step 1: Navigate to Project
```bash
cd D:\Jaswanth\bris_version_2.0\work\bris_modern
```

### Step 2: Set Up Backend

```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Copy environment template
copy .env.example .env

# Edit .env file with your PostgreSQL credentials
# Notepad .env
```

Update the DATABASE_URL in `.env`:
```env
DATABASE_URL="postgresql://postgres:your_password@localhost:5432/bris_db"
```

### Step 3: Create Database

Open Command Prompt or PowerShell:

```bash
# Create database (Windows with PostgreSQL installed)
createdb -U postgres bris_db

# Or use psql
psql -U postgres -c "CREATE DATABASE bris_db;"
```

**Alternative:** Use pgAdmin
1. Open pgAdmin
2. Right-click on "Databases"
3. Create → Database
4. Name: `bris_db`

### Step 4: Run Database Migrations

```bash
# In backend directory
npm run prisma:generate
npm run prisma:migrate
```

### Step 5: Start Backend Server

```bash
# Development mode with auto-reload
npm run dev
```

You should see:
```
╔════════════════════════════════════════════════╗
║       BRIS Backend API Server                  ║
╠════════════════════════════════════════════════╣
║  Port: 3000                                    ║
║  Environment: development                      ║
║  API Version: v1                               ║
║  Database: PostgreSQL                          ║
╠════════════════════════════════════════════════╣
║  Health Check: /health                         ║
║  API Base: /api/v1                             ║
╚════════════════════════════════════════════════╝
```

### Step 6: Test the API

Open a new terminal and run:

```bash
# Test health endpoint
curl http://localhost:3000/health

# Or open in browser
http://localhost:3000/health
```

Expected response:
```json
{
  "status": "OK",
  "timestamp": "2026-05-26T09:00:00.000Z",
  "uptime": 123.456,
  "environment": "development"
}
```

## ✅ Success!

Your backend is now running! 🎉

## What's Next?

### Option 1: Create Frontend (Recommended)

```bash
# Go back to project root
cd ..

# Navigate to frontend
cd frontend

# Initialize React + Vite project
npm create vite@latest . -- --template react

# Install dependencies
npm install

# Install additional packages
npm install react-router-dom axios @tanstack/react-query ant-design

# Start frontend
npm run dev
```

### Option 2: Create First API Endpoint

See `docs/API.md` for creating your first route.

### Option 3: Explore the Codebase

Key files to check out:
- `backend/src/app.js` - Main application
- `backend/prisma/schema.prisma` - Database models
- `backend/src/utils/constants.js` - Application constants
- `database/postgresql_schema.sql` - Database schema

## Common Issues & Solutions

### Issue: "Cannot connect to database"

**Solution:**
1. Check PostgreSQL is running
2. Verify DATABASE_URL in `.env`
3. Ensure database `bris_db` exists
4. Check username/password are correct

### Issue: "Port 3000 already in use"

**Solution:**
```bash
# Change port in .env
PORT=3001
```

### Issue: "npm install fails"

**Solution:**
```bash
# Clear npm cache
npm cache clean --force

# Delete node_modules and package-lock.json
rmdir /s /q node_modules
del package-lock.json

# Reinstall
npm install
```

### Issue: Prisma errors

**Solution:**
```bash
# Reset and regenerate Prisma client
npx prisma generate
npx prisma migrate dev
```

## Development Workflow

### Running in Development

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 - Frontend (when ready):**
```bash
cd frontend
npm run dev
```

### Building for Production

```bash
# Backend
cd backend
npm run build

# Frontend
cd frontend
npm run build
```

## Project Structure Quick Reference

```
bris_modern/
├── backend/
│   ├── src/
│   │   ├── app.js              # Main entry point ✅
│   │   ├── config/
│   │   │   └── app.js          # Configuration ✅
│   │   ├── middleware/
│   │   │   ├── errorHandler.js # Error handling ✅
│   │   │   └── notFoundHandler.js # 404 handler ✅
│   │   ├── utils/
│   │   │   ├── constants.js    # Constants ✅
│   │   │   └── logger.js       # Logging ✅
│   │   └── prisma/
│   │       └── schema.prisma   # Database schema ✅
│   └── package.json            # Dependencies ✅
│
├── database/
│   └── postgresql_schema.sql   # SQL schema ✅
│
└── docs/
    ├── README.md               # Full documentation ✅
    └── MIGRATION_SUMMARY.md    # Migration progress ✅
```

## Resources

- 📖 [Full Documentation](README.md)
- 🗄️ [Database Schema](database/postgresql_schema.sql)
- 🔧 [Prisma Schema](backend/prisma/schema.prisma)
- 📝 [Migration Summary](docs/MIGRATION_SUMMARY.md)

## Need Help?

- Check the [README.md](README.md) for detailed documentation
- Review [MIGRATION_SUMMARY.md](docs/MIGRATION_SUMMARY.md) for progress
- Open an issue in the repository
- Contact: support@bris-system.com

---

**Happy Coding! 🎊**

Last Updated: May 26, 2026