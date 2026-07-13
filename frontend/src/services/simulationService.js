/**
 * Simulation Service
 * API and WebSocket client for LED display simulation
 */

import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1';

// API client
const simulationApi = axios.create({
  baseURL: `${API_BASE}/simulation`,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
simulationApi.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// WebSocket manager
class SimulationWebSocket {
  constructor() {
    this.ws = null;
    this.onFrameUpdate = null;
    this.onStateChange = null;
    this.onError = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
  }

  connect(sessionId) {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      // Already connected, try to switch session
      if (this.currentSessionId !== sessionId) {
        this.ws.send(JSON.stringify({ type: 'subscribe', sessionId }));
      }
      return;
    }

    const wsUrl = `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/ws/simulation`;
    this.ws = new WebSocket(`${wsUrl}?sessionId=${sessionId}`);
    this.currentSessionId = sessionId;

    this.ws.onopen = () => {
      this.reconnectAttempts = 0;
    };

    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        this.handleMessage(data);
      } catch (err) {
        console.error('Failed to parse WebSocket message:', err);
      }
    };

    this.ws.onclose = () => {
      this.ws = null;
      this.handleReconnect(sessionId);
    };

    this.ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };
  }

  handleMessage(data) {
    switch (data.type) {
      case 'frame_update':
        if (this.onFrameUpdate) {
          this.onFrameUpdate(data.frame);
        }
        break;
      case 'sim_start':
      case 'sim_pause':
      case 'sim_resume':
      case 'sim_stop':
        if (this.onStateChange) {
          this.onStateChange({ type: data.type, state: data.state });
        }
        break;
      case 'sim_error':
        if (this.onError) {
          this.onError(data.error);
        }
        break;
      case 'pong':
        // Heartbeat response, ignore
        break;
      default:
    }
  }

  handleReconnect(sessionId) {
    // Use this.currentSessionId instead of captured sessionId to prevent stale reconnects
    if (this.reconnectAttempts < this.maxReconnectAttempts && this.currentSessionId) {
      this.reconnectAttempts++;
      const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 10000);
      setTimeout(() => {
        if (this.currentSessionId) {
          this.connect(this.currentSessionId);
        }
      }, delay);
    }
  }

  send(data) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }

  disconnect() {
    this.currentSessionId = null;
    this.onFrameUpdate = null;
    this.onStateChange = null;
    this.onError = null;
    if (this.ws) {
      // Remove handlers before closing to prevent auto-reconnect
      this.ws.onclose = null;
      this.ws.onerror = null;
      this.ws.onmessage = null;
      this.ws.close();
      this.ws = null;
    }
    this.reconnectAttempts = this.maxReconnectAttempts;
  }
}

const wsClient = new SimulationWebSocket();

/**
 * Get available routes for simulation
 */
export const getAvailableRoutes = async () => {
  const response = await simulationApi.get('/routes');
  return response.data;
};

/**
 * Get stations for a route
 */
export const getRouteStations = async (routeName) => {
  const response = await simulationApi.get(`/routes/${routeName}/stations`);
  return response.data;
};

/**
 * Initialize simulation session
 */
export const initSimulation = async (routeName, boardType, displayMode = 'route') => {
  const response = await simulationApi.post('/init', {
    routeName,
    boardType,
    displayMode,
  });
  return response.data;
};

/**
 * Start simulation
 */
export const startSimulation = async (sessionId, tickRate = 50) => {
  const response = await simulationApi.post(`/${sessionId}/start`, { tickRate });
  return response.data;
};

/**
 * Pause simulation
 */
export const pauseSimulation = async (sessionId) => {
  const response = await simulationApi.post(`/${sessionId}/pause`);
  return response.data;
};

/**
 * Resume simulation
 */
export const resumeSimulation = async (sessionId) => {
  const response = await simulationApi.post(`/${sessionId}/resume`);
  return response.data;
};

/**
 * Stop simulation
 */
export const stopSimulation = async (sessionId) => {
  const response = await simulationApi.post(`/${sessionId}/stop`);
  return response.data;
};

/**
 * Set simulation speed
 */
export const setSimulationSpeed = async (sessionId, tickRate) => {
  const response = await simulationApi.post(`/${sessionId}/speed`, { tickRate });
  return response.data;
};

/**
 * Switch language
 */
export const switchLanguage = async (sessionId, langIndex) => {
  const response = await simulationApi.post(`/${sessionId}/language`, { langIndex });
  return response.data;
};

/**
 * Get simulation state
 */
export const getSimulationState = async (sessionId) => {
  const response = await simulationApi.get(`/state/${sessionId}`);
  return response.data;
};

/**
 * Manual tick (for testing without WebSocket)
 */
export const manualTick = async (sessionId) => {
  const response = await simulationApi.post(`/${sessionId}/tick`);
  return response.data;
};

/**
 * Set WebSocket event handlers
 */
export function setWebSocketHandlers(handlers) {
  if (handlers.onFrameUpdate) wsClient.onFrameUpdate = handlers.onFrameUpdate;
  if (handlers.onStateChange) wsClient.onStateChange = handlers.onStateChange;
  if (handlers.onError) wsClient.onError = handlers.onError;
}

export { wsClient, simulationApi };
export default {
  getAvailableRoutes,
  getRouteStations,
  initSimulation,
  startSimulation,
  pauseSimulation,
  resumeSimulation,
  stopSimulation,
  setSimulationSpeed,
  switchLanguage,
  getSimulationState,
  manualTick,
  setWebSocketHandlers,
};