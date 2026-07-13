/**
 * LEDMatrixDisplay Component
 * Canvas-based LED dot matrix display renderer.
 * Renders column-based bitmap frame onto an LED-style display with configurable LED dot size.
 * Supports both column-based format ({ columns: [{top, bottom}, ...] }) and legacy row format.
 */

import React, { useEffect, useRef, useCallback } from 'react';
import { Card } from 'antd';
import { ThunderboltOutlined } from '@ant-design/icons';
import { columnsToPixelGrid } from '../../utils/fontRenderer';
import './LEDMatrixDisplay.css';

// LED display constants
const LED_COLORS = {
  ON: '#ff0a0a',      // Bright red for LED on (matching .NET)
  ON_GLOW: '#ff4444', // Glow halo for ON pixels
  OFF: '#1a0000',     // Dark red-tinted for LED off (more realistic)
};

const BOARD_CONFIGS = {
  0: { label: 'Front', width: 144, height: 16, color: '#ff4444' },
  1: { label: 'Side', width: 96, height: 16, color: '#44ff44' },
  2: { label: 'Rear', width: 144, height: 16, color: '#4444ff' },
  3: { label: 'Internal', width: 64, height: 16, color: '#ffff44' },
};

const LEDMatrixDisplay = ({
  boardType = 0,
  frameData = null,
  colOffset = 7,
  rowOffset = 8,
  ledSize = 2,
}) => {
  const canvasRef = useRef(null);
  const displayRef = useRef(null);

  const config = BOARD_CONFIGS[boardType] || BOARD_CONFIGS[0];
  const displayWidth = config.width;
  const displayHeight = config.height;

  // Convert column-based frame data to pixel grid
  const getPixelGrid = useCallback(() => {
    if (!frameData) return null;
    
    // Column-based format: { columns: [{top, bottom}, ...] }
    if (frameData.columns && Array.isArray(frameData.columns)) {
      return columnsToPixelGrid(frameData.columns);
    }
    
    // Legacy row-based format: { rows: [[byte, ...], ...] }
    if (frameData.rows) {
      // Convert rows to grid
      const grid = [];
      for (let row = 0; row < displayHeight; row++) {
        const rowPixels = [];
        const rowBytes = frameData.rows[row] || [];
        for (let col = 0; col < displayWidth; col++) {
          const byteIdx = Math.floor(col / 8);
          const bitIdx = 7 - (col % 8);
          const isOn = rowBytes[byteIdx] ? (rowBytes[byteIdx] & (1 << bitIdx)) !== 0 : false;
          rowPixels.push(isOn);
        }
        grid.push(rowPixels);
      }
      return grid;
    }
    
    return null;
  }, [frameData, displayWidth, displayHeight]);

  // Render the frame to the canvas
  const renderFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !displayRef.current) return;

    const ctx = canvas.getContext('2d');
    
    // Clear canvas with dark background
    ctx.fillStyle = '#050000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const grid = getPixelGrid();
    
    // Draw LED matrix
    const spacingX = colOffset;
    const spacingY = rowOffset;
    const glowSize = 1; // Glow spread for ON pixels

    for (let row = 0; row < displayHeight; row++) {
      for (let col = 0; col < displayWidth; col++) {
        const isOn = grid && grid[row] && grid[row][col];

        const x = col * spacingX;
        const y = row * spacingY;

        // LED dot - match .NET pixel rendering
        if (isOn) {
          // Glow effect for ON pixels (softer halo)
          ctx.fillStyle = LED_COLORS.ON_GLOW + '40'; // Semi-transparent glow
          ctx.fillRect(x - glowSize, y - glowSize, colOffset + glowSize * 2, rowOffset + glowSize * 2);
          
          // Bright red filled rectangle for ON pixels (matching .NET g.FillRectangle(Brushes.Red, ...))
          ctx.fillStyle = LED_COLORS.ON;
          ctx.fillRect(x, y, colOffset, rowOffset);
        } else {
          // Dark red-tinted small rectangle for OFF pixels (realistic LED look)
          ctx.fillStyle = LED_COLORS.OFF;
          ctx.fillRect(x + 2, y + 2, ledSize, ledSize);
        }
      }
    }
  }, [getPixelGrid, displayWidth, displayHeight, colOffset, rowOffset, ledSize]);

  // Update canvas when frame changes
  useEffect(() => {
    renderFrame();
  }, [renderFrame]);

  // Set canvas size
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.width = displayWidth * colOffset;
    canvas.height = displayHeight * rowOffset;
  }, [displayWidth, displayHeight, colOffset, rowOffset]);

  return (
    <Card
      className="led-display-card"
      title={
        <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#ffffff' }}>
          <ThunderboltOutlined style={{ color: config.color }} />
          {config.label} Display Board
        </span>
      }
      style={{
        background: '#0a0a0a',
        border: `1px solid ${config.color}33`,
        width: '100%',
      }}
      styles={{
        body: {
          padding: 24,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
        },
      }}
    >
      {/* Realistic LED display frame */}
      <div className="led-bezel" style={{
        boxShadow: `
          0 0 20px ${config.color}15,
          inset 0 1px 0 rgba(255,255,255,0.05),
          0 8px 32px rgba(0,0,0,0.6)
        `,
      }}>
        {/* Display panel with inner shadow */}
        <div
          ref={displayRef}
          className="led-panel"
          style={{
            border: `2px solid ${config.color}30`,
            boxShadow: `
              inset 0 0 30px rgba(0,0,0,0.8),
              0 0 8px ${config.color}20
            `,
          }}
        >
          {/* Subtle scanline overlay effect */}
          <div
            className="led-scanline"
            style={{
              background: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.1) 2px, rgba(0,0,0,0.1) 4px)',
            }}
          />
          <canvas
            ref={canvasRef}
            className="led-canvas"
          />
        </div>
      </div>
    </Card>
  );
};

export default LEDMatrixDisplay;