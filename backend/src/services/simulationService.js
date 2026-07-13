/**
 * Simulation Service
 * Core LED display simulation orchestrator.
 * 
 * Architecture: Client-side rendering (matches .NET frmSimulation.cs approach).
 * Backend serves route data + display config on init, frontend handles all frame
 * rendering via setInterval tick loop.
 * 
 * Mapped from .NET frmSimulation.cs:
 * - show_simulation() → initSimulation()
 * - timer1_Tick() + send_data_to_display() → Client-side setInterval
 * - send_route_data() → Client-side fontRenderer.buildRouteDisplay()
 * - send_info_data() → Client-side fontRenderer.buildRouteDisplay()
 * - display_data_internal() → Client-side render
 */

import prisma from '../config/database.js';
import packetEngineClient from './packetEngineClient.js';
import { logger } from '../utils/logger.js';
import wsManager from '../utils/websocketManager.js';
import { buildRouteLanguageArray } from '../utils/routePacketBuilder.js';
import { getSrcDesViaType, applySrcDesViaType } from '../utils/srcDesVia.js';
import {
  BOARD_WIDTHS, BOARD_HEIGHT,
  BOARD_TYPE, BOARD_TYPE_LABEL, FONT_TYPE,
  SIM_STATE, SIM_TICK_INTERVAL,
  DEFAULT_SCR_SPEED, COL_OFFSET, ROW_OFFSET,
  WS_EVENT, DISPLAY_MODE,
  ROUTE_POSITION, DISPLAY_POSITION
} from '../utils/simulationConstants.js';

class SimulationSession {
  constructor() {
    this.id = Math.random().toString(36).substring(2, 10);
    this.state = SIM_STATE.IDLE;
    this.routeName = null;
    this.boardType = null;
    this.displayMode = DISPLAY_MODE.ROUTE;
    this.tickInterval = null;
    this.tickRate = SIM_TICK_INTERVAL;
    this.langCount = 1;
    this.currentLang = 0;
    
    // Display config
    this.displayConfig = null;
    this.routeInfo = null;
    this.stations = [];
    
    // Packet data
    this.routePacket = null;
    this.packetBitmaps = []; // Array of {lang, section, bitmap, text}
    this.packetBitmapData = null;
    this.currentPacket = null;
    
    // Frame state
    this.scrollPos = 0;
    this.srcScrollPos = 0;
    this.desScrollPos = 0;
    this.viaScrollPos = 0;
    this.routeScrollPos = 0;
    this.flashCount = 0;
    this.alterCount = 0;
    this.frameCount = 0;
    
    // Display dimensions
    this.displayWidth = BOARD_WIDTHS.front;
    this.colOffset = COL_OFFSET;
    this.rowOffset = ROW_OFFSET;
  }
}

class SimulationService {
  constructor() {
    this.sessions = new Map();
  }

  /**
   * Get or create a simulation session
   */
  getSession(sessionId) {
    return this.sessions.get(sessionId);
  }

  /**
   * Initialize simulation for a route and board type
   * Mapped from .NET show_simulation()
   */
  async initSimulation(routeName, boardType, displayMode = DISPLAY_MODE.ROUTE) {
    let session = null;
    for (const [, s] of this.sessions) {
      if (s.routeName === routeName && s.boardType === boardType) {
        session = s;
        break;
      }
    }
    
    if (!session) {
      session = new SimulationSession();
      this.sessions.set(session.id, session);
    }
    
    session.routeName = routeName;
    session.boardType = boardType;
    session.displayMode = displayMode;
    
    // Set display dimensions
    const boardKey = BOARD_TYPE_LABEL[boardType] || 'front';
    session.displayWidth = BOARD_WIDTHS[boardKey] || BOARD_WIDTHS.front;
    
    // Fetch route info
    const routeInfo = await prisma.routeDetail.findUnique({
      where: { RouteName: routeName }
    });
    if (!routeInfo) {
      throw new Error(`Route '${routeName}' not found`);
    }
    session.routeInfo = routeInfo;
    
    // Fetch display config
    const displayConfig = await this.fetchDisplayConfig(routeName, boardType);
    session.displayConfig = displayConfig;
    
    // Determine language count
    session.langCount = this.calculateLanguageCount(displayConfig);
    
    // Fetch stops (StopDetail has no RouteName field)
    session.stations = await prisma.stopDetail.findMany({});
    
    // Generate packet via BrisPacketEngine
    await this.generatePacket(session);

    // Apply SrcDesViaType to combine src/des/via fields for frontend rendering
    const srcDesViaType = getSrcDesViaType(routeInfo);
    const combinedInfo = applySrcDesViaType(
      routeInfo.SrcName || '',
      routeInfo.DesName || '',
      routeInfo.ViaName || '',
      srcDesViaType
    );
    
    logger.info('Simulation initialized', {
      sessionId: session.id,
      routeName,
      boardType,
      displayMode,
      langCount: session.langCount
    });
    
    return {
      sessionId: session.id,
      routeName,
      boardType,
      displayMode,
      displayWidth: session.displayWidth,
      displayHeight: BOARD_HEIGHT,
      colOffset: session.colOffset,
      rowOffset: session.rowOffset,
      langCount: session.langCount,
      routeInfo,
      displayConfig,
      stations: session.stations,
      // Combined src/des/via based on SrcDesViaType for frontend rendering
      routeData: {
        routeNumber: routeInfo.RouteNo || routeInfo.RouteName,
        routeName: routeInfo.RouteName,
        sourceName: combinedInfo.sourceStn,
        destinationName: combinedInfo.destStn,
        viaName: combinedInfo.viaStn,
      }
    };
  }

  /**
   * Fetch display config from Prisma based on board type
   * Matches .NET: SELECT * FROM tbl_frontdisplayboarddetails
   *   WHERE BoardType=? AND DefaultSettings=1
   */
  async fetchDisplayConfig(routeName, boardType) {
    let config;

    // .NET reads from tbl_frontdisplayboarddetails filtered by BoardType + DefaultSettings
    // Modern Prisma: Front/Side/Rear tables have BoardType + DefaultSettings fields
    const boardTypeMap = {
      [BOARD_TYPE.FRONT]: {
        model: prisma.frontDisplayBoard,
        boardTypeValue: 0,
      },
      [BOARD_TYPE.SIDE]: {
        model: prisma.sideDisplayBoard,
        boardTypeValue: 1,
      },
      [BOARD_TYPE.REAR]: {
        model: prisma.rearDisplayBoard,
        boardTypeValue: 2,
      },
      [BOARD_TYPE.INTERNAL]: {
        model: prisma.internalDisplayBoard,
        boardTypeValue: 3,
      },
    };

    const entry = boardTypeMap[boardType] || boardTypeMap[BOARD_TYPE.FRONT];

    // Primary query: BoardType + DefaultSettings (matches .NET)
    config = await entry.model.findFirst({
      where: {
        BoardType: entry.boardTypeValue,
        DefaultSettings: true,
      },
    });

    // Fallback: try RouteNo match (if route-specific config exists)
    if (!config) {
      config = await entry.model.findFirst({
        where: { RouteNo: routeName },
      });
    }

    // Final fallback: return defaults
    if (!config) {
      config = this.getDefaultDisplayConfig(boardType, routeName);
    }
    return config;
  }

  /**
   * Generate default display config (matches .NET defaults)
   */
  getDefaultDisplayConfig(boardType, routeName) {
    return {
      ChkRoute: true, ChkSrc: true, ChkDes: true, ChkVia: true,
      ChkSrcScroll: false, ChkDesScroll: true, ChkViaScroll: true,
      RoutePos: ROUTE_POSITION.ROUTE_CTR_UPR, RouteFont: FONT_TYPE.FONT_16_BOLD, RouteSpeed: DEFAULT_SCR_SPEED,
      SrcPos: DISPLAY_POSITION.SCR_LOW, SrcFont: FONT_TYPE.FONT_16_REGULAR, SrcSpeed: DEFAULT_SCR_SPEED,
      DesPos: DISPLAY_POSITION.SCR_FULL, DesFont: FONT_TYPE.FONT_16_REGULAR, DesSpeed: DEFAULT_SCR_SPEED,
      ViaPos: DISPLAY_POSITION.SCR_FULL, ViaFont: FONT_TYPE.FONT_16_REGULAR, ViaSpeed: DEFAULT_SCR_SPEED,
      RouteNo: routeName,
      chkEnglish: true, chkReg1: false, chkReg2: false,
    };
  }

  /**
   * Calculate language count from display config
   */
  calculateLanguageCount(config) {
    let count = 0;
    if (config.chkEnglish) count++;
    if (config.chkReg1) count++;
    if (config.chkReg2) count++;
    return count || 1;
  }

  /**
   * Generate packet via BrisPacketEngine (single source of truth)
   */
  async generatePacket(session) {
    const { routeInfo, displayConfig, boardType } = session;
    const boardLabel = BOARD_TYPE_LABEL[boardType] || 'front';
    
    // Combine source/dest/via fields
    const combined = {
      sourceStn: routeInfo.SrcName || '',
      destStn: routeInfo.DesName || '',
      viaStn: routeInfo.ViaName || '',
    };
    
    let packet, packetData;
    
    if (session.displayMode === DISPLAY_MODE.INTERNAL_STOP) {
      // Generate current/next/arrived stop packet — map fields to .NET CurPacketRequest
      packetData = {
        StopName: routeInfo.SrcName || '',
        NextStopName: routeInfo.DesName || '',
        FontType: FONT_TYPE.FONT_8_REGULAR,
        Position: 0,
        ScrollSpeed: DEFAULT_SCR_SPEED,
      };
      
      try {
        packet = await packetEngineClient.generateCurPacket(packetData);
        session.currentPacket = 'cur';
      } catch (err) {
        logger.warn('[Simulation] Cur packet generation failed, using fallback:', err.message);
        session.currentPacket = null;
      }
    } else {
      // Generate route packet — map fields to match .NET RoutePacketRequest
      // Build regional language data using shared utility
      const stationMap = await prisma.stopDetail.findMany({
        select: { StopName: true, Reg1StopName: true, Reg2StopName: true },
      });
      const stationMapLookup = stationMap.map(s => ({
        StationName: s.StopName,
        Reg1StationName: s.Reg1StopName || '',
        Reg2StationName: s.Reg2StopName || '',
      }));
      const languages = buildRouteLanguageArray(routeInfo, stationMapLookup, displayConfig);

      packetData = {
        RouteNo: routeInfo.RouteNo || routeInfo.RouteName,
        SourceStn: combined.sourceStn,
        DestStn: combined.destStn,
        ViaStn: combined.viaStn,
        BoardType: boardType,
        RouteFont: displayConfig.RouteFont,
        RoutePos: displayConfig.RoutePos,
        RouteSpeed: displayConfig.RouteSpeed,
        SrcFont: displayConfig.SrcFont,
        SrcPos: displayConfig.SrcPos,
        SrcSpeed: displayConfig.SrcSpeed,
        DesFont: displayConfig.DesFont,
        DesPos: displayConfig.DesPos,
        DesSpeed: displayConfig.DesSpeed,
        ViaFont: displayConfig.ViaFont,
        ViaPos: displayConfig.ViaPos,
        ViaSpeed: displayConfig.ViaSpeed,
        DataSave: true,
        DataBitmap: false,
        Languages: languages,
      };
      
      try {
        packet = await packetEngineClient.generateRoutePacket(packetData);
        session.currentPacket = 'route';
      } catch (err) {
        logger.warn('[Simulation] Route packet generation failed, using fallback:', err.message);
        session.currentPacket = null;
      }
    }
    
    session.routePacket = packet;
    session.packetBitmapData = packetData;
    
    // Parse bitmap data from packet for frame rendering
    session.packetBitmaps = this.parsePacketBitmaps(session);
  }

  /**
   * Parse packet bitmap data into renderable frame segments
   * Mapped from .NET send_route_data() / send_info_data()
   */
  parsePacketBitmaps(session) {
    const { packetBitmapData, displayConfig, displayWidth } = session;
    if (!packetBitmapData) return [];
    
    const bitmaps = [];
    const width = Math.floor(displayWidth / 8); // bytes per row
    
    // Create bitmap segments for each display section
    if (packetBitmapData.RouteNo) {
      bitmaps.push({
        section: 'route',
        text: packetBitmapData.RouteNo,
        font: displayConfig.RouteFont,
        scroll: false,
        bitmapWidth: this.estimateBitmapWidth(packetBitmapData.RouteNo, displayConfig.RouteFont),
        displayPos: displayConfig.RoutePos,
      });
    }

    if (packetBitmapData.SourceStn && displayConfig.ChkSrc) {
      bitmaps.push({
        section: 'src',
        text: packetBitmapData.SourceStn,
        font: displayConfig.SrcFont,
        scroll: displayConfig.ChkSrcScroll,
        bitmapWidth: this.estimateBitmapWidth(packetBitmapData.SourceStn, displayConfig.SrcFont),
        displayPos: displayConfig.SrcPos,
      });
    }

    if (packetBitmapData.DestStn && displayConfig.ChkDes) {
      bitmaps.push({
        section: 'des',
        text: packetBitmapData.DestStn,
        font: displayConfig.DesFont,
        scroll: displayConfig.ChkDesScroll,
        bitmapWidth: this.estimateBitmapWidth(packetBitmapData.DestStn, displayConfig.DesFont),
        displayPos: displayConfig.DesPos,
      });
    }

    if (packetBitmapData.ViaStn && displayConfig.ChkVia) {
      bitmaps.push({
        section: 'via',
        text: packetBitmapData.ViaStn,
        font: displayConfig.ViaFont,
        scroll: displayConfig.ChkViaScroll,
        bitmapWidth: this.estimateBitmapWidth(packetBitmapData.ViaStn, displayConfig.ViaFont),
        displayPos: displayConfig.ViaPos,
      });
    }
    
    return bitmaps;
  }

  /**
   * Estimate bitmap width in bytes for a given text and font
   * This is a simplified version - actual bitmap data comes from .NET engine
   */
  estimateBitmapWidth(text, fontType) {
    if (!text) return 0;
    // Average character widths by font type (in bytes, 2 bytes per char cell)
    const avgWidths = {
      [FONT_TYPE.FONT_16_BOLD]: 14,
      [FONT_TYPE.FONT_16_REGULAR]: 12,
      [FONT_TYPE.FONT_8_BOLD]: 8,
      [FONT_TYPE.FONT_8_REGULAR]: 7,
      [FONT_TYPE.FONT_5_BOLD]: 6,
      [FONT_TYPE.FONT_5_REGULAR]: 5,
    };
    const avg = avgWidths[fontType] || 8;
    return Math.ceil((text.length * avg) / 8);
  }

  /**
   * Execute one simulation tick.
   * NOTE: Rendering is now client-side. This method manages session state and
   * broadcasts updates via WebSocket when needed.
   * Mapped from .NET timer1_Tick() + send_data_to_display()
   */
  tick(sessionId) {
    const session = this.getSession(sessionId);
    if (!session || session.state !== SIM_STATE.RUNNING) return null;

    session.frameCount++;

    // Broadcast frame count to WebSocket clients (client handles rendering)
    wsManager.broadcastStateUpdate(sessionId, session.state, WS_EVENT.FRAME_UPDATE, {
      frameCount: session.frameCount,
      scrollPos: {
        route: session.routeScrollPos,
        src: session.srcScrollPos,
        des: session.desScrollPos,
        via: session.viaScrollPos,
      },
    });

    this.updateScrollPositions(session);
    return { frameCount: session.frameCount };
  }

  /**
   * Render route data frame - DEPRECATED: rendering is now client-side.
   * Kept for backward compatibility with any existing WebSocket clients.
   */
  renderRouteFrame(session) {
    return {
      frameCount: session.frameCount,
      langIndex: session.currentLang,
      mode: 'scroll',
    };
  }

  /**
   * Render internal display frame - DEPRECATED: rendering is now client-side.
   */
  renderInternalFrame(session) {
    return {
      frameCount: session.frameCount,
      mode: 'internal',
      curStop: session.routeInfo?.SrcName || '',
      nextStop: session.routeInfo?.DesName || '',
      arrivedStop: '',
    };
  }

  /**
   * Update scroll positions for each section.
   * Used by server-side tick for backward compatibility.
   */
  updateScrollPositions(session) {
    const { displayConfig, packetBitmaps, displayWidth } = session;
    const displayBytes = Math.floor(displayWidth / 8);

    for (const bitmap of packetBitmaps) {
      if (!bitmap.scroll) continue;

      const speed = displayConfig[bitmap.section.charAt(0).toUpperCase() + bitmap.section.slice(1) + 'Speed'] || DEFAULT_SCR_SPEED;
      const scrollSpeed = Math.max(1, Math.floor(120 / speed));

      const posKey = `${bitmap.section}ScrollPos`;
      session[posKey] -= scrollSpeed;
      if (session[posKey] < -bitmap.bitmapWidth) {
        session[posKey] = displayBytes;
      }
    }

    session.flashCount++;
  }

  /**
   * Get available routes for simulation dropdown
   */
  getAvailableRoutes() {
    return prisma.routeDetail.findMany({
      where: { IsActive: true },
      select: { RouteName: true, RouteNo: true, SrcName: true, DesName: true }
    });
  }

  /**
   * Start simulation (begin tick loop)
   */
  startSimulation(sessionId, tickRate = SIM_TICK_INTERVAL) {
    const session = this.getSession(sessionId);
    if (!session) return null;
    
    session.state = SIM_STATE.RUNNING;
    session.tickRate = tickRate;
    session.flashCount = 0;
    session.alterCount = 0;
    session.frameCount = 0;
    session.currentLang = 0;
    session.routeScrollPos = 0;
    session.srcScrollPos = 0;
    session.desScrollPos = 0;
    session.viaScrollPos = 0;
    
    // Reset scroll positions based on packet bitmaps
    for (const bitmap of session.packetBitmaps) {
      if (bitmap.scroll) {
        switch (bitmap.section) {
          case 'route': session.routeScrollPos = bitmap.bitmapWidth; break;
          case 'src': session.srcScrollPos = bitmap.bitmapWidth; break;
          case 'des': session.desScrollPos = bitmap.bitmapWidth; break;
          case 'via': session.viaScrollPos = bitmap.bitmapWidth; break;
        }
      }
    }
    
    // Start tick interval
    session.tickInterval = setInterval(() => {
      this.tick(sessionId);
    }, tickRate);
    
    logger.info('Simulation started', { sessionId, tickRate });
    wsManager.broadcastStateUpdate(sessionId, session.state, WS_EVENT.SIM_START);
    return session;
  }

  /**
   * Pause simulation
   */
  pauseSimulation(sessionId) {
    const session = this.getSession(sessionId);
    if (!session) return null;
    
    session.state = SIM_STATE.PAUSED;
    if (session.tickInterval) {
      clearInterval(session.tickInterval);
      session.tickInterval = null;
    }
    
    logger.info('Simulation paused', { sessionId });
    wsManager.broadcastStateUpdate(sessionId, session.state, WS_EVENT.SIM_PAUSE);
    return session;
  }

  /**
   * Resume simulation
   */
  resumeSimulation(sessionId) {
    const session = this.getSession(sessionId);
    if (!session || session.state !== SIM_STATE.PAUSED) return null;
    
    session.state = SIM_STATE.RUNNING;
    session.tickInterval = setInterval(() => {
      this.tick(sessionId);
    }, session.tickRate);
    
    logger.info('Simulation resumed', { sessionId });
    wsManager.broadcastStateUpdate(sessionId, session.state, WS_EVENT.SIM_RESUME);
    return session;
  }

  /**
   * Stop simulation and cleanup
   */
  stopSimulation(sessionId) {
    const session = this.getSession(sessionId);
    if (!session) return;
    
    session.state = SIM_STATE.STOPPED;
    if (session.tickInterval) {
      clearInterval(session.tickInterval);
      session.tickInterval = null;
    }
    
    wsManager.broadcastStateUpdate(sessionId, session.state, WS_EVENT.SIM_STOP);
    this.sessions.delete(sessionId);
    logger.info('Simulation stopped', { sessionId });
  }

  /**
   * Change simulation speed
   */
  setSpeed(sessionId, tickRate) {
    const session = this.getSession(sessionId);
    if (!session) return null;
    
    const wasRunning = session.state === SIM_STATE.RUNNING;
    if (wasRunning) {
      clearInterval(session.tickInterval);
    }
    
    session.tickRate = tickRate;
    
    if (wasRunning) {
      session.tickInterval = setInterval(() => {
        this.tick(sessionId);
      }, tickRate);
    }
    
    logger.info('Simulation speed changed', { sessionId, tickRate });
    return session;
  }

  /**
   * Switch language
   */
  switchLanguage(sessionId, langIndex) {
    const session = this.getSession(sessionId);
    if (!session) return null;
    
    if (langIndex >= 0 && langIndex < session.langCount) {
      session.currentLang = langIndex;
      // Reset scroll positions for new language
      session.routeScrollPos = 0;
      session.srcScrollPos = 0;
      session.desScrollPos = 0;
      session.viaScrollPos = 0;
    }
    
    return session;
  }

  /**
   * Get current simulation state
   */
  getSimulationState(sessionId) {
    const session = this.getSession(sessionId);
    if (!session) return null;
    
    return {
      id: session.id,
      state: session.state,
      routeName: session.routeName,
      boardType: session.boardType,
      displayMode: session.displayMode,
      tickRate: session.tickRate,
      frameCount: session.frameCount,
      langCount: session.langCount,
      currentLang: session.currentLang,
    };
  }

  /**
   * Get all active sessions
   */
  getActiveSessions() {
    const sessions = [];
    for (const [id, session] of this.sessions) {
      sessions.push({
        id,
        state: session.state,
        routeName: session.routeName,
        boardType: session.boardType,
      });
    }
    return sessions;
  }

  /**
   * Cleanup - stop all simulations
   */
  destroy() {
    for (const [id] of this.sessions) {
      this.stopSimulation(id);
    }
    this.sessions.clear();
  }
}

// Singleton instance
const simulationService = new SimulationService();

export default simulationService;