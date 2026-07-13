/**
 * SimulationControls Component
 * Control panel for the LED display simulation.
 */

import React, { useState, useEffect } from 'react';
import { Card, Select, Button, Space, Badge, Tag, Spin, Row, Col, Divider, Typography } from 'antd';
import {
  PlayCircleOutlined,
  PauseCircleOutlined,
  StopOutlined,
  ThunderboltOutlined,
  SettingOutlined,
} from '@ant-design/icons';
import './SimulationControls.css';

const { Option } = Select;
const { Text } = Typography;

const BOARD_TYPE_OPTIONS = [
  { value: 0, label: 'Front Display', color: 'red', icon: '🚌' },
  { value: 1, label: 'Side Display', color: 'green', icon: '📋' },
  { value: 2, label: 'Rear Display', color: 'blue', icon: '🔙' },
  { value: 3, label: 'Internal Display', color: 'gold', icon: '📺' },
];

const DISPLAY_MODE_OPTIONS = [
  { value: 'route', label: 'Route Display' },
  { value: 'internalStop', label: 'Internal Stop' },
];

const SimulationControls = ({
  routes = [],
  simulationState = null,
  selectedRoute,
  selectedBoardType,
  selectedDisplayMode,
  onRouteChange,
  onBoardTypeChange,
  onDisplayModeChange,
  onStart,
  onPause,
  onResume,
  onStop,
  onSpeedChange,
  onLanguageChange,
  loading = false,
}) => {
  const [tickRate, setTickRate] = useState(10);
  const [langIndex, setLangIndex] = useState(0);
  const [sessionInitialized, setSessionInitialized] = useState(false);

  const state = simulationState || {};
  const isRunning = state.state === 'running';
  const isPaused = state.state === 'paused';
  const isIdle = !state.state || state.state === 'idle';

  const handleSpeedToggle = (speed) => {
    const rate = speed === 'fast' ? 200 : 10;
    setTickRate(rate);
    onSpeedChange(rate);
  };

  const handleStart = async () => {
    if (!selectedRoute) return;
    await onStart(tickRate);
    setSessionInitialized(true);
  };

  const handleStop = async () => {
    await onStop();
    setSessionInitialized(false);
  };

  const isFast = tickRate < 100;

  return (
    <Card
      className="simulation-controls-card"
      title={
        <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#ffffff' }}>
          <ThunderboltOutlined style={{ color: '#ff4444' }} />
          <span style={{ fontWeight: 600 }}>Simulation Controls</span>
        </span>
      }
      extra={
        <Badge
          status={isRunning ? 'success' : isPaused ? 'processing' : 'default'}
          text={
            <Tag
              color={isRunning ? 'success' : isPaused ? 'processing' : 'default'}
              style={{ 
                fontSize: '11px', 
                fontWeight: 'bold',
                padding: '2px 8px',
                letterSpacing: '0.5px',
              }}
            >
              {isRunning ? 'RUNNING' : isPaused ? 'PAUSED' : 'IDLE'}
            </Tag>
          }
        />
      }
      style={{
        width: '100%',
      }}
    >
      <Spin spinning={loading}>
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          {/* Global style overrides for dark theme */}
          <style dangerouslySetInnerHTML={{
            __html: `
              .ant-btn[disabled] {
                color: rgba(255,255,255,0.45) !important;
                border-color: rgba(255,255,255,0.1) !important;
              }
              .ant-btn-primary[disabled] {
                background: rgba(24,144,255,0.3) !important;
                color: rgba(255,255,255,0.45) !important;
              }
              .ant-select, .ant-select .ant-select-selector {
                background: rgba(255,255,255,0.06) !important;
                color: #ffffff !important;
                border-color: rgba(255,255,255,0.15) !important;
              }
              .ant-select-arrow, .ant-select-prefix {
                color: rgba(255,255,255,0.45) !important;
              }
              .ant-select-placeholder {
                color: rgba(255,255,255,0.45) !important;
              }
            `
          }} />
          {/* Route Selection */}
          <div>
            <div style={{ marginBottom: 8, fontWeight: 500, display: 'flex', alignItems: 'center', gap: 6, color: '#ffffff' }}>
              🚌 <Text style={{ color: '#ffffff' }}>Route</Text>
            </div>
            <Select
              className="white-placeholder-select"
              placeholder="Select a route..."
              value={selectedRoute}
              onChange={onRouteChange}
              style={{ width: '100%' }}
              options={routes.map(r => ({
                value: r.RouteName,
                label: `${r.RouteNo || r.RouteName} - ${r.SrcName || ''} → ${r.DesName || ''}`,
              }))}
              showSearch
              optionFilterProp="label"
              disabled={!isIdle && !isPaused}
            />
          </div>

          <Divider style={{ margin: '12px 0', borderColor: 'rgba(255,255,255,0.1)' }} />

          {/* Display Settings */}
          <div style={{ marginBottom: 4, fontWeight: 500, display: 'flex', alignItems: 'center', gap: 6, color: '#ffffff' }}>
            <SettingOutlined style={{ color: '#ffffff' }} /> <Text style={{ color: '#ffffff' }}>Display Settings</Text>
          </div>

          {/* Board Type Selection */}
          <div>
            <div style={{ marginBottom: 8, fontWeight: 500, fontSize: '13px', color: '#cccccc' }}>Board</div>
            <Select
              value={selectedBoardType}
              onChange={onBoardTypeChange}
              style={{ width: '100%' }}
              disabled={!isIdle && !isPaused}
            >
              {BOARD_TYPE_OPTIONS.map(opt => (
                <Option key={opt.value} value={opt.value}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: '16px' }}>{opt.icon}</span>
                    <Tag color={opt.color} style={{ flex: 1, textAlign: 'center' }}>{opt.label}</Tag>
                  </span>
                </Option>
              ))}
            </Select>
          </div>

          {/* Display Mode */}
          <div>
            <div style={{ marginBottom: 8, fontWeight: 500, fontSize: '13px', color: '#cccccc' }}>Mode</div>
            <Select
              value={selectedDisplayMode}
              onChange={onDisplayModeChange}
              style={{ width: '100%' }}
              disabled={!isIdle && !isPaused}
            >
              {DISPLAY_MODE_OPTIONS.map(opt => (
                <Option key={opt.value} value={opt.value}>{opt.label}</Option>
              ))}
            </Select>
          </div>

          <Divider style={{ margin: '12px 0', borderColor: 'rgba(255,255,255,0.1)' }} />

          {/* Speed Control */}
          <div>
            <div style={{ marginBottom: 8, fontWeight: 500, fontSize: '13px', color: '#cccccc' }}>Scroll Speed</div>
            <div className="simulation-speed-toggle-group">
              <Button
                block
                size="large"
                className={`simulation-speed-toggle ${!isFast ? 'simulation-speed-toggle--active' : ''}`}
                onClick={() => handleSpeedToggle('slow')}
                disabled={!sessionInitialized}
              >
                🐢 Slow
              </Button>
              <Button
                block
                size="large"
                className={`simulation-speed-toggle ${isFast ? 'simulation-speed-toggle--active simulation-speed-toggle--fast' : ''}`}
                onClick={() => handleSpeedToggle('fast')}
                disabled={!sessionInitialized}
              >
                � Fast
              </Button>
            </div>
          </div>

          {/* Language Selector */}
          {state.langCount > 1 && (
            <div>
              <div style={{ marginBottom: 8, fontWeight: 500, fontSize: '13px', color: '#cccccc' }}>Language</div>
              <Select
                value={langIndex}
                onChange={(v) => {
                  setLangIndex(v);
                  onLanguageChange(v);
                }}
                style={{ width: '100%' }}
              >
                {Array.from({ length: state.langCount }, (_, i) => (
                  <Option key={i} value={i}>
                    Language {i + 1}
                  </Option>
                ))}
              </Select>
            </div>
          )}

          <Divider style={{ margin: '12px 0', borderColor: 'rgba(255,255,255,0.1)' }} />

          {/* Control Buttons */}
          <Row gutter={[8, 8]}>
            <Col flex="2">
              <Button
                type="primary"
                icon={<PlayCircleOutlined />}
                onClick={handleStart}
                block
                size="large"
                disabled={!selectedRoute || (isRunning && !isPaused)}
                style={{
                  color: '#ffffff',
                  borderColor: '#1890ff',
                  background: isRunning && isPaused ? '#52c41a' : '#1890ff',
                }}
              >
                {isIdle || !sessionInitialized ? '▶ Start' : isPaused ? '▶ Resume' : '● Running'}
              </Button>
            </Col>
            <Col flex="1">
              <Button
                icon={<PauseCircleOutlined />}
                onClick={onPause}
                block
                size="large"
                disabled={!isRunning}
                style={{
                  color: '#ffffff',
                  background: isPaused ? '#faad14' : 'rgba(255,255,255,0.08)',
                  border: '1px solid rgba(255,255,255,0.2)',
                }}
              >
                ⏸ Pause
              </Button>
            </Col>
            <Col flex="1">
              <Button
                danger
                icon={<StopOutlined />}
                onClick={handleStop}
                block
                size="large"
                disabled={!sessionInitialized}
                style={{
                  color: '#ffffff',
                  background: '#ff4d4f',
                  borderColor: '#ff4d4f',
                }}
              >
                ⏹ Stop
              </Button>
            </Col>
          </Row>

          {/* Session Info */}
          {sessionInitialized && (
            <div className="session-info-box">
              <Row gutter={[0, 8]}>
                <Col span={12}>
                  <Text type="secondary" style={{ fontSize: '11px', color:"white" }}>SESSION</Text>
                  <div><Tag color="default">{(state.id || '').slice(-6)}</Tag></div>
                </Col>
                <Col span={12}>
                  <Text type="secondary" style={{ fontSize: '11px', color:"white" }}>FRAME</Text>
                  <div><Text style={{ color: '#ff4444', fontWeight: 'bold' }}>#{state.frameCount || 0}</Text></div>
                </Col>
              </Row>
            </div>
          )}
        </Space>
      </Spin>
    </Card>
  );
};

export default SimulationControls;