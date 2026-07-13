/**
 * Simulation Controller
 * REST API handlers for LED display simulation
 */

import simulationService from '../services/simulationService.js';
import { logger } from '../utils/logger.js';
import { SIM_STATE, BOARD_TYPE, DISPLAY_MODE } from '../utils/simulationConstants.js';

/**
 * Initialize a simulation session
 * POST /api/v1/simulation/init
 * Body: { routeName, boardType, displayMode? }
 */
export const initSimulation = async (req, res, next) => {
  try {
    const { routeName, boardType, displayMode = DISPLAY_MODE.ROUTE } = req.body;

    if (!routeName) {
      return res.status(400).json({
        success: false,
        error: { message: 'routeName is required' }
      });
    }

    logger.info('Initializing simulation', { routeName, boardType, displayMode });

    const result = await simulationService.initSimulation(routeName, boardType, displayMode);

    res.status(200).json({
      success: true,
      message: 'Simulation initialized successfully',
      data: result
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get simulation state
 * GET /api/v1/simulation/state/:sessionId
 */
export const getSimulationState = async (req, res, next) => {
  try {
    const { sessionId } = req.params;

    const state = simulationService.getSimulationState(sessionId);
    if (!state) {
      return res.status(404).json({
        success: false,
        error: { message: 'Simulation session not found' }
      });
    }

    res.status(200).json({
      success: true,
      data: state
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Start simulation
 * POST /api/v1/simulation/:sessionId/start
 * Body: { tickRate? }
 */
export const startSimulation = async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const { tickRate } = req.body;

    const session = simulationService.startSimulation(sessionId, tickRate);
    if (!session) {
      return res.status(404).json({
        success: false,
        error: { message: 'Simulation session not found' }
      });
    }

    res.status(200).json({
      success: true,
      message: 'Simulation started',
      data: simulationService.getSimulationState(sessionId)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Pause simulation
 * POST /api/v1/simulation/:sessionId/pause
 */
export const pauseSimulation = async (req, res, next) => {
  try {
    const { sessionId } = req.params;

    const session = simulationService.pauseSimulation(sessionId);
    if (!session) {
      return res.status(404).json({
        success: false,
        error: { message: 'Simulation session not found' }
      });
    }

    res.status(200).json({
      success: true,
      message: 'Simulation paused',
      data: simulationService.getSimulationState(sessionId)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Resume simulation
 * POST /api/v1/simulation/:sessionId/resume
 */
export const resumeSimulation = async (req, res, next) => {
  try {
    const { sessionId } = req.params;

    const session = simulationService.resumeSimulation(sessionId);
    if (!session) {
      return res.status(404).json({
        success: false,
        error: { message: 'Simulation session not found or not paused' }
      });
    }

    res.status(200).json({
      success: true,
      message: 'Simulation resumed',
      data: simulationService.getSimulationState(sessionId)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Stop simulation
 * POST /api/v1/simulation/:sessionId/stop
 */
export const stopSimulation = async (req, res, next) => {
  try {
    const { sessionId } = req.params;

    simulationService.stopSimulation(sessionId);

    res.status(200).json({
      success: true,
      message: 'Simulation stopped'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Change simulation speed
 * POST /api/v1/simulation/:sessionId/speed
 * Body: { tickRate }
 */
export const setSimulationSpeed = async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const { tickRate } = req.body;

    if (!tickRate || tickRate < 10 || tickRate > 500) {
      return res.status(400).json({
        success: false,
        error: { message: 'tickRate must be between 10 and 500' }
      });
    }

    const session = simulationService.setSpeed(sessionId, tickRate);
    if (!session) {
      return res.status(404).json({
        success: false,
        error: { message: 'Simulation session not found' }
      });
    }

    res.status(200).json({
      success: true,
      message: 'Simulation speed updated',
      data: simulationService.getSimulationState(sessionId)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Switch language
 * POST /api/v1/simulation/:sessionId/language
 * Body: { langIndex }
 */
export const switchLanguage = async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const { langIndex } = req.body;

    const session = simulationService.switchLanguage(sessionId, langIndex);
    if (!session) {
      return res.status(404).json({
        success: false,
        error: { message: 'Simulation session not found' }
      });
    }

    res.status(200).json({
      success: true,
      message: 'Language switched',
      data: simulationService.getSimulationState(sessionId)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get list of active simulation sessions
 * GET /api/v1/simulation/sessions
 */
export const getActiveSessions = async (req, res, next) => {
  try {
    const sessions = simulationService.getActiveSessions();

    res.status(200).json({
      success: true,
      data: sessions
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Execute single tick (for manual testing without WebSocket)
 * POST /api/v1/simulation/:sessionId/tick
 */
export const manualTick = async (req, res, next) => {
  try {
    const { sessionId } = req.params;

    const frame = simulationService.tick(sessionId);
    if (!frame) {
      return res.status(404).json({
        success: false,
        error: { message: 'Simulation session not found or not running' }
      });
    }

    res.status(200).json({
      success: true,
      data: frame
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get available routes for simulation
 * GET /api/v1/simulation/routes
 */
export const getAvailableRoutes = async (req, res, next) => {
  try {
    const prisma = (await import('../config/database.js')).default;
    const routes = await prisma.routeDetail.findMany({
      where: {
        OR: [
          { SrcName: { not: null } },
          { DesName: { not: null } },
        ],
      },
      orderBy: { RouteName: 'asc' },
      select: {
        RouteName: true,
        RouteNo: true,
        SrcName: true,
        DesName: true,
        ViaName: true,
      }
    });

    logger.info('Available routes loaded', { count: routes.length });

    res.status(200).json({
      success: true,
      data: routes
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get stations for a route (for stop-based simulation)
 * GET /api/v1/simulation/routes/:routeName/stations
 */
export const getRouteStations = async (req, res, next) => {
  try {
    const { routeName } = req.params;

    const prisma = (await import('../config/database.js')).default;
    const stops = await prisma.stopDetail.findMany({
      orderBy: { StopName: 'asc' },
    });

    res.status(200).json({
      success: true,
      data: stops
    });
  } catch (error) {
    next(error);
  }
};