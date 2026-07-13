/**
 * Hardware Service
 * Handles LED display board communication and serial/USB operations
 */

import { hardwareApi } from './api';

class HardwareService {
  constructor() {
    this.isConnected = false;
    this.connectionStatus = null;
    this.listeners = [];
  }

  // Get hardware connection status
  async getStatus() {
    try {
      const response = await hardwareApi.getStatus();
      if (response.data.success) {
        this.connectionStatus = response.data.data;
        this.isConnected = response.data.data.connected;
        this.notifyListeners();
      }
      return response.data;
    } catch (error) {
      console.error('Failed to get hardware status:', error);
      throw error;
    }
  }

  // Connect to hardware (serial port)
  async connect(config) {
    try {
      const response = await hardwareApi.connect(config);
      if (response.data.success) {
        this.isConnected = true;
        this.connectionStatus = response.data.data;
        this.notifyListeners();
      }
      return response.data;
    } catch (error) {
      console.error('Failed to connect to hardware:', error);
      throw error;
    }
  }

  // Disconnect from hardware
  async disconnect() {
    try {
      const response = await hardwareApi.disconnect();
      if (response.data.success) {
        this.isConnected = false;
        this.connectionStatus = null;
        this.notifyListeners();
      }
      return response.data;
    } catch (error) {
      console.error('Failed to disconnect from hardware:', error);
      throw error;
    }
  }

  // Send route file to hardware
  async sendRouteFile(routeData) {
    try {
      const response = await hardwareApi.sendRouteFile(routeData);
      if (response.data.success) {
      }
      return response.data;
    } catch (error) {
      console.error('Failed to send route file:', error);
      throw error;
    }
  }

  // Sync data to hardware
  async syncData() {
    try {
      const response = await hardwareApi.syncData();
      if (response.data.success) {
      }
      return response.data;
    } catch (error) {
      console.error('Failed to sync data:', error);
      throw error;
    }
  }

  // Test hardware connection
  async testConnection() {
    try {
      const response = await hardwareApi.getStatus();
      return response.data;
    } catch (error) {
      console.error('Connection test failed:', error);
      return {
        success: false,
        connected: false,
        error: error.message,
      };
    }
  }

  // Subscribe to connection status changes
  subscribe(listener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  // Notify all listeners
  notifyListeners() {
    this.listeners.forEach(listener => {
      listener(this.isConnected, this.connectionStatus);
    });
  }

  // Check if hardware is connected
  isHardwareConnected() {
    return this.isConnected;
  }

  // Get current connection status
  getConnectionStatus() {
    return this.connectionStatus;
  }
}

// Export singleton instance
const hardwareService = new HardwareService();
export default hardwareService;