/**
 * Simulation Page
 * Client-side LED display simulation with route-based data.
 * 
 * Matches .NET frmSimulation.cs rendering flow:
 * - timer1_Tick increments count variable
 * - send_data_to_display() builds frame from route data
 * - Text rendered via font bitmaps into top_buf/bottom_buf
 * - Display shows frame pixels (Red=ON, Black=OFF)
 * 
 * Client-side architecture:
 * - Backend sends route data on init (route number, source, dest, via, display config)
 * - Frontend renders all frames using setInterval tick loop
 * - No WebSocket needed for frame updates
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';

import { Row, Col, App, Card, Typography, Space, Tag, Divider } from 'antd';
import { ThunderboltOutlined, InfoCircleOutlined } from '@ant-design/icons';
import { motion } from 'framer-motion';

import SimulationControls from '../../components/Simulation/SimulationControls';
import LEDMatrixDisplay from '../../components/Simulation/LEDMatrixDisplay';
import simulationService, { wsClient } from '../../services/simulationService';
import {
  textToDisplayColumns,
  getTextWidth,
  DISPLAY_WIDTHS,
} from '../../utils/fontRenderer';
import './Simulation.css';


const { Title, Text } = Typography;

// Display type mapping (matches .NET frmSimulation.cs)
const DISPLAY_TYPES = {
  front: { type: 0, width: 144 },
  side: { type: 1, width: 96 },
  rear: { type: 2, width: 144 },
  internal: { type: 3, width: 64 },
};

const Simulation = () => {
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [selectedBoardType, setSelectedBoardType] = useState(0);
  const [selectedDisplayMode, setSelectedDisplayMode] = useState('route');
  const [simulationState, setSimulationState] = useState(null);
  const [frameData, setFrameData] = useState(null);
  const [routeInfo, setRouteInfo] = useState(null);
  const { message } = App.useApp();

  const containerVariants = {
    visible: { transition: { staggerChildren: 0.08 } },
  };
  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.35 } },
  };

  // Refs for simulation
  const tickIntervalRef = useRef(null);
  const scrollCountRef = useRef(0);
  const simConfigRef = useRef(null);
  const tickRateRef = useRef(100);
  const sessionIdRef = useRef(null);
  const wsConnectedRef = useRef(false);
  const isRunningRef = useRef(false);
  const tickFnRef = useRef(null); // Store tick function for pause/resume

  // Fetch available routes on mount
  useEffect(() => {
    loadRoutes();
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopTickLoop();
    };
  }, []);

  const loadRoutes = async () => {
    try {
      setLoading(true);
      const response = await simulationService.getAvailableRoutes();
      if (response.success) {
        setRoutes(response.data || []);
      }
    } catch (err) {
      message.error('Failed to load routes');
    } finally {
      setLoading(false);
    }
  };

  const handleRouteChange = (value) => {
    // Stop backend session if one exists to prevent overlap
    if (sessionIdRef.current) {
      simulationService.stopSimulation(sessionIdRef.current).catch(() => {});
      sessionIdRef.current = null;
    }
    setSelectedRoute(value);
    setFrameData(null);
    setRouteInfo(null);
    simConfigRef.current = null;
    scrollCountRef.current = 0;
    stopTickLoop();
    wsClient.disconnect();
  };

  const startWebSocketHandlers = () => {
    const currentSession = sessionIdRef.current;
    wsClient.onFrameUpdate = (frame) => {
      // Guard: ignore frames from old sessions to prevent overlap
      if (!currentSession) return;
      if (frame?.columns) {
        setFrameData({ columns: frame.columns, frameCount: frame.frameCount ?? frameData?.frameCount ?? 0 });
      } else if (frame?.frame && frame.frame.columns) {
        setFrameData({ columns: frame.frame.columns, frameCount: frame.frame.frameCount ?? 0 });
      }
    };

    wsClient.onStateChange = ({ type, sessionId: msgSessionId } = {}) => {
      // Guard: ignore state changes from old sessions to prevent overlap
      if (sessionIdRef.current && sessionIdRef.current !== currentSession) return;
      const mapped = type === 'sim_pause' ? 'paused' : type === 'sim_resume' ? 'running' : type === 'sim_stop' ? 'stopped' : 'running';
      setSimulationState(prev => (prev ? { ...prev, state: mapped } : prev));
    };

    wsClient.onError = (error) => {
      message.error(`Simulation WS error: ${error?.message || error || 'unknown error'}`);
    };
  };

  // Route position constants (from clsDefines.cs - actual RoutePos values used by send_data_to_display)
  const ROUTE_CTR_UPR = 9;
  const ROUTE_CTR_FULL = 8;
  const ROUTE_LFT_FULL = 0;
  const ROUTE_RHT_FULL = 4;
  const ROUTE_CTR_FXD = 11;
  const ROUTE_LFT_FXD = 3;
  const ROUTE_RHT_FXD = 7;
  const ROUTE_CTR_LOW = 5;
  const ROUTE_RHT_UPR = 6;
  const ROUTE_LFT_LOW = 10;

  // Map display config position values (DisplayTextPos: 0-3) to RoutePos constants
  const mapRoutePosition = (configPos) => {
    if (configPos === 0) return ROUTE_LFT_FULL;     // SCR_FULL → LEFT_FULL
    if (configPos === 1) return ROUTE_CTR_UPR;     // SCR_CTR_UPR → CTR_UPR
    if (configPos === 2) return ROUTE_CTR_UPR;     // SCR_CTR_UPR → CTR_UPR
    if (configPos === 3) return ROUTE_CTR_FXD;     // SCR_FXD → CTR_FXD
    return configPos; // Already a RoutePos value
  };

  // Font type constants (from clsDefines.cs)
  const FONT_16_REGULAR = 0;
  const FONT_16_BOLD = 1;
  const FONT_8_REGULAR = 2;
  const FONT_8_BOLD = 3;

  // Use the actual configured font type (matching .NET FontBitmapService)
  // 16-row fonts (type 0,1) → full height, 8-row fonts (type 2,3) → half height
  const toRenderFont = (fontType) => {
    const validTypes = [FONT_16_REGULAR, FONT_16_BOLD, FONT_8_REGULAR, FONT_8_BOLD];
    return validTypes.includes(fontType) ? fontType : FONT_16_BOLD;
  };

  // Split route number like .NET does: "1A" → part1="1A", "1 A" → part1="1", part2="A"
  // Only splits on '/' or space-separated words (NOT within alphanumeric tokens)
  const splitRouteNumber = (routeNo) => {
    if (!routeNo) return { part1: '', part2: '' };
    // Split on '/'
    const slashParts = routeNo.split('/');
    if (slashParts.length >= 2) {
      return { part1: slashParts[0].trim(), part2: slashParts.slice(1).join('/').trim() };
    }
    // Split on space - find first space-separated word starting with a letter
    const spaceParts = routeNo.split(/\s+/);
    if (spaceParts.length >= 2) {
      for (let i = 0; i < spaceParts.length; i++) {
        if (spaceParts[i].length > 0 && /[a-zA-Z]/.test(spaceParts[i][0])) {
          return {
            part1: spaceParts.slice(0, i).join(' ').trim(),
            part2: spaceParts.slice(i).join(' ').trim(),
          };
        }
      }
    }
    return { part1: routeNo.trim(), part2: '' };
  };

  /**
   * Buffer-shift tick (matches .NET send_data_to_display internal loop).
   * 
   * The .NET approach:
   *   1. Build text bitmaps into top_buf / bottom_buf once
   *   2. Each timer tick: increment scroll_delay counter
   *   3. When scroll_delay exceeds threshold (computed from speed * multiplier), shift buffer LEFT by 1 column
   *   4. Feed new columns into buffer from right side
   *   5. When text exhausted + gap passed, switch to next text
   *
   * Scroll speed formula (matches .NET):
   *   dis_speed = srcScrSpeed * SCROLL_SPEED_LEVEL * SIM_SCROLL_SPEED_SET
   *   if scroll_delay > dis_speed: shift column, reset scroll_delay
   *   Higher speed value → higher threshold → slower scrolling
   *   SIM_SCROLL_SPEED_SET (found on faster) speeds up by lowering threshold
   *
   * Our tickRateSlider (tickRateRef) maps to SIM_SCROLL_SPEED_SET:
   *   10ms → fastest (threshold multiplier ~0)   → "Fast"
   *   100ms → normal (threshold multiplier ~0.5) → "Normal"  
   *   200ms → slowest (threshold multiplier ~1)  → "Slow"
   * 
   * Our buffer: persistent Uint8Array for top and bottom bytes.
   */
  const startTickLoop = () => {
    stopTickLoop();
    isRunningRef.current = true;
    scrollCountRef.current = 0;

    const config = simConfigRef.current;
    if (!config) return;

    const displayType = selectedBoardType === 1 ? 'side' :
                          selectedBoardType === 3 ? 'internal' :
                          selectedBoardType === 2 ? 'rear' : 'front';
    const displayWidth = DISPLAY_WIDTHS[displayType] || 144;

    const dc = config.displayConfig || {};
    const routePos = mapRoutePosition(dc.RoutePos ?? 2);
    const routeFont = toRenderFont(dc.RouteFont ?? FONT_16_REGULAR);
    const srcFont = toRenderFont(dc.SrcFont ?? FONT_16_REGULAR);
    const desFont = toRenderFont(dc.DesFont ?? FONT_16_REGULAR);
    const viaFont = toRenderFont(dc.ViaFont ?? FONT_16_REGULAR);
    const srcSpeed = dc.SrcSpeed || 1;
    const desSpeed = dc.DesSpeed || 1;
    const viaSpeed = dc.ViaSpeed || 1;

    const chkRoute = dc.ChkRoute !== false;
    const chkSrc = dc.ChkSrc !== false;
    const chkDes = dc.ChkDes !== false;
    const chkVia = dc.ChkVia !== false;

    const routeNumber = String(config.routeNumber || '').toUpperCase();
    const sourceName = chkSrc ? String(config.sourceName || '').toUpperCase() : '';
    const destName = chkDes ? String(config.destinationName || '').toUpperCase() : '';
    const viaName = chkVia ? String(config.viaName || '').toUpperCase() : '';

    // Build route bitmap (fixed, no scrolling)
    let routeBitmap = [];
    let routeBitmapWidth = 0;
    if (chkRoute && routeNumber) {
      routeBitmapWidth = getTextWidth(routeNumber, routeFont);
      routeBitmap = textToDisplayColumns(routeNumber, routeFont, routeBitmapWidth, 0);
    }

    // Build info text segments in order: src → des → via
    // Each text has its own speed threshold (matches .NET per-text speed values)
    const SCROLL_SPEED_LEVEL = 1;    // .NET: const byte SCROLL_SPEED_LEVEL = 1
    const infoTexts = [];
    if (sourceName) infoTexts.push({ text: sourceName, font: srcFont, speedThreshold: srcSpeed * SCROLL_SPEED_LEVEL });
    if (destName)   infoTexts.push({ text: destName,   font: desFont, speedThreshold: desSpeed * SCROLL_SPEED_LEVEL });
    if (viaName)    infoTexts.push({ text: viaName,    font: viaFont, speedThreshold: viaSpeed * SCROLL_SPEED_LEVEL });

    // Match .NET BRIS: zero gap between texts. When current text finishes,
    // immediately clear buffer and load next text.

    // Determine scroll width for route position
    const infoWidth = routeBitmapWidth > 0
      ? Math.max(0, displayWidth - routeBitmapWidth)
      : displayWidth;

    // Initialize persistent scroll buffer (matches .NET top_buf / bottom_buf)
    const bufTop = new Uint8Array(infoWidth);
    const bufBot = new Uint8Array(infoWidth);

    // Scroll delay counter (matches .NET top_scroll_delay / bottom_scroll_delay)
    let scrollDelay = 0;

    // Text source provider: cycles through infoTexts (src → des → via)
    let srcIdx = 0;
    let srcColsRemaining = 0;   // text columns left to feed into buffer
    let colsToShiftOut = 0;      // buffer columns still shifting out after feed done
    let srcBitmap = [];

    if (infoTexts.length > 0) {
      srcBitmap = textToDisplayColumns(infoTexts[0].text, infoTexts[0].font, getTextWidth(infoTexts[0].text, infoTexts[0].font), 0);
      srcColsRemaining = srcBitmap.length;
    }

    // Route fixed position helper (same for all modes)
    const renderRouteFixed = (cols) => {
      if (!chkRoute || routeBitmapWidth === 0) return;
      if (routePos === ROUTE_LFT_FULL) {
        // Route on LEFT
        for (let c = 0; c < routeBitmapWidth && c < displayWidth; c++) {
          cols[c].top = routeBitmap[c].top;
          cols[c].bottom = routeBitmap[c].bottom;
        }
      } else {
        // Route on RIGHT (ROUTE_RHT_FULL, ROUTE_CTR_UPR, etc.)
        for (let c = 0; c < routeBitmapWidth && (infoWidth + c) < displayWidth; c++) {
          cols[infoWidth + c].top = routeBitmap[c].top;
          cols[infoWidth + c].bottom = routeBitmap[c].bottom;
        }
      }
    };

    // Get current speed multiplier from tickRateRef
    // tickRate: 10(fast) → 200(slow) maps to multiplier: 0.2 → 1.0
    // .NET SIM_SCROLL_SPEED_SET: 0 (faster) → 0.33 (actual)
    // Our mapping: lower tickRate = faster = higher multiplier effect
    const getSpeedMultiplier = () => {
      const rate = tickRateRef.current;
      return Math.max(0.2, (210 - rate) / 190); // 10→1.0, 100→0.47, 200→0.05
    };

    const getScrollThreshold = (speedThreshold) => {
      // .NET: dis_speed = speed * SCROLL_SPEED_LEVEL * SIM_SCROLL_SPEED_SET
      // Higher threshold = scroll less often = slower
      // Apply multiplier: low multiplier = fast scroll (threshold near 0)
      const multiplier = getSpeedMultiplier();
      return Math.max(0, Math.floor((speedThreshold || 1) * multiplier));
    };

    const tick = () => {
      if (!isRunningRef.current) return;

      // Increment scroll delay (matches .NET timer1_Tick: top_scroll_delay++)
      scrollDelay++;
      if (scrollDelay >= 0xFFFF) scrollDelay = 0;

      // Get current text's speed threshold
      const currentText = infoTexts[srcIdx] || { speedThreshold: 1 };
      const threshold = getScrollThreshold(currentText.speedThreshold);

      const shouldScroll = threshold === 0 || scrollDelay > threshold;

      if (shouldScroll) {
        // Reset delay after scrolling (matches .NET behavior)
        scrollDelay = 0;

        // Shift left by 1 column
        for (let i = 0; i < infoWidth - 1; i++) {
          bufTop[i] = bufTop[i + 1];
          bufBot[i] = bufBot[i + 1];
        }

        // Feed new column into last slot (right edge)
        if (srcColsRemaining > 0) {
          // Feed text column (from left side of bitmap, advancing)
          const colIdx = srcBitmap.length - srcColsRemaining;
          bufTop[infoWidth - 1] = srcBitmap[colIdx].top;
          bufBot[infoWidth - 1] = srcBitmap[colIdx].bottom;
          srcColsRemaining--;
          if (srcColsRemaining === 0) {
            // Text fully fed — now shift blanks for infoWidth scrolls so the
            // entire text scrolls past the left edge of the display area.
            // Matches .NET: top_len = DISPLAY_WIDTH - rt_len for ALL texts.
            colsToShiftOut = infoWidth;
          }
        } else if (colsToShiftOut > 0) {
          // Text fully fed, but still shifting out remaining columns
          bufTop[infoWidth - 1] = 0x00;
          bufBot[infoWidth - 1] = 0x00;
          colsToShiftOut--;

          // Buffer fully emptied — now switch to next text
          if (colsToShiftOut === 0) {
            srcIdx++;
            if (srcIdx >= infoTexts.length) {
              srcIdx = 0;
            }
            // Clear buffer and load next text
            bufTop.fill(0);
            bufBot.fill(0);
            srcBitmap = textToDisplayColumns(infoTexts[srcIdx].text, infoTexts[srcIdx].font, getTextWidth(infoTexts[srcIdx].text, infoTexts[srcIdx].font), 0);
            srcColsRemaining = srcBitmap.length;
            colsToShiftOut = 0;
          }
        } else {
          // No texts available, blank
          bufTop[infoWidth - 1] = 0x00;
          bufBot[infoWidth - 1] = 0x00;
        }
      }

      // ---- BUILD FRAME ----
      const columns = new Array(displayWidth).fill(null).map(() => ({ top: 0x00, bottom: 0x00 }));

      // Copy buffer to frame columns based on route position
      if (infoWidth > 0) {
        if (routePos === ROUTE_LFT_FULL) {
          // Info on RIGHT portion
          for (let c = 0; c < infoWidth; c++) {
            columns[routeBitmapWidth + c].top = bufTop[c];
            columns[routeBitmapWidth + c].bottom = bufBot[c];
          }
        } else {
          // Info on LEFT portion (ROUTE_RHT_FULL, ROUTE_CTR_UPR, etc.)
          for (let c = 0; c < infoWidth; c++) {
            columns[c].top = bufTop[c];
            columns[c].bottom = bufBot[c];
          }
        }
      }

      // Render route number at fixed position
      renderRouteFixed(columns);

      // CENTER case: route only, no scrolling info
      if (routePos === ROUTE_CTR_FULL || routePos === ROUTE_CTR_FXD) {
        // Buffer copy already handled by renderRouteFixed for centered route
      }

      setFrameData({ columns, frameCount: scrollCountRef.current });
      scrollCountRef.current++;
    };

    tick();
    tickFnRef.current = tick;
    tickIntervalRef.current = setInterval(tick, 30); // Fixed 30ms base interval
  };

  const stopTickLoop = () => {
    isRunningRef.current = false;
    if (tickIntervalRef.current) {
      clearInterval(tickIntervalRef.current);
      tickIntervalRef.current = null;
    }
  };

  const resumeTickLoop = () => {
    isRunningRef.current = true;
    if (tickFnRef.current) {
      tickFnRef.current();
      tickIntervalRef.current = setInterval(tickFnRef.current, tickRateRef.current);
    }
  };

  const handleStart = async (tickRate) => {
    if (!selectedRoute) {
      message.warning('Please select a route');
      return;
    }

    // Stop existing session first to prevent overlap
    if (sessionIdRef.current) {
      try {
        await simulationService.stopSimulation(sessionIdRef.current);
      } catch (e) {}
      sessionIdRef.current = null;
    }
    
    // Clear everything before starting new simulation
    stopTickLoop();
    tickFnRef.current = null;
    setFrameData(null);
    setRouteInfo(null);
    simConfigRef.current = null;
    scrollCountRef.current = 0;
    wsClient.disconnect();

    try {
      setLoading(true);
      
      const initResult = await simulationService.initSimulation(
        selectedRoute, selectedBoardType, selectedDisplayMode
      );

      if (!initResult.success) {
        message.error('Failed to initialize simulation');
        return;
      }

      const routeData = initResult.data.routeData || initResult.data.routeInfo;
      const displayConfig = initResult.data.displayConfig || {};
      setRouteInfo(routeData);
      simConfigRef.current = {
        routeNumber: routeData.routeNumber || routeData.RouteNo || routeData.RouteName || '',
        sourceName: routeData.sourceName || routeData.SrcName || '',
        destinationName: routeData.destinationName || routeData.DesName || '',
        viaName: routeData.viaName || routeData.ViaName || '',
        displayConfig,
      };

      const newSessionId = initResult.data.sessionId;
      sessionIdRef.current = newSessionId;
      tickRateRef.current = tickRate;
      scrollCountRef.current = 0;

      setSimulationState({
        id: newSessionId || 'client-simulation',
        state: 'running',
        tickRate,
        langCount: initResult.data.langCount || 1,
        frameCount: 0,
      });

      startWebSocketHandlers();
      try { wsClient.connect(newSessionId); } catch (e) {}

      await simulationService.startSimulation(newSessionId, tickRate);
      startTickLoop();
      message.success('Simulation started');
    } catch (err) {
      message.error(`Failed to start simulation: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handlePause = () => {
    stopTickLoop();
    setSimulationState(prev => prev ? { ...prev, state: 'paused' } : null);
    if (sessionIdRef.current) {
      try { simulationService.pauseSimulation(sessionIdRef.current).catch(() => {}); } catch (e) {}
    }
    message.info('Simulation paused');
  };

  const handleResume = () => {
    resumeTickLoop();
    setSimulationState(prev => prev ? { ...prev, state: 'running' } : null);
    if (sessionIdRef.current) {
      try { simulationService.resumeSimulation(sessionIdRef.current).catch(() => {}); } catch (e) {}
    }
    message.info('Simulation resumed');
  };

  const handleStop = () => {
    stopTickLoop();
    tickFnRef.current = null;
    setFrameData(null);
    setRouteInfo(null);
    simConfigRef.current = null;
    scrollCountRef.current = 0;
    setSimulationState(null);

    const currentSessionId = sessionIdRef.current;
    sessionIdRef.current = null;
    if (currentSessionId) {
      simulationService.stopSimulation(currentSessionId).catch(() => {});
    }

    wsClient.disconnect();
    message.info('Simulation stopped');
  };

  const handleSpeedChange = (tickRate) => {
    tickRateRef.current = tickRate;
    setSimulationState(prev => prev ? { ...prev, tickRate } : null);
    if (simulationState?.state === 'running') {
      resumeTickLoop();
    }
  };

  const handleLanguageChange = async (langIndex) => {
    // Language switching would reload route data with different language
    // For now, keep current simulation running
    message.info(`Language ${langIndex + 1} selected (client-side)`);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="simulation-page"
      style={{ padding: 24, background: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a2e 50%, #0a0a0a 100%)', minHeight: '100vh' }}
    >
      {/* Page Header */}
      <div className="simulation-header" style={{ textAlign: 'center', marginBottom: 24 }}>
        <Title level={2} style={{ color: '#ffffff', margin: 0, fontSize: '28px' }}>
          <ThunderboltOutlined style={{ color: '#ff4444', marginRight: 12 }} />
          LED Display Simulation
        </Title>
        <Text type="secondary" style={{ color: '#888888', fontSize: '14px' }}>
          Real-time preview of bus route display boards
        </Text>
      </div>

      <Row gutter={[24, 24]}>
        {/* Controls Panel */}
        <Col xs={24} lg={7} className="simulation-controls-col">
          <SimulationControls
            routes={routes}
            simulationState={simulationState}
            selectedRoute={selectedRoute}
            selectedBoardType={selectedBoardType}
            selectedDisplayMode={selectedDisplayMode}
            onRouteChange={handleRouteChange}
            onBoardTypeChange={setSelectedBoardType}
            onDisplayModeChange={setSelectedDisplayMode}
            onStart={handleStart}
            onPause={handlePause}
            onResume={handleResume}
            onStop={handleStop}
            onSpeedChange={handleSpeedChange}
            onLanguageChange={handleLanguageChange}
            loading={loading}
          />

          {/* Route Info */}
          {routeInfo && (
            <Card
              title={
                <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#ffffff' }}>
                  <InfoCircleOutlined style={{ color: '#ffffff' }} />
                  Route Information
                </span>
              }
              style={{ 
                marginTop: 16,
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid rgba(255,255,255,0.1)',
              }}
            >
              <Space direction="vertical" style={{ width: '100%' }} size="middle">
                <div style={{ padding: '8px 12px', background: 'rgba(24, 144, 255, 0.1)', borderRadius: 6 }}>
                  <Text strong style={{ color: '#1890ff' }}>Route:</Text>{' '}
                  <Tag color="blue" style={{ fontSize: '14px', fontWeight: 'bold' }}>
                    {routeInfo.RouteNo || routeInfo.routeNumber || routeInfo.RouteName || '-'}
                  </Tag>
                </div>
                <div style={{ padding: '8px 12px', background: 'rgba(82, 196, 26, 0.1)', borderRadius: 6 }}>
                  <Text strong style={{ color: '#52c41a' }}>Source:</Text>{' '}
                  <Text style={{ color: '#ffffff' }}>
                    {routeInfo.SrcName || routeInfo.sourceName || '-'}
                  </Text>
                </div>
                <div style={{ padding: '8px 12px', background: 'rgba(250, 173, 20, 0.1)', borderRadius: 6 }}>
                  <Text strong style={{ color: '#faad14' }}>Destination:</Text>{' '}
                  <Text style={{ color: '#ffffff' }}>
                    {routeInfo.DesName || routeInfo.destinationName || '-'}
                  </Text>
                </div>
                {(routeInfo.ViaName || routeInfo.viaName) && (
                  <div style={{ padding: '8px 12px', background: 'rgba(114, 46, 209, 0.1)', borderRadius: 6 }}>
                    <Text strong style={{ color: '#722ed1' }}>Via:</Text>{' '}
                    <Text style={{ color: '#ffffff' }}>
                      {routeInfo.ViaName || routeInfo.viaName}
                    </Text>
                  </div>
                )}
              </Space>
            </Card>
          )}
        </Col>

        {/* Display Panel */}
        <Col xs={24} lg={17} className="simulation-display-col">
          <Card
            className="simulation-display-card"
            title={
              <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#ffffff' }}>
                <ThunderboltOutlined style={{ color: '#ff4444' }} />
                <span style={{ fontWeight: 600, color: '#ffffff' }}>LED Display Preview</span>
              </span>
            }
            extra={
              simulationState ? (
                <Space>
                  <Tag
                    color={simulationState.state === 'running' ? 'success' : 'processing'}
                    style={{ 
                      fontSize: '12px', 
                      fontWeight: 'bold',
                      padding: '2px 12px',
                    }}
                  >
                    {(simulationState.state || 'UNKNOWN').toUpperCase()}
                  </Tag>
                  <Text style={{ color: '#cccccc', fontSize: '12px' }}>
                    Frame #{frameData?.frameCount || 0}
                  </Text>
                </Space>
              ) : null
            }
            style={{
              minHeight: 520,
              background: 'rgba(0,0,0,0.4)',
              border: '1px solid rgba(255,255,255,0.08)',
            }}
            styles={{
              body: {
                padding: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: 480,
              },
            }}
          >
            {/* Display area with subtle grid background */}
            <div
              style={{
                width: '100%',
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '32px 24px',
                background: 'radial-gradient(ellipse at center, rgba(20,20,30,0.8) 0%, rgba(0,0,0,0.9) 100%)',
              }}
            >
              {(!frameData && !simulationState) ? (
                /* Empty state */
                <div style={{ textAlign: 'center', padding: '60px 20px' }}>
                  <ThunderboltOutlined style={{ fontSize: 48, color: '#333333', marginBottom: 16 }} />
                  <Title level={4} style={{ color: '#696666', margin: '0 0 8px 0' }}>
                    No Active Simulation
                  </Title>
                  <Text type="secondary" style={{ color: '#777575' }}>
                    Select a route and click "Start" to begin the simulation
                  </Text>
                </div>
              ) : (
                /* Active display */
                <div style={{ width: '100%', maxWidth: '1200px' }}>
                  <LEDMatrixDisplay
                    boardType={selectedBoardType}
                    frameData={frameData}
                    colOffset={7}
                    rowOffset={8}
                    ledSize={2}
                  />
                </div>
              )}
            </div>
          </Card>

          {/* Display info bar */}
          {simulationState && (
            <Card
              style={{
                marginTop: 16,
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid rgba(255,255,255,0.08)',
              }}
              styles={{ body: { padding: '12px 20px' } }}
            >
              <Row justify="space-between" align="middle">
                <Col>
                  <Space size="large">
                    <span>
                      <Text type="secondary" style={{ fontSize: '12px', color:'white' }}>BOARD</Text>
                      <div>
                        <Tag color={
                          selectedBoardType === 0 ? 'red' :
                          selectedBoardType === 1 ? 'green' :
                          selectedBoardType === 2 ? 'blue' : 'gold'
                        }>
                          {['Front', 'Side', 'Rear', 'Internal'][selectedBoardType]}
                        </Tag>
                      </div>
                    </span>
                    <span>
                      <Text type="secondary" style={{ fontSize: '12px', color:'white' }}>MODE</Text>
                      <div>
                        <Tag color="cyan">{(selectedDisplayMode || 'route').toUpperCase()}</Tag>
                      </div>
                    </span>
                    <span>
                      <Text type="secondary" style={{ fontSize: '12px', color:'white' }}>SPEED</Text>
                      <div>
                        <Tag color="purple">{simulationState.tickRate}ms</Tag>
                      </div>
                    </span>
                  </Space>
                </Col>
                <Col>
                  <Space>
                    <Text type="secondary" style={{ fontSize: '12px', color:'white' }}>SESSION</Text>
                    <Tag color="default">{(simulationState.id || '').slice(-6)}</Tag>
                  </Space>
                </Col>
              </Row>
            </Card>
          )}
        </Col>
      </Row>
    </motion.div>
  );
};

export default Simulation;