# BRIS Modern Application - Setup Guide

## Prerequisites
- PostgreSQL 14+ installed
- Node.js 18+ installed
- npm or yarn package manager

---

## PHASE 1: Database Setup & Backend Configuration

### Step 1: Configure Database Connection

1. Open `backend\.env` file in a text editor
2. Update the `DATABASE_URL` with your PostgreSQL credentials:

```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/bris_db"
```

**Replace `YOUR_PASSWORD` with your actual PostgreSQL password.**

> **Default PostgreSQL credentials:**
> - Username: `postgres`
> - Host: `localhost`
> - Port: `5432`
> - Database: `bris_db` (will be created)

### Step 2: Create PostgreSQL Database

Open **Command Prompt** or **PowerShell** and run:

```bash
# Option 1: Using createdb (recommended)
createdb -U postgres bris_db

# Option 2: Using psql
psql -U postgres -c "CREATE DATABASE bris_db;"
```

If prompted for password, enter your PostgreSQL password.

### Step 3: Run Prisma Migrations

Open **Command Prompt** in the backend directory:

```bash
cd D:\Jaswanth\bris_version_2.0\work\bris_modern\backend
```

Run the following commands:

```bash
# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma migrate dev --name init
```

This will:
- Create all database tables
- Set up indexes and relationships
- Generate the Prisma client

### Step 4: Start Backend Server

```bash
# Still in backend directory
npm run dev
```

You should see:
```
Server running on port 3000
Environment: development
Database connected successfully
```

The backend is now running at: **http://localhost:3000**

### Step 5: Test Backend API

**Option 1: Using Command Prompt**

```bash
# Test health endpoint
curl http://localhost:3000/health

# Register first admin user
curl -X POST http://localhost:3000/api/v1/auth/register ^
  -H "Content-Type: application/json" ^
  -d "{\"username\":\"admin\",\"email\":\"admin@bris.com\",\"password\":\"admin123\",\"role\":\"admin\"}"

# Login and get JWT token
curl -X POST http://localhost:3000/api/v1/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\"email\":\"admin@bris.com\",\"password\":\"admin123\"}"
```

**Option 2: Using Postman**

1. **Health Check:**
   - Method: GET
   - URL: http://localhost:3000/health
   - Expected: `{"status": "OK", ...}`

2. **Register User:**
   - Method: POST
   - URL: http://localhost:3000/api/v1/auth/register
   - Headers: Content-Type: application/json
   - Body (raw JSON):
   ```json
   {
     "username": "admin",
     "email": "admin@bris.com",
     "password": "admin123",
     "role": "admin"
   }
   ```

3. **Login:**
   - Method: POST
   - URL: http://localhost:3000/api/v1/auth/login
   - Headers: Content-Type: application/json
   - Body (raw JSON):
   ```json
   {
     "email": "admin@bris.com",
     "password": "admin123"
   }
   ```
   - Response will include `token` and `refreshToken`

---

## PHASE 2: Frontend Setup

### Step 1: Configure Frontend Environment

The frontend `.env` file is already created with default values:
```env
VITE_API_BASE_URL=http://localhost:3000/api/v1
```

This is correct for development.

### Step 2: Start Frontend Development Server

Open a **new Command Prompt** window:

```bash
cd D:\Jaswanth\bris_version_2.0\work\bris_modern\frontend
npm run dev
```

You should see:
```
  VITE v5.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

### Step 3: Access the Application

Open your browser and navigate to: **http://localhost:5173**

You should see the login page.

---

## Default Login Credentials

After running the registration in Step 5 above:

- **Email:** admin@bris.com
- **Password:** admin123
- **Username:** admin
- **Role:** admin

---

## Troubleshooting

### Database Connection Errors

**Error:** `Can't connect to PostgreSQL server`

**Solutions:**
1. Verify PostgreSQL is running:
   ```bash
   # Windows Services
   services.msc
   # Look for "postgresql" service
   ```

2. Check credentials in `backend\.env`
3. Verify database exists:
   ```bash
   psql -U postgres -l
   # Should see bris_db in the list
   ```

### Prisma Errors

**Error:** `Prisma Client could not be generated`

**Solution:**
```bash
cd backend
npx prisma generate --force
```

### Port Already in Use

**Error:** `Port 3000 is already in use`

**Solution:**
1. Find and kill the process:
   ```bash
   netstat -ano | findstr :3000
   taskkill /PID <PID> /F
   ```
2. Or change port in `backend\.env`:
   ```env
   PORT=3001
   ```

---

## Next Steps After Setup

1. ✅ Backend running on http://localhost:3000
2. ✅ Frontend running on http://localhost:5173
3. ✅ Database connected and migrated
4. ⏭️ Login with admin credentials
5. ⏭️ Start managing routes, stations, displays, etc.

---

## API Documentation

Base URL: `http://localhost:3000/api/v1`

### Authentication Endpoints
- `POST /auth/register` - Register new user
- `POST /auth/login` - Login user
- `POST /auth/refresh` - Refresh JWT token
- `POST /auth/logout` - Logout user

### Protected Endpoints (require JWT token in Authorization header)
- `GET /routes` - Get all routes
- `POST /routes` - Create route
- `PUT /routes/:id` - Update route
- `DELETE /routes/:id` - Delete route
- `GET /stations` - Get all stations
- `POST /stations` - Create station
- ... (similar for displays, slogans, groups)

### Authorization Header Format
```
Authorization: Bearer YOUR_JWT_TOKEN_HERE
```

---

**Setup Complete! 🎉**

For detailed API documentation, see `backend/docs/API.md`
For frontend usage, see `frontend/README.md`