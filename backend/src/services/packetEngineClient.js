import axios from 'axios';
import logger from '../utils/logger.js';
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const DOTNET_ENGINE_URL = process.env.DOTNET_ENGINE_URL || 'http://localhost:5155';
const REQUEST_TIMEOUT = 5000;
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 2000;
const STARTUP_WAIT_MS = 15000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class PacketEngineClient {
  constructor(baseUrl = DOTNET_ENGINE_URL, timeout = REQUEST_TIMEOUT) {
    this.baseUrl = baseUrl;
    this.timeout = timeout;
    this.isAvailable = null;
    this.client = axios.create({ baseURL: baseUrl, timeout, headers: { 'Content-Type': 'application/json' } });
  }

  /**
   * Wait for the engine to become reachable by polling health endpoint.
   * @param {number} waitMs - Maximum time to wait (defaults to STARTUP_WAIT_MS)
   * @returns {Promise<boolean>}
   */
  async waitForEngine(waitMs = STARTUP_WAIT_MS) {
    const deadline = Date.now() + waitMs;
    while (Date.now() < deadline) {
      try {
        const res = await axios.get(`${this.baseUrl}/api/packet/health`, { timeout: 3000 });
        if (res.status === 200) return true;
      } catch { /* keep polling */ }
      await new Promise(r => setTimeout(r, 500));
    }
    return false;
  }

  /**
   * Attempt to start the C# BrisPacketEngine if it is not running.
   * Tries `dotnet run` first, then falls back to the compiled exe.
   * @returns {Promise<boolean>} true if the engine became reachable
   */
  async startEngine() {
    const engineDir = path.join(__dirname, '..', 'BrisPacketEngine');
    const exePath = path.join(engineDir, 'bin', 'Debug', 'net8.0', 'BrisPacketEngine.exe');

    // Already running?
    if (await this.waitForEngine()) {
      this.isAvailable = true;
      console.log('[PacketEngine] Engine already running at', this.baseUrl);
      return true;
    }

    let started = false;

    // Try dotnet run
    try {
      console.log('[PacketEngine] Starting via dotnet run …');
      spawn('dotnet', ['run', '--no-build'], {
        cwd: engineDir, detached: true, stdio: 'ignore',
        windowsVerbatimArguments: true,
      });
      if (await this.waitForEngine()) {
        this.isAvailable = true;
        started = true;
      }
    } catch (e) {
      console.log('[PacketEngine] dotnet run failed:', e.message);
    }

    // Fallback: compiled exe
    if (!started && fs.existsSync(exePath)) {
      try {
        console.log('[PacketEngine] Starting compiled exe:', exePath);
        spawn(exePath, [], {
          detached: true, stdio: 'ignore',
          windowsVerbatimArguments: true,
        });
        if (await this.waitForEngine()) {
          this.isAvailable = true;
          started = true;
        }
      } catch (e) {
        console.log('[PacketEngine] exe launch failed:', e.message);
      }
    }

    if (started) {
      console.log('[PacketEngine] Engine started successfully');
    } else {
      console.log('[PacketEngine] Engine did not respond within', STARTUP_WAIT_MS, 'ms');
    }
    return started;
  }

  /**
   * Retry wrapper: calls fn up to MAX_RETRIES times on connection-level failures.
   */
  async withRetry(fn, label) {
    let lastErr;
    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        return await fn();
      } catch (err) {
        lastErr = err;
        const isRetryable = err.code === 'ECONNREFUSED' ||
                            err.code === 'ETIMEDOUT' ||
                            (err.request && !err.response);
        if (!isRetryable || attempt === MAX_RETRIES) throw err;
        console.log(`[PacketEngine] ${label} attempt ${attempt} failed, retrying in ${RETRY_DELAY_MS}ms ...`);
        await new Promise(r => setTimeout(r, RETRY_DELAY_MS));
      }
    }
  }

  async checkHealth() {
    try {
      console.log('[PacketEngine] Health check GET', this.baseUrl + '/api/packet/health');
      const res = await this.client.get('/api/packet/health');
      console.log('[PacketEngine] Health response status:', res.status);
      console.log('[PacketEngine] Health response data:', JSON.stringify(res.data));
      this.isAvailable = true;
      console.log('[PacketEngine] ✅ Health check passed');
      logger.info('[PacketEngine] Health check passed');
      return true;
    } catch (error) {
      this.isAvailable = false;
      console.log('[PacketEngine] ❌ Health check FAILED');
      console.log('[PacketEngine] Error type:', error.constructor.name);
      console.log('[PacketEngine] Error message:', error.message);
      console.log('[PacketEngine] Error code:', error.code);
      console.log('[PacketEngine] Has response:', !!error.response);
      console.log('[PacketEngine] Has request:', !!error.request);
      if (error.response) {
        console.log('[PacketEngine] Response status:', error.response.status);
        console.log('[PacketEngine] Response data:', JSON.stringify(error.response.data).slice(0, 500));
      }
      if (error.request && !error.response) {
        console.log('[PacketEngine] No response — server may not be running on', this.baseUrl);
      }
      logger.warn('[PacketEngine] Health check failed:', error.message, 'code:', error.code);
      return false;
    }
  }

  generateRoutePacket(data) { return this._call('/api/packet/route', data, 'route'); }
  generateSloganPacket(data) { return this._call('/api/packet/slogan', data, 'slogan'); }
  generateCurPacket(data) { return this._call('/api/packet/current', data, 'current'); }
  validatePackets(data) { return this._call('/api/packet/validate', data, 'validate'); }

  /**
   * Bulk export: generate all route, stop, and slogan packets at once via .NET engine.
   * Auto-starts the engine if unavailable. Retries connection failures up to MAX_RETRIES.
   * @param {object} data - BulkExportRequest
   * @returns {Promise<Array<{name: string, data: string}>>} Array of {name, hexData}
   */
  async generateBulkExport(data) {
    console.log('[PacketEngine] === BULK EXPORT DIAGNOSTIC START ===');
    console.log('[PacketEngine] isAvailable before check:', this.isAvailable);
    console.log('[PacketEngine] baseUrl:', this.baseUrl);
    logger.info('[PacketEngine] === BULK EXPORT DIAGNOSTIC START ===');
    logger.info('[PacketEngine] isAvailable before check:', this.isAvailable);
    logger.info('[PacketEngine] baseUrl:', this.baseUrl);

    // Step 1: Health check (always check when isAvailable is not true)
    if (!this.isAvailable) {
      console.log('[PacketEngine] Running health check...');
      logger.info('[PacketEngine] Running health check...');
      await this.checkHealth();
      console.log('[PacketEngine] isAvailable after check:', this.isAvailable);
      logger.info('[PacketEngine] isAvailable after check:', this.isAvailable);
    }

    // Step 1.5: If still unavailable, try to start the engine
    if (!this.isAvailable) {
      console.log('[PacketEngine] Engine unavailable — attempting auto-start...');
      logger.info('[PacketEngine] Engine unavailable — attempting auto-start...');
      const started = await this.startEngine();
      if (started) {
        console.log('[PacketEngine] ✅ Engine started! Retrying export...');
      } else {
        console.log('[PacketEngine] ❌ Engine auto-start failed, returning null');
        logger.warn('[PacketEngine] Engine auto-start failed — falling back to JS');
        return null;
      }
    }

    if (!this.isAvailable) {
      console.log('[PacketEngine] ❌ .NET engine still unavailable after start attempt');
      return null;
    }

    // Step 2: Make POST request (with retry on connection failures)
    const doExport = () => {
      const url = '/api/packet/export';
      console.log('[PacketEngine] POST', this.baseUrl + url);
      logger.info(`[PacketEngine] POST ${this.baseUrl}${url}`);
      return this.client.post(url, data);
    };

    try {
      const res = await this.withRetry(doExport, 'bulk-export');
      console.log('[PacketEngine] Response status:', res.status);
      logger.info('[PacketEngine] .NET engine response status:', res.status);
      console.log('[PacketEngine] Response has data:', !!res.data);
      logger.info('[PacketEngine] Response has data:', !!res.data);
      console.log('[PacketEngine] Response has files:', !!(res.data && res.data.files));
      logger.info('[PacketEngine] Response has files:', !!(res.data && res.data.files));
      console.log('[PacketEngine] Response has Files:', !!(res.data && res.data.Files));
      logger.info('[PacketEngine] Response has Files:', !!(res.data && res.data.Files));
      console.log('[PacketEngine] Response keys:', Object.keys(res.data || {}));
      logger.info('[PacketEngine] Response keys:', Object.keys(res.data || {}));
      // .NET 8 System.Text.Json defaults to camelCase (files, name, base64Data)
      // Fallback to PascalCase (Files, Name, Base64Data) if needed
      const filesArray = res.data?.files || res.data?.Files;
      if (filesArray) {
        console.log('[PacketEngine] files count:', filesArray.length);
        logger.info('[PacketEngine] files count:', filesArray.length);
        const useCamelCase = !!res.data.files;
        return filesArray.map(f => ({
          name: useCamelCase ? (f.name || f.Name) : (f.Name || f.name),
          data: Buffer.from(useCamelCase ? (f.base64Data || f.Base64Data) : (f.Base64Data || f.base64Data), 'base64').toString('hex')
        }));
      }
      console.log('[PacketEngine] ⚠️ Response missing files array');
      logger.warn('[PacketEngine] Response missing files array. Full response:', JSON.stringify(res.data).slice(0, 500));
      return [];
    } catch (error) {
      console.log('[PacketEngine] === .NET ENGINE ERROR ===');
      console.log('[PacketEngine] Error message:', error.message);
      console.log('[PacketEngine] Error code:', error.code);
      console.log('[PacketEngine] Has response:', !!error.response);
      console.log('[PacketEngine] Has request:', !!error.request);
      if (error.response) {
        console.log('[PacketEngine] Response status:', error.response.status);
        console.log('[PacketEngine] Response statusText:', error.response.statusText);
        const body = error.response?.data;
        const bodyStr = (typeof body === 'string') ? body : JSON.stringify(body);
        console.log('[PacketEngine] Response body:', bodyStr.slice(0, 1000));
      }
      if (error.request && !error.response) {
        console.log('[PacketEngine] No response received — connection refused or timeout');
      }

      // 4xx: .NET engine IS running but rejected the request data — don't mark unavailable
      // The engine is available, the data was just invalid for this request
      if (error.response?.status >= 400 && error.response?.status < 500) {
        console.log('[PacketEngine] ⚠️ 4xx error — .NET engine is UP but rejected request data. Keeping isAvailable=true');
        const body = error.response?.data;
        const bodyStr = (typeof body === 'string') ? body : JSON.stringify(body);
        logger.warn('[PacketEngine] .NET engine rejected bulk export (HTTP ' + error.response.status + '): ' + bodyStr.slice(0, 500));
        // DO NOT set isAvailable = false — engine is healthy, data was rejected
        return null;
      }

      // Connection-level failures: mark unavailable
      if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT' ||
          error.request && !error.response) {
        this.isAvailable = false;
        console.log('[PacketEngine] ❌ Connection error, marking unavailable');
        logger.warn('[PacketEngine] .NET engine connection error — marking unavailable');
      } else if (error.response?.status >= 500) {
        this.isAvailable = false;
        console.log('[PacketEngine] ❌ 5xx server error, marking unavailable');
        logger.warn('[PacketEngine] .NET engine server error (HTTP ' + error.response.status + ') — marking unavailable');
      } else {
        // Unknown errors — mark unavailable to be safe
        this.isAvailable = false;
        console.log('[PacketEngine] ❌ Unknown error, marking unavailable');
        logger.warn('[PacketEngine] Unexpected error from .NET engine — marking unavailable');
      }
      return null;
    }
  }

  async _call(endpoint, data, type) {
    // Try .NET engine first
    if (!this.isAvailable) await this.checkHealth();
    if (this.isAvailable) {
      try {
        const res = await this.client.post(endpoint, data);
        if (res.data && res.data.base64Packet) return Buffer.from(res.data.base64Packet, 'base64');
        if (res.data && res.data.Base64Packet) return Buffer.from(res.data.Base64Packet, 'base64');
        return res.data;
      } catch (error) {
        // 4xx: .NET engine is reachable but rejected the request — don't mark unavailable
        if (error.response?.status >= 400 && error.response?.status < 500) {
          const body = error.response?.data;
          const errorMsg = (typeof body === 'string') ? body : JSON.stringify(body);
          logger.warn('[PacketEngine] .NET engine rejected ' + type + ' (HTTP ' + error.response.status + '):', errorMsg);
          // Don't mark unavailable — engine is alive, data was just rejected
        } else if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT' ||
            error.response?.status >= 500 || (error.request && !error.response)) {
          this.isAvailable = false;
        }
      }
    }

    // JS fallback when .NET engine unavailable - convert PascalCase to camelCase
    logger.warn(`[PacketEngine] .NET engine unavailable, using JS fallback for ${type}`);
    const { generateRoutePacket, generateSloganPacket, generateCurPacket } = await import('../utils/packetGenerator.js');
    if (type === 'route') {
      return generateRoutePacket({
        routeNo: data.RouteNo,
        sourceStn: data.SourceStn,
        destStn: data.DestStn,
        viaStn: data.ViaStn,
        boardType: data.BoardType,
        dataSave: data.DataSave,
        dataBitmap: data.DataBitmap,
        routeFont: data.RouteFont,
        routePos: data.RoutePos,
        routeSpeed: data.RouteSpeed,
        srcFont: data.SrcFont,
        srcPos: data.SrcPos,
        srcSpeed: data.SrcSpeed,
        desFont: data.DesFont,
        desPos: data.DesPos,
        desSpeed: data.DesSpeed,
        viaFont: data.ViaFont,
        viaPos: data.ViaPos,
        viaSpeed: data.ViaSpeed,
        languages: data.Languages
      });
    }
    if (type === 'slogan') {
      return generateSloganPacket({
        sloganText: data.SloganText,
        boardType: data.BoardType,
        dataSave: data.DataSave,
        dataBitmap: data.DataBitmap,
        fontType: data.FontType,
        position: data.Position,
        scrollSpeed: data.ScrollSpeed
      });
    }
    if (type === 'current') {
      return generateCurPacket({
        stopName: data.StopName,
        nextStopName: data.NextStopName,
        boardType: data.BoardType,
        fontType: data.FontType,
        position: data.Position,
        scrollSpeed: data.ScrollSpeed
      });
    }
    throw new Error(`Unknown packet type: ${type}`);
  }
}

export default new PacketEngineClient();
