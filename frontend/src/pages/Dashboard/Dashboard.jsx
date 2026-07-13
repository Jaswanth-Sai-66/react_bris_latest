import React, { useState, useEffect } from 'react';
import { Card, Col, Row, Progress, Skeleton, App, Button, Space } from 'antd';
import {
  AppstoreOutlined,
  EnvironmentOutlined,
  LaptopOutlined,
  MessageOutlined,
  DownloadOutlined,
  CheckCircleOutlined,
  RocketOutlined,
  ClusterOutlined,
  GlobalOutlined,
  BarChartOutlined,
  LineChartOutlined,
  CloudServerOutlined,
  DatabaseOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area } from 'recharts';
import api from '../../services/api';
import { hardwareApi } from '../../services/api';

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalRoutes: 0, totalStations: 0, activeDisplays: 0, totalSlogans: 0,
    totalGroups: 0, totalGpsData: 0,
  });
  const [displayTypes, setDisplayTypes] = useState([]);
  const [routeSummary, setRouteSummary] = useState([]);
  const [displayDataRaw, setDisplayDataRaw] = useState([]);
  const [loading, setLoading] = useState(true);
  const [systemHealth, setSystemHealth] = useState({
    api: { status: 'unknown', responseTime: 0 },
    database: { status: 'unknown', responseTime: 0 },
    hardware: { status: 'unknown', responseTime: 0 },
    lastChecked: null,
  });
  const { message } = App.useApp();
  const navigate = useNavigate();

  useEffect(() => {
    fetchDashboardStats();
    checkSystemHealth();
    const interval = setInterval(checkSystemHealth, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchDashboardStats = async () => {
    try {
      setLoading(true);
      const results = await Promise.allSettled([
        api.get('/routes'), api.get('/stations'), api.get('/displays'),
        api.get('/slogans'), api.get('/groups'), api.get('/gps-data'),
      ]);
      const newStats = {
        totalRoutes: 0, totalStations: 0, activeDisplays: 0, totalSlogans: 0,
        totalGroups: 0, totalGpsData: 0,
      };
      const errors = [];
      let allRoutes = [];
      let allDisplays = [];

      // Routes
      if (results[0].status === 'fulfilled') {
        const data = results[0].value?.data?.data;
        newStats.totalRoutes = data?.pagination?.total || (Array.isArray(data) ? data.length : 0);
        allRoutes = Array.isArray(data) ? data : (data?.results || []);
      } else { errors.push('Routes'); }

      // Stations
      if (results[1].status === 'fulfilled') {
        const data = results[1].value?.data?.data;
        newStats.totalStations = data?.pagination?.total || (Array.isArray(data) ? data.length : 0);
      } else { errors.push('Stations'); }

      // Displays
      if (results[2].status === 'fulfilled') {
        const data = results[2].value?.data?.data;
        allDisplays = Array.isArray(data) ? data : [];
        newStats.activeDisplays = allDisplays.filter(d => d.isActive || d.DataSave).length;
        setDisplayDataRaw(allDisplays);
        computeDisplayTypes(allDisplays);
      } else { errors.push('Displays'); }

      // Slogans
      if (results[3].status === 'fulfilled') {
        const data = results[3].value?.data?.data;
        newStats.totalSlogans = data?.pagination?.total || (Array.isArray(data) ? data.length : 0);
      } else { errors.push('Slogans'); }

      // Groups
      if (results[4].status === 'fulfilled') {
        const data = results[4].value?.data?.data;
        newStats.totalGroups = data?.pagination?.total || (Array.isArray(data) ? data.length : 0);
      } else { errors.push('Groups'); }

      // GPS Data
      if (results[5].status === 'fulfilled') {
        const data = results[5].value?.data?.data;
        newStats.totalGpsData = data?.pagination?.total || (Array.isArray(data) ? data.length : 0);
      } else { errors.push('GPS Data'); }

      // Build route summary - top routes by station count
      computeRouteSummary(allRoutes);

      setStats(newStats);
      if (errors.length > 0) message.warning(`Failed to load: ${errors.join(', ')}`);
    } catch (error) {
      message.error('Failed to load dashboard data');
    } finally { setLoading(false); }
  };

  const checkSystemHealth = async () => {
    const health = { api: { status: 'unknown', responseTime: 0 }, database: { status: 'unknown', responseTime: 0 }, hardware: { status: 'unknown', responseTime: 0 }, lastChecked: new Date() };

    // Check API service
    try {
      const start = Date.now();
      await api.get('/health');
      health.api = { status: 'success', responseTime: Date.now() - start };
    } catch { health.api = { status: 'error', responseTime: 0 }; }

    // Check database connectivity (ping routes API)
    try {
      const start = Date.now();
      await api.get('/routes', { params: { page: 1, pageSize: 1 } });
      health.database = { status: 'success', responseTime: Date.now() - start };
    } catch { health.database = { status: 'error', responseTime: 0 }; }

    // Check hardware status
    try {
      const start = Date.now();
      const res = await hardwareApi.getStatus();
      health.hardware = { status: res.data?.status === 'connected' ? 'success' : 'unknown', responseTime: Date.now() - start };
    } catch { health.hardware = { status: 'error', responseTime: 0 }; }

    setSystemHealth(health);
  };

  const computeDisplayTypes = (displays) => {
    const front = displays.filter(d => d.boardType === 'Front' || d.BoardType === 'Front' || d.frontBoard || d.FrontBoard).length;
    const side = displays.filter(d => d.boardType === 'Side' || d.BoardType === 'Side' || d.sideBoard || d.SideBoard).length;
    const rear = displays.filter(d => d.boardType === 'Rear' || d.BoardType === 'Rear' || d.rearBoard || d.RearBoard).length;
    const other = displays.length - front - side - rear;
    const types = [
      { name: 'Front Boards', value: front, color: '#667eea' },
      { name: 'Side Boards', value: side, color: '#10b981' },
      { name: 'Rear Boards', value: rear, color: '#f59e0b' },
    ];
    if (other > 0) types.push({ name: 'Other', value: other, color: '#94a3b8' });
    setDisplayTypes(types);
  };

  const computeRouteSummary = (routes) => {
    if (!routes || !routes.length) {
      setRouteSummary([]);
      return;
    }
    const summary = routes
      .map(r => ({
        name: (r.RouteName || r.routeName || r.name || 'Unknown').substring(0, 15),
        stations: r.StationCount || r.stationCount || r.station_count || 0,
        gpsPoints: r.GPSCount || r.gpsCount || 0,
      }))
      .sort((a, b) => b.stations - a.stations)
      .slice(0, 8);
    setRouteSummary(summary);
  };

  const containerVariants = {
    visible: { transition: { staggerChildren: 0.08 } },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' } },
  };

  if (loading) {
    return (
      <div style={{ padding: 24 }}>
        <Skeleton active paragraph={{ rows: 4 }} />
      </div>
    );
  }

  const statCards = [
    { title: 'Total Routes', value: stats.totalRoutes, icon: <AppstoreOutlined />, color: '#fff', gradient: 'linear-gradient(135deg, #667eea, #764ba2)', shadow: '0 8px 25px rgba(102,126,234,0.3)', route: '/routes' },
    { title: 'Total Stations', value: stats.totalStations, icon: <EnvironmentOutlined />, color: '#fff', gradient: 'linear-gradient(135deg, #10b981, #059669)', shadow: '0 8px 25px rgba(16,185,129,0.3)', route: '/stations' },
    { title: 'Active Displays', value: stats.activeDisplays, icon: <LaptopOutlined />, color: '#fff', gradient: 'linear-gradient(135deg, #f59e0b, #d97706)', shadow: '0 8px 25px rgba(245,158,11,0.3)', route: '/displays' },
    { title: 'Total Slogans', value: stats.totalSlogans, icon: <MessageOutlined />, color: '#fff', gradient: 'linear-gradient(135deg, #8b5cf6, #7c3aed)', shadow: '0 8px 25px rgba(139,92,246,0.3)', route: '/slogans' },
    { title: 'Route Groups', value: stats.totalGroups, icon: <ClusterOutlined />, color: '#fff', gradient: 'linear-gradient(135deg, #14b8a6, #0d9488)', shadow: '0 8px 25px rgba(20,184,166,0.3)', route: '/groups' },
    { title: 'GPS Data Points', value: stats.totalGpsData, icon: <GlobalOutlined />, color: '#fff', gradient: 'linear-gradient(135deg, #ef4444, #dc2626)', shadow: '0 8px 25px rgba(239,68,68,0.3)', route: '/gps' },
  ];

  const chartData = [
    { name: 'Routes', count: stats.totalRoutes, fill: '#667eea' },
    { name: 'Stations', count: stats.totalStations, fill: '#10b981' },
    { name: 'Displays', count: stats.activeDisplays, fill: '#f59e0b' },
    { name: 'Slogans', count: stats.totalSlogans, fill: '#8b5cf6' },
    { name: 'Groups', count: stats.totalGroups, fill: '#14b8a6' },
  ];

  const trendData = [
    { name: 'Routes', value: stats.totalRoutes },
    { name: 'Stations', value: stats.totalStations },
    { name: 'Displays', value: stats.activeDisplays },
    { name: 'Slogans', value: stats.totalSlogans },
    { name: 'Groups', value: stats.totalGroups },
    { name: 'GPS', value: stats.totalGpsData },
  ];

  const quickActions = [
    { title: 'Manage Routes', icon: <AppstoreOutlined />, desc: 'Add, edit, and configure bus routes', color: '#667eea', route: '/routes' },
    { title: 'Configure Displays', icon: <LaptopOutlined />, desc: 'Set up front, side, and rear boards', color: '#f59e0b', route: '/displays' },
    { title: 'Export Route Files', icon: <DownloadOutlined />, desc: 'Generate FDB, SDB, RDB packets', color: '#10b981', route: '/export' },
    { title: 'Run Simulation', icon: <RocketOutlined />, desc: 'Test routes on LED matrix', color: '#8b5cf6', route: '/simulation' },
  ];

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div style={{
          background: '#fff', padding: 10, borderRadius: 8,
          boxShadow: '0 4px 15px rgba(0,0,0,0.1)', border: '1px solid #f0f0f0',
        }}>
          <p style={{ margin: 0, fontWeight: 600, fontSize: 13 }}>{label}</p>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#666' }}>
            Count: <strong>{payload[0].value}</strong>
          </p>
        </div>
      );
    }
    return null;
  };

  const DonutTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div style={{
          background: '#fff', padding: 10, borderRadius: 8,
          boxShadow: '0 4px 15px rgba(0,0,0,0.1)', border: '1px solid #f0f0f0',
        }}>
          <p style={{ margin: 0, fontWeight: 600, fontSize: 13 }}>{payload[0].name}</p>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#666' }}>
            Count: <strong>{payload[0].value}</strong>
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" style={{ padding: '0 0 20px 0' }}>
      {/* Header */}
      <motion.div variants={itemVariants} style={{ marginBottom: 28 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: '#1a1a2e' }}>Dashboard</h2>
            <p style={{ margin: '4px 0 0', color: '#888', fontSize: 14 }}>Welcome back! Here's your system overview.</p>
          </div>
          <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
            <Button
              type="primary"
              icon={<RocketOutlined />}
              onClick={() => navigate('/simulation')}
              style={{
                background: 'linear-gradient(135deg, #667eea, #764ba2)',
                border: 'none',
                borderRadius: 8,
                color: '#fff',
                height: 40,
                fontWeight: 500,
                boxShadow: '0 4px 15px rgba(102,126,234,0.3)',
              }}
            >
              Launch Simulation
            </Button>
          </motion.div>
        </div>
      </motion.div>

      {/* Gradient Stat Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 28 }}>
        {statCards.map((stat, i) => (
          <Col xs={24} sm={12} lg={8} xl={4} key={stat.title}>
            <motion.div variants={itemVariants} whileHover={{ y: -6, transition: { duration: 0.2 } }}>
              <Card
                hoverable
                style={{
                  borderRadius: 14,
                  background: stat.gradient,
                  border: 'none',
                  boxShadow: stat.shadow,
                  height: '100%',
                }}
                styles={{ body: { padding: '22px 20px' } }}
                onClick={() => navigate(stat.route)}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', marginBottom: 6 }}>{stat.title}</div>
                    <div style={{ fontSize: 30, fontWeight: 700, color: '#fff' }}>{stat.value}</div>
                  </div>
                  <motion.div
                    style={{
                      width: 48, height: 48, borderRadius: 12,
                      background: 'rgba(255,255,255,0.2)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 22, color: '#fff',
                    }}
                    whileHover={{ scale: 1.15, rotate: 5 }}
                    transition={{ type: 'spring', stiffness: 300 }}
                  >
                    {stat.icon}
                  </motion.div>
                </div>
              </Card>
            </motion.div>
          </Col>
        ))}
      </Row>

      {/* Charts Row */}
      <Row gutter={[16, 16]} style={{ marginBottom: 28 }}>
        {/* Bar Chart - Entity Overview */}
        <Col xs={24} lg={12}>
          <motion.div variants={itemVariants}>
            <Card
              title={
                <span style={{ fontWeight: 600, fontSize: 16 }}>
                  <BarChartOutlined style={{ color: '#667eea', marginRight: 8 }} />
                  Entity Overview
                </span>
              }
              style={{ borderRadius: 12, border: '1px solid #e8e8e8', boxShadow: '0 2px 12px rgba(0,0,0,0.08)', height: '100%' }}
              styles={{ header: { background: 'linear-gradient(to right, #f8f9ff, #fff)', borderBottom: '1px solid #f0f0f0', padding: '0 24px' }, body: { padding: 24 } }}
            >
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" fontSize={12} tick={{ fill: '#888' }} />
                  <YAxis fontSize={12} tick={{ fill: '#888' }} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(102,126,234,0.05)' }} />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={48}>
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Card>
          </motion.div>
        </Col>

        {/* Donut Chart - Display Distribution */}
        <Col xs={24} lg={12}>
          <motion.div variants={itemVariants}>
            <Card
              title={
                <span style={{ fontWeight: 600, fontSize: 16 }}>
                  <LineChartOutlined style={{ color: '#8b5cf6', marginRight: 8 }} />
                  Display Board Distribution
                </span>
              }
              style={{ borderRadius: 12, border: '1px solid #e8e8e8', boxShadow: '0 2px 12px rgba(0,0,0,0.08)', height: '100%' }}
              styles={{ header: { background: 'linear-gradient(to right, #f8f9ff, #fff)', borderBottom: '1px solid #f0f0f0', padding: '0 24px' }, body: { padding: 24 } }}
            >
              {displayTypes.length > 0 && displayTypes.every(d => d.value === 0) ? (
                <div style={{ textAlign: 'center', padding: '60px 0', color: '#bbb' }}>
                  <LaptopOutlined style={{ fontSize: 32, marginBottom: 12 }} />
                  <p style={{ margin: 0 }}>No display data available</p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie
                      data={displayTypes}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {displayTypes.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<DonutTooltip />} />
                    <Legend
                      verticalAlign="bottom"
                      height={36}
                      iconType="circle"
                      formatter={(value) => <span style={{ fontSize: 12, color: '#555' }}>{value}</span>}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </Card>
          </motion.div>
        </Col>
      </Row>

      {/* Route Summary & Trend Chart */}
      <Row gutter={[16, 16]} style={{ marginBottom: 28 }}>
        {/* System Overview - Area Chart */}
        <Col xs={24} lg={12}>
          <motion.div variants={itemVariants}>
            <Card
              title={
                <span style={{ fontWeight: 600, fontSize: 16 }}>
                  <LineChartOutlined style={{ color: '#10b981', marginRight: 8 }} />
                  System Overview
                </span>
              }
              style={{ borderRadius: 12, border: '1px solid #e8e8e8', boxShadow: '0 2px 12px rgba(0,0,0,0.08)', height: '100%' }}
              styles={{ header: { background: 'linear-gradient(to right, #f8f9ff, #fff)', borderBottom: '1px solid #f0f0f0', padding: '0 24px' }, body: { padding: 24 } }}
            >
              <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={trendData}>
                  <defs>
                    <linearGradient id="colorVal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#667eea" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#667eea" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" fontSize={12} tick={{ fill: '#888' }} />
                  <YAxis fontSize={12} tick={{ fill: '#888' }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="#667eea"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#colorVal)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </Card>
          </motion.div>
        </Col>

        {/* Route Summary */}
        <Col xs={24} lg={12}>
          <motion.div variants={itemVariants}>
            <Card
              title={
                <span style={{ fontWeight: 600, fontSize: 16 }}>
                  <AppstoreOutlined style={{ color: '#f59e0b', marginRight: 8 }} />
                  Top Routes by Stations
                </span>
              }
              style={{ borderRadius: 12, border: '1px solid #e8e8e8', boxShadow: '0 2px 12px rgba(0,0,0,0.08)', height: '100%' }}
              styles={{ header: { background: 'linear-gradient(to right, #f8f9ff, #fff)', borderBottom: '1px solid #f0f0f0', padding: '0 24px' }, body: { padding: 0 } }}
            >
              {routeSummary.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 0', color: '#bbb' }}>
                  <AppstoreOutlined style={{ fontSize: 32, marginBottom: 12 }} />
                  <p style={{ margin: 0 }}>No route data available</p>
                </div>
              ) : (
                <div style={{ maxHeight: 240, overflowY: 'auto' }}>
                  {routeSummary.map((route, i) => (
                    <motion.div
                      key={`${route.name}-${i}`}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.3 + i * 0.05 }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '12px 24px',
                        borderBottom: i < routeSummary.length - 1 ? '1px solid #f5f5f5' : 'none',
                        background: i % 2 === 0 ? '#fafafa' : '#fff',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{
                          width: 28, height: 28, borderRadius: 8,
                          background: 'linear-gradient(135deg, #667eea, #764ba2)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          color: '#fff', fontSize: 12, fontWeight: 700,
                        }}>
                          {i + 1}
                        </div>
                        <span style={{ fontSize: 13, fontWeight: 500, color: '#333' }}>{route.name}</span>
                      </div>
                      <div style={{
                        fontSize: 14, fontWeight: 700, color: '#667eea',
                        background: 'rgba(102,126,234,0.1)',
                        padding: '2px 10px', borderRadius: 10,
                      }}>
                        {route.stations} stops
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </Card>
          </motion.div>
        </Col>
      </Row>

      {/* System Status & Quick Actions */}
      <Row gutter={[16, 16]}>
        {/* System Status */}
        <Col xs={24} lg={12}>
          <motion.div variants={itemVariants}>
            <Card
              title={
                <span style={{ fontWeight: 600, fontSize: 16 }}>
                  <CheckCircleOutlined style={{ color: '#10b981', marginRight: 8 }} />
                  System Status
                </span>
              }
              style={{ borderRadius: 12, border: '1px solid #e8e8e8', boxShadow: '0 2px 12px rgba(0,0,0,0.08)', height: '100%' }}
              styles={{ header: { background: 'linear-gradient(to right, #f8f9ff, #fff)', borderBottom: '1px solid #f0f0f0', padding: '0 24px' }, body: { padding: 24 } }}
            >
              {(() => {
                const statusIcon = (status) => {
                  if (status === 'success') return <CheckCircleOutlined style={{ color: '#10b981', fontSize: 16 }} />;
                  if (status === 'error') return <span style={{ color: '#ef4444', fontSize: 16 }}>✕</span>;
                  return <span style={{ color: '#f59e0b', fontSize: 16 }}>⏳</span>;
                };
                const strokeColor = (status) => status === 'success' ? '#10b981' : status === 'error' ? '#ef4444' : '#f59e0b';
                const items = [
                  { label: 'API Service', key: 'api', icon: <CloudServerOutlined /> },
                  { label: 'Database Connection', key: 'database', icon: <DatabaseOutlined /> },
                  { label: 'Hardware', key: 'hardware', icon: <ThunderboltOutlined /> },
                ];
                return items.map((item, i) => {
                  const h = systemHealth[item.key];
                  return (
                    <motion.div
                      key={item.label}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.5 + i * 0.1 }}
                      style={{ marginBottom: i < 2 ? 20 : 0 }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <span style={{ fontSize: 14, fontWeight: 500, color: '#444', display: 'flex', alignItems: 'center', gap: 8 }}>
                          {item.icon} {item.label} {statusIcon(h.status)}
                        </span>
                        <span style={{ fontSize: 12, color: h.status === 'success' ? '#10b981' : h.status === 'error' ? '#ef4444' : '#f59e0b', fontWeight: 600 }}>
                          {h.status === 'unknown' ? 'Checking...' : `${h.responseTime}ms`}
                        </span>
                      </div>
                      <Progress percent={h.status === 'success' ? 100 : h.status === 'error' ? 0 : 50} status={h.status} strokeColor={strokeColor(h.status)} size={8} />
                    </motion.div>
                  );
                });
              })()}

              <div style={{ marginTop: 12, textAlign: 'right' }}>
                <span style={{ fontSize: 11, color: '#aaa' }}>
                  {systemHealth.lastChecked ? `Last checked: ${systemHealth.lastChecked.toLocaleTimeString()}` : 'Checking...'}
                </span>
              </div>

              <div style={{ marginTop: 24, padding: '16px 0 0', borderTop: '1px solid #f0f0f0' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  {[
                    { label: 'Total Entities', value: stats.totalRoutes + stats.totalStations + stats.activeDisplays + stats.totalSlogans + stats.totalGroups + stats.totalGpsData, icon: <ClusterOutlined /> },
                    { label: 'Data Sources', value: 6, icon: <GlobalOutlined /> },
                  ].map((item, i) => (
                    <motion.div
                      key={item.label}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.8 + i * 0.1 }}
                      style={{
                        padding: 14,
                        borderRadius: 10,
                        background: '#f8f9ff',
                        textAlign: 'center',
                      }}
                    >
                      <div style={{ fontSize: 18, color: '#667eea', marginBottom: 4 }}>{item.icon}</div>
                      <div style={{ fontSize: 20, fontWeight: 700, color: '#1a1a2e' }}>{item.value}</div>
                      <div style={{ fontSize: 11, color: '#888' }}>{item.label}</div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </Card>
          </motion.div>
        </Col>

        {/* Quick Actions */}
        <Col xs={24} lg={12}>
          <motion.div variants={itemVariants}>
            <Card
              title={<span style={{ fontWeight: 600, fontSize: 16 }}>Quick Actions</span>}
              style={{ borderRadius: 12, border: '1px solid #e8e8e8', boxShadow: '0 2px 12px rgba(0,0,0,0.08)', height: '100%' }}
              styles={{ header: { background: 'linear-gradient(to right, #f8f9ff, #fff)', borderBottom: '1px solid #f0f0f0', padding: '0 24px' }, body: { padding: 24 } }}
            >
              <Space direction="vertical" style={{ width: '100%' }} size={12}>
                {quickActions.map((action, i) => (
                  <motion.div
                    key={action.title}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.5 + i * 0.1 }}
                    whileHover={{ x: 4 }}
                  >
                    <Button
                      block
                      onClick={() => navigate(action.route)}
                      style={{
                        height: 52,
                        borderRadius: 10,
                        textAlign: 'left',
                        padding: '0 20px',
                        border: '1px solid rgba(0,0,0,0.06)',
                        boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
                        transition: 'all 0.2s ease',
                      }}
                      icon={
                        <span style={{
                          width: 36, height: 36, borderRadius: 8, display: 'inline-flex',
                          alignItems: 'center', justifyContent: 'center',
                          background: `${action.color}15`, color: action.color, fontSize: 16,
                        }}>
                          {action.icon}
                        </span>
                      }
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{action.title}</div>
                        <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>{action.desc}</div>
                      </div>
                    </Button>
                  </motion.div>
                ))}
              </Space>
            </Card>
          </motion.div>
        </Col>
      </Row>
    </motion.div>
  );
};

export default Dashboard;