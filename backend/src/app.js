/**
 * BRIS Backend API
 * Main Application Entry Point
 * Node.js + Express + PostgreSQL
 */

import express from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import winston from 'winston';

// Load environment variables
dotenv.config();

// Import configuration
import { config } from './config/app.js';
import { logger } from './utils/logger.js';

// Import routes
import authRoutes from './routes/authRoutes.js';
import routeRoutes from './routes/routeRoutes.js';
import stationRoutes from './routes/stationRoutes.js';
import displayRoutes from './routes/displayRoutes.js';
import sloganRoutes from './routes/sloganRoutes.js';
import groupRoutes from './routes/groupRoutes.js';
import gpsDataRoutes from './routes/gpsDataRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';
import hardwareRoutes from './routes/hardwareRoutes.js';
import translateRoutes from './routes/translateRoutes.js';
import exportRoutes from './routes/exportRoutes.js';
import voiceRoutes from './routes/voiceRoutes.js';
import packetRoutes from './routes/packetRoutes.js';
import simulationRoutes from './routes/simulationRoutes.js';
import curNxtArrRoutes from './routes/curNxtArrRoutes.js';

// Import middleware
import { errorHandler } from './middleware/errorHandler.js';
import { notFoundHandler } from './middleware/notFoundHandler.js';
import wsManager from './utils/websocketManager.js';

// Import settings service for startup initialization
import settingsService from './services/settingsService.js';

// Create Express application
const app = express();

// ============================================
// MIDDLEWARE
// ============================================

// Security headers
app.use(helmet());

// CORS configuration
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Body parsing middleware
app.use(express.json({ limit: process.env.MAX_FILE_SIZE || '10mb' }));
app.use(express.urlencoded({ extended: true, limit: process.env.MAX_FILE_SIZE || '10mb' }));

// Handle BigInt serialization (Prisma returns BigInt for certain columns)
app.use((req, res, next) => {
  const originalJson = res.json.bind(res);
  res.json = function (body) {
    if (typeof body !== 'undefined') {
      body = JSON.parse(JSON.stringify(body, (key, value) =>
        typeof value === 'bigint' ? value.toString() : value
      ));
    }
    return originalJson(body);
  };
  next();
});

// Request logging middleware
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`, {
    method: req.method,
    path: req.path,
    ip: req.ip,
    userAgent: req.get('user-agent')
  });
  next();
});

// ============================================
// HEALTH CHECK
// ============================================

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// ============================================
// API ROUTES
// ============================================

// API version prefix
const API_PREFIX = `/api/${config.apiVersion}`;

app.get(`${API_PREFIX}/debug-headers`, (req, res) => {
  res.json({
    headers: req.headers,
    authorization: req.headers.authorization || null,
    method: req.method,
    path: req.path
  });
});

// Health check with API prefix
app.get(`${API_PREFIX}/health`, (req, res) => {
  res.status(200).json({
    status: 'OK',
    version: config.apiVersion,
    timestamp: new Date().toISOString()
  });
});

// Register routes
app.use(`${API_PREFIX}/auth`, authRoutes);
app.use(`${API_PREFIX}/routes`, routeRoutes);
app.use(`${API_PREFIX}/stations`, stationRoutes);
app.use(`${API_PREFIX}/displays`, displayRoutes);
app.use(`${API_PREFIX}/slogans`, sloganRoutes);
app.use(`${API_PREFIX}/groups`, groupRoutes);
app.use(`${API_PREFIX}/gps-data`, gpsDataRoutes);
app.use(`${API_PREFIX}/settings`, settingsRoutes);
app.use(`${API_PREFIX}/hardware`, hardwareRoutes);
app.use(`${API_PREFIX}/translate`, translateRoutes);
app.use(`${API_PREFIX}/export`, exportRoutes);
app.use(`${API_PREFIX}/voice-files`, voiceRoutes);
app.use(`${API_PREFIX}/packet`, packetRoutes);

// Simulation routes
app.use(`${API_PREFIX}/simulation`, simulationRoutes);

// CurNxtArrStop - Current/Next/Arriving stop labels
app.use(`${API_PREFIX}/settings/cur-nxt-arr`, curNxtArrRoutes);

// ============================================
// ERROR HANDLING
// ============================================

// 404 handler
app.use(notFoundHandler);

// Global error handler
app.use(errorHandler);

// ============================================
// SERVER STARTUP
// ============================================

const PORT = process.env.PORT || 3000;

// Only start server if this file is run directly
if (process.argv[1] && process.argv[1].includes('app.js')) {
  // Create HTTP server from Express app
  const server = http.createServer(app);
  
  // Initialize WebSocket server
  wsManager.init(server);
  
  server.listen(PORT, () => {
    logger.info(`🚀 BRIS Backend API Server`, {
      port: PORT,
      environment: process.env.NODE_ENV || 'development',
      apiVersion: config.apiVersion,
      database: 'PostgreSQL'
    });

    // Load font configuration from database and cleanup duplicate records
    Promise.all([
      settingsService.loadFontConfigFromDb(),
      settingsService.cleanupDuplicateLanguageRecords(),
    ]).catch(err => {
      logger.error('Failed to initialize settings:', err.message);
    });
    console.log(`
╔════════════════════════════════════════════════╗
║       BRIS Backend API Server                  ║
╠════════════════════════════════════════════════╣
║  Port: ${PORT}                                  ║
║  Environment: ${process.env.NODE_ENV || 'development'}                       ║
║  API Version: ${config.apiVersion}                                  ║
║  Database: PostgreSQL                           ║
║  WebSocket: ws://localhost:${PORT}/ws/simulation  ║
╠════════════════════════════════════════════════╣
║  Health Check: /health                         ║
║  API Base: ${API_PREFIX}                          ║
╚════════════════════════════════════════════════╝
    `);
  });
}

// Export app for testing and deployment
export { app };
export default app;