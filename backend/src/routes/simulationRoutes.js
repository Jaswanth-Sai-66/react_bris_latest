/**
 * Simulation Routes
 * LED Display simulation API endpoints
 */

import express from 'express';
import {
  initSimulation,
  getSimulationState,
  startSimulation,
  pauseSimulation,
  resumeSimulation,
  stopSimulation,
  setSimulationSpeed,
  switchLanguage,
  getActiveSessions,
  manualTick,
  getAvailableRoutes,
  getRouteStations,
} from '../controllers/simulationController.js';

const router = express.Router();

// Session management
router.post('/init', initSimulation);
router.get('/sessions', getActiveSessions);

// Route data
router.get('/routes', getAvailableRoutes);
router.get('/routes/:routeName/stations', getRouteStations);

// Session state
router.get('/state/:sessionId', getSimulationState);

// Simulation control
router.post('/:sessionId/start', startSimulation);
router.post('/:sessionId/pause', pauseSimulation);
router.post('/:sessionId/resume', resumeSimulation);
router.post('/:sessionId/stop', stopSimulation);
router.post('/:sessionId/speed', setSimulationSpeed);
router.post('/:sessionId/language', switchLanguage);

// Manual tick (for testing without WebSocket)
router.post('/:sessionId/tick', manualTick);

export default router;