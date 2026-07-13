# Authentication Module - Complete ✅

## Overview
Complete JWT-based authentication system for BRIS Backend API.

## Files Created

### 1. Repository Layer
- **`src/repositories/userRepository.js`**
  - `findByEmail(email)` - Find user by email
  - `findByUsername(username)` - Find user by username
  - `findById(id)` - Find user by ID
  - `create(userData)` - Create new user
  - `update(id, userData)` - Update user
  - `delete(id)` - Delete user
  - `findAll(skip, take)` - Get users with pagination

### 2. Service Layer
- **`src/services/authService.js`**
  - `register(username, email, password, role)` - Register new user
  - `login(email, password)` - Authenticate user
  - `changePassword(userId, oldPassword, newPassword)` - Update password
  - `generateToken(user)` - Create JWT token
  - `validateToken(token)` - Verify JWT token
  - `refreshToken(refreshToken)` - Generate new access token

### 3. Validation Layer
- **`src/validators/authValidator.js`**
  - `registerSchema` - Joi schema for registration
  - `loginSchema` - Joi schema for login
  - `passwordChangeSchema` - Joi schema for password change
  - `updateProfileSchema` - Joi schema for profile update
  - `validate(schema)` - Middleware factory

### 4. Middleware
- **`src/middleware/authMiddleware.js`**
  - `authenticate` - Verify JWT token
  - `authorize(...roles)` - Check user roles
  - `optionalAuth` - Attach user if token present
  - `rateLimitHandler` - Handle rate limit exceeded

### 5. Controller
- **`src/controllers/authController.js`**
  - `register` - POST /api/v1/auth/register
  - `login` - POST /api/v1/auth/login
  - `logout` - POST /api/v1/auth/logout
  - `getProfile` - GET /api/v1/auth/profile
  - `updateProfile` - PUT /api/v1/auth/profile
  - `changePassword` - PUT /api/v1/auth/change-password
  - `refreshToken` - POST /api/v1/auth/refresh
  - `getAllUsers` - GET /api/v1/auth/users (Admin)
  - `deleteUser` - DELETE /api/v1/auth/users/:id (Admin)

### 6. Routes
- **`src/routes/authRoutes.js`**
  - Public routes: register, login, refresh
  - Protected routes: logout, profile, change-password
  - Admin routes: users CRUD
  - Rate limiting on login (5 attempts per 15 minutes)

### 7. Configuration
- **`src/config/database.js`** - Prisma Client singleton
- **`src/app.js`** - Updated with auth routes mounted

## API Endpoints

### Public Endpoints
```
POST /api/v1/auth/register
POST /api/v1/auth/login
POST /api/v1/auth/refresh
```

### Protected Endpoints (Require JWT)
```
POST /api/v1/auth/logout
GET /api/v1/auth/profile
PUT /api/v1/auth/profile
PUT /api/v1/auth/change-password
```

### Admin Endpoints
```
GET /api/v1/auth/users
DELETE /api/v1/auth/users/:id
```

## Security Features

✅ **Password Hashing**
- Algorithm: bcryptjs
- Cost factor: 10 rounds
- Secure password storage

✅ **JWT Tokens**
- Access token: 7 days expiration
- Issuer: bris-api
- Signed with secret from environment
- Bearer token authentication

✅ **Rate Limiting**
- Login endpoint: 5 attempts per 15 minutes
- Prevents brute force attacks

✅ **Input Validation**
- Joi schemas for all endpoints
- Email format validation
- Password strength requirements
- Username constraints

✅ **Authorization**
- Role-based access control (RBAC)
- Admin-only endpoints
- User isolation

✅ **Logging**
- Winston logger for all auth events
- Login attempts
- Registration events
- Profile changes
- Unauthorized access attempts

## Response Format

### Success Response
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "uuid",
      "username": "john",
      "email": "john@example.com",
      "role": "user"
    },
    "token": "jwt_token_here"
  }
}
```

### Error Response
```json
{
  "success": false,
  "error": {
    "message": "Invalid email or password",
    "statusCode": 401
  }
}
```

### Validation Error Response
```json
{
  "success": false,
  "error": {
    "message": "Validation failed",
    "details": [
      {
        "field": "email",
        "message": "Invalid email format"
      }
    ]
  }
}
```

## Usage Examples

### Register User
```bash
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "john",
    "email": "john@example.com",
    "password": "password123",
    "role": "user"
  }'
```

### Login
```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "password123"
  }'
```

### Get Profile (with JWT)
```bash
curl -X GET http://localhost:3000/api/v1/auth/profile \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Change Password
```bash
curl -X PUT http://localhost:3000/api/v1/auth/change-password \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "currentPassword": "password123",
    "newPassword": "newpassword456"
  }'
```

## Environment Variables

Required in `.env`:
```env
# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=7d
JWT_REFRESH_EXPIRES_IN=30d

# Security
BCRYPT_ROUNDS=10

# Server
PORT=3000
NODE_ENV=development

# CORS
FRONTEND_URL=http://localhost:5173
```

## Testing Checklist

- [ ] Register new user
- [ ] Login with valid credentials
- [ ] Login with invalid credentials (should fail)
- [ ] Rate limiting on login (5+ attempts)
- [ ] Get profile with valid token
- [ ] Get profile with invalid token (should fail)
- [ ] Update profile
- [ ] Change password
- [ ] Admin can list users
- [ ] Non-admin cannot access admin endpoints
- [ ] Delete user (admin only)

## Next Steps

1. ✅ Authentication module complete
2. ⏭️ Route Management Module
3. ⏭️ Station Management Module
4. ⏭️ Display Configuration Module
5. ⏭️ Slogan Management Module
6. ⏭️ Group Management Module

## Dependencies Used

- `bcryptjs` - Password hashing
- `jsonwebtoken` - JWT token generation/verification
- `joi` - Input validation
- `express-rate-limit` - Rate limiting
- `winston` - Logging
- `@prisma/client` - Database operations

---

**Status:** ✅ Complete  
**Date:** May 26, 2026  
**Version:** 1.0.0