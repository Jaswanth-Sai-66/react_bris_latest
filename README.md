# BRIS - Bus Route Information System (Modern Version)

A modern web-based Bus Route Information System migrated from legacy .NET WinForms to React + Node.js + PostgreSQL.

## 🚀 Technology Stack

### Frontend
- **React 18+** with JavaScript (ES6+)
- **Vite** - Next generation frontend tooling
- **Ant Design** or **Material-UI** - Component library
- **React Router** - Navigation
- **Axios** - HTTP client
- **React Query** - Data fetching and caching
- **React Hook Form** + **Yup** - Forms and validation
- **i18next** - Internationalization (English + 2 regional languages)

### Backend
- **Node.js 18+** with JavaScript (ES6+)
- **Express.js** - Web framework
- **Prisma ORM** - Database ORM for PostgreSQL
- **PostgreSQL 14+** - Database
- **JWT** - Authentication
- **Winston** - Logging
- **Helmet** - Security headers
- **Joi/Yup** - Validation

### DevOps
- **Docker** & **docker-compose** - Containerization
- **PM2** - Process manager
- **GitHub Actions** - CI/CD

## 📁 Project Structure

```
bris_modern/
├── backend/                    # Node.js Backend
│   ├── src/
│   │   ├── routes/            # Express routes
│   │   ├── controllers/       # Request handlers
│   │   ├── services/          # Business logic
│   │   ├── repositories/      # Database access
│   │   ├── models/            # JavaScript models
│   │   ├── middleware/        # Express middleware
│   │   ├── utils/             # Utilities & helpers
│   │   ├── config/            # Configuration
│   │   ├── prisma/            # Prisma schema & migrations
│   │   └── hardware/          # Hardware integration
│   ├── package.json
│   ├── .env.example
│   └── prisma/
│       └── schema.prisma
│
├── frontend/                   # React Frontend
│   ├── public/
│   ├── src/
│   │   ├── components/        # Reusable components
│   │   ├── pages/             # Page components
│   │   ├── services/          # API services
│   │   ├── hooks/             # Custom hooks
│   │   ├── context/           # React context
│   │   ├── routes/            # Router config
│   │   └── utils/             # Utilities
│   ├── package.json
│   └── vite.config.js
│
├── database/
│   ├── postgresql_schema.sql  # PostgreSQL schema
│   └── migrations/            # Database migrations
│
├── docs/
│   ├── API.md                 # API documentation
│   └── ARCHITECTURE.md        # Architecture docs
│
└── scripts/
    ├── migrate-data.js        # Data migration scripts
    └── seed-database.js       # Database seeding
```

## 🛠️ Prerequisites

- **Node.js** >= 18.x
- **PostgreSQL** >= 14.x
- **npm** or **yarn**
- **Git**

## 📦 Installation

### 1. Clone the Repository

```bash
cd bris_modern
```

### 2. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Edit .env and configure your database connection
# DATABASE_URL="postgresql://user:password@localhost:5432/bris_db"

# Generate Prisma client
npm run prisma:generate

# Run database migrations
npm run prisma:migrate

# (Optional) Seed database with initial data
npm run prisma:seed
```

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Copy environment file if exists
cp .env.example .env
```

### 4. Database Setup

```bash
# Create PostgreSQL database
createdb bris_db

# Or run the schema file directly
psql -U username -d bris_db -f ../database/postgresql_schema.sql
```

## 🚀 Running the Application

### Backend

```bash
cd backend

# Development mode with hot reload
npm run dev

# Production mode
npm start
```

The backend server will start on `http://localhost:3000`

### Frontend

```bash
cd frontend

# Development mode
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

The frontend will start on `http://localhost:5173`

## 🧪 Testing

```bash
# Backend tests
cd backend
npm test

# Frontend tests
cd frontend
npm test
```

## 📚 API Documentation

### Base URL
```
Development: http://localhost:3000/api/v1
Production: https://your-api-domain.com/api/v1
```

### Health Check
```bash
GET /health
```

### Authentication Endpoints
```
POST   /api/v1/auth/register
POST   /api/v1/auth/login
POST   /api/v1/auth/logout
POST   /api/v1/auth/refresh
```

### Route Management
```
GET    /api/v1/routes           # Get all routes
GET    /api/v1/routes/:id       # Get route by ID
POST   /api/v1/routes           # Create new route
PUT    /api/v1/routes/:id       # Update route
DELETE /api/v1/routes/:id       # Delete route
```

### Station Management
```
GET    /api/v1/stations         # Get all stations
GET    /api/v1/stations/:id     # Get station by ID
POST   /api/v1/stations         # Create new station
PUT    /api/v1/stations/:id     # Update station
DELETE /api/v1/stations/:id     # Delete station
```

### Display Configuration
```
GET    /api/v1/displays/front   # Get front display config
GET    /api/v1/displays/rear    # Get rear display config
GET    /api/v1/displays/side    # Get side display config
PUT    /api/v1/displays/:type   # Update display config
```

### Slogan Management
```
GET    /api/v1/slogans          # Get all slogans
POST   /api/v1/slogans          # Create new slogan
PUT    /api/v1/slogans/:id      # Update slogan
DELETE /api/v1/slogans/:id      # Delete slogan
```

For complete API documentation, see [docs/API.md](docs/API.md)

## 🔧 Configuration

### Environment Variables

#### Backend (.env)
```env
# Server
PORT=3000
NODE_ENV=development

# Database
DATABASE_URL="postgresql://user:password@localhost:5432/bris_db"

# JWT
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=7d
JWT_REFRESH_EXPIRES_IN=30d

# CORS
FRONTEND_URL="http://localhost:5173"

# Logging
LOG_LEVEL=debug
```

#### Frontend (.env)
```env
VITE_API_BASE_URL=http://localhost:3000/api/v1
VITE_APP_NAME=BRIS
```

## 📊 Database Schema

The application uses the following main tables:

- **users** - User authentication and authorization
- **tbl_routedetails** - Bus route information
- **tbl_stationdetails** - Bus stops/stations
- **tbl_busstoplatlong** - GPS coordinates
- **tbl_frontdisplayboarddetails** - Front display configuration
- **tbl_reardisplayboarddetails** - Rear display configuration
- **tbl_sidedisplayboarddetails** - Side display configuration
- **tbl_internaldisplayboarddetails** - Internal display configuration
- **tbl_slogandetails** - Multi-language slogans
- **tbl_groupdetails** - Route groups
- **tbl_gpsdatainfo** - GPS distance data

For complete schema, see [database/postgresql_schema.sql](database/postgresql_schema.sql)

## 🔄 Migration from Legacy .NET

This project is a migration from a legacy .NET WinForms application. Key changes:

### Architecture Changes
- **WinForms** → **React** (Web-based UI)
- **.NET Framework** → **Node.js/Express** (JavaScript backend)
- **MySQL** → **PostgreSQL** (Database)
- **File-based storage** → **Database storage**
- **Desktop app** → **Web application**

### New Features
- ✅ User authentication and authorization
- ✅ RESTful API architecture
- ✅ Responsive web design
- ✅ Multi-language support (English + 2 regional)
- ✅ Real-time updates
- ✅ Modern UI/UX

### Maintained Features
- ✅ Route management
- ✅ Display board configuration
- ✅ Multi-language slogans
- ✅ GPS distance tracking
- ✅ Group management

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 Development Guidelines

### Code Style
- Use ES6+ JavaScript features
- Follow Airbnb JavaScript Style Guide
- Use JSDoc for documentation
- Write meaningful commit messages

### Git Workflow
- `main` - Production-ready code
- `develop` - Development branch
- `feature/*` - Feature branches
- `bugfix/*` - Bug fix branches

## 🐛 Troubleshooting

### Common Issues

**Database Connection Error**
```bash
# Check PostgreSQL is running
pg_isready

# Verify DATABASE_URL in .env
# Ensure database exists
createdb bris_db
```

**Prisma Client Errors**
```bash
# Regenerate Prisma client
npm run prisma:generate

# Reset database (CAUTION: destroys all data)
npx prisma migrate reset
```

**Port Already in Use**
```bash
# Change PORT in .env
PORT=3001
```

## 📄 License

This project is licensed under the ISC License.

## 👥 Authors

- Migration Team

## 🙏 Acknowledgments

- Original BRIS system by SUMITH ELECTRONICS PRIVATE LIMITED
- All contributors to this migration project

## 📞 Support

For support, email support@bris-system.com or open an issue in the repository.

---

**Version:** 1.0.0  
**Last Updated:** May 26, 2026