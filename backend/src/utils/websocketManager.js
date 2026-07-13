/**
 * WebSocket Manager
 * Manages WebSocket connections for real-time simulation frame streaming.
 * 
 * Each WebSocket client connects with a sessionId query parameter:
 * ws://localhost:3000/ws/simulation?sessionId=abc123
 * 
 * The server broadcasts frame data on each simulation tick.
 */

import { WebSocketServer } from 'ws';
import http from 'http';
import { logger } from './logger.js';
import { WS_EVENT, SIM_STATE } from './simulationConstants.js';

class WebSocketManager {
  constructor() {
    this.wss = null;
    this.sessions = new Map(); // sessionId -> Set<WebSocket>
    this.server = null;
  }

  /**
   * Initialize WebSocket server attached to an HTTP server
   */
  init(httpServer) {
    this.server = httpServer;
    
    this.wss = new WebSocketServer({ 
      server: httpServer,
      path: '/ws/simulation'
    });

    this.wss.on('connection', (ws, req) => {
      this.handleConnection(ws, req);
    });

    logger.info('WebSocket server initialized on /ws/simulation');
  }

  /**
   * Handle new WebSocket connection
   */
  handleConnection(ws, req) {
    // Parse query params from the URL
    const url = new URL(req.url, `http://${req.headers.host}`);
    const sessionId = url.searchParams.get('sessionId');
    
    if (!sessionId) {
      ws.close(1008, 'sessionId query parameter is required');
      return;
    }

    // Add client to session
    if (!this.sessions.has(sessionId)) {
      this.sessions.set(sessionId, new Set());
    }
    this.sessions.get(sessionId).add(ws);

    logger.info(`WebSocket client connected: session=${sessionId}, clients=${this.sessions.get(sessionId).size}`);

    // Send connection confirmed message
    this.sendToClient(ws, {
      type: WS_EVENT.SIM_START,
      sessionId,
      message: 'Connected to simulation',
      timestamp: Date.now()
    });

    // Handle client messages
    ws.on('message', (data) => {
      try {
        const msg = JSON.parse(data.toString());
        this.handleMessage(ws, sessionId, msg);
      } catch (err) {
        logger.warn('Invalid WebSocket message:', err.message);
        this.sendToClient(ws, {
          type: WS_EVENT.SIM_ERROR,
          error: 'Invalid message format',
          timestamp: Date.now()
        });
      }
    });

    // Handle disconnection
    ws.on('close', () => {
      this.sessions.get(sessionId)?.delete(ws);
      if (this.sessions.has(sessionId) && this.sessions.get(sessionId).size === 0) {
        this.sessions.delete(sessionId);
      }
      logger.info(`WebSocket client disconnected: session=${sessionId}`);
    });

    // Handle errors
    ws.on('error', (err) => {
      logger.error(`WebSocket error: ${err.message}`);
      this.sessions.get(sessionId)?.delete(ws);
    });
  }

  /**
   * Handle message from client
   */
  handleMessage(ws, sessionId, msg) {
    switch (msg.type) {
      case 'ping':
        this.sendToClient(ws, { type: 'pong', timestamp: Date.now() });
        break;
      case 'subscribe':
        // Client wants to subscribe to a different session
        const newSessionId = msg.sessionId;
        if (newSessionId) {
          // Remove from old session
          this.sessions.get(sessionId)?.delete(ws);
          if (this.sessions.has(sessionId) && this.sessions.get(sessionId).size === 0) {
            this.sessions.delete(sessionId);
          }
          
          // Add to new session
          if (!this.sessions.has(newSessionId)) {
            this.sessions.set(newSessionId, new Set());
          }
          this.sessions.get(newSessionId).add(ws);
          
          this.sendToClient(ws, {
            type: WS_EVENT.SIM_START,
            sessionId: newSessionId,
            message: `Subscribed to session ${newSessionId}`,
            timestamp: Date.now()
          });
        }
        break;
      default:
        logger.debug(`Unknown WebSocket message type: ${msg.type}`);
    }
  }

  /**
   * Broadcast frame data to all clients in a session
   */
  broadcastFrame(sessionId, frame) {
    const clients = this.sessions.get(sessionId);
    if (!clients || clients.size === 0) return;

    const message = JSON.stringify({
      type: WS_EVENT.FRAME_UPDATE,
      sessionId,
      frame,
      timestamp: Date.now()
    });

    let successCount = 0;
    for (const client of clients) {
      if (client.readyState === 1) { // WebSocket.OPEN
        try {
          client.send(message);
          successCount++;
        } catch (err) {
          logger.warn('Failed to send frame to client:', err.message);
        }
      }
    }
  }

  /**
   * Send simulation state update to all clients in a session
   */
  broadcastStateUpdate(sessionId, state, eventType) {
    const clients = this.sessions.get(sessionId);
    if (!clients || clients.size === 0) return;

    const message = JSON.stringify({
      type: eventType,
      sessionId,
      state,
      timestamp: Date.now()
    });

    for (const client of clients) {
      if (client.readyState === 1) {
        try {
          client.send(message);
        } catch (err) {
          logger.warn('Failed to send state update:', err.message);
        }
      }
    }
  }

  /**
   * Send error to all clients in a session
   */
  broadcastError(sessionId, error) {
    const clients = this.sessions.get(sessionId);
    if (!clients || clients.size === 0) return;

    const message = JSON.stringify({
      type: WS_EVENT.SIM_ERROR,
      sessionId,
      error,
      timestamp: Date.now()
    });

    for (const client of clients) {
      if (client.readyState === 1) {
        try {
          client.send(message);
        } catch (err) {
          logger.warn('Failed to send error:', err.message);
        }
      }
    }
  }

  /**
   * Send message to a single client
   */
  sendToClient(ws, data) {
    if (ws.readyState === 1) {
      ws.send(JSON.stringify(data));
    }
  }

  /**
   * Get client count for a session
   */
  getClientCount(sessionId) {
    return this.sessions.get(sessionId)?.size || 0;
  }

  /**
   * Cleanup
   */
  destroy() {
    if (this.wss) {
      this.wss.close();
    }
    this.sessions.clear();
  }
}

const wsManager = new WebSocketManager();

export default wsManager;