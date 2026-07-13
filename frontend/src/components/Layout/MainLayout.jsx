import React, { useState } from 'react';
import { Layout, Menu, Button, Avatar, Dropdown, Space, Badge } from 'antd';
import {
  DashboardOutlined,
  DeploymentUnitOutlined,
  EnvironmentOutlined,
  LaptopOutlined,
  MessageOutlined,
  GroupOutlined,
  DownloadOutlined,
  SettingOutlined,
  ThunderboltOutlined,
  GoogleOutlined,
  PushpinOutlined,
  UserOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
} from '@ant-design/icons';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';

const { Header, Sider, Content } = Layout;

const MainLayout = () => {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();

  // Menu items configuration
  const menuItems = [
    { key: '/dashboard', icon: <DashboardOutlined />, label: 'Dashboard' },
    { key: '/routes', icon: <DeploymentUnitOutlined />, label: 'Routes' },
    { key: '/stations', icon: <EnvironmentOutlined />, label: 'Stations' },
    { key: '/displays', icon: <LaptopOutlined />, label: 'Displays' },
    { key: '/slogans', icon: <MessageOutlined />, label: 'Slogans' },
    { key: '/groups', icon: <GroupOutlined />, label: 'Groups' },
    { key: '/export', icon: <DownloadOutlined />, label: 'Export Files' },
    { key: '/simulation', icon: <ThunderboltOutlined />, label: 'Simulation' },
    { key: '/gps-data', icon: <GoogleOutlined />, label: 'GPS Data' },
    { key: '/cur-nxt-arr', icon: <PushpinOutlined />, label: 'Stop Labels' },
    { key: '/settings', icon: <SettingOutlined />, label: 'Settings' },
  ];

  const userMenuItems = [
    { key: 'profile', icon: <UserOutlined />, label: 'Profile' },
    { type: 'divider' },
    { key: 'logout', icon: <LogoutOutlined />, danger: true, onClick: logout, label: 'Logout' },
  ];

  const handleMenuClick = ({ key }) => navigate(key);

  return (
    <Layout style={{ height: '100vh', overflow: 'hidden' }}>
      <motion.div
        initial={false}
        animate={{ width: collapsed ? 80 : 240 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      >
        <Sider
          trigger={null}
          collapsible
          collapsed={collapsed}
          style={{
            height: '100vh',
            overflowY: 'auto',
            flexShrink: 0,
            background: 'linear-gradient(180deg, #0f0c29 0%, #1a1a2e 50%, #16213e 100%)',
            boxShadow: '4px 0 20px rgba(0,0,0,0.15)',
            borderRight: '1px solid rgba(102,126,234,0.1)',
          }}
        >
          {/* Logo */}
          <motion.div
            style={{
              height: 64,
              display: 'flex',
              alignItems: 'center',
              justifyContent: collapsed ? 'center' : 'flex-start',
              padding: collapsed ? '0 16px' : '0 20px',
              cursor: 'pointer',
            }}
            whileHover={{ backgroundColor: 'rgba(102,126,234,0.1)' }}
            onClick={() => navigate('/dashboard')}
          >
            <motion.div
              whileHover={{ scale: 1.1 }}
              transition={{ type: 'spring', stiffness: 400 }}
            >
              <img
                src="/assets/route logo.webp"
                alt="Logo"
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 8,
                  objectFit: 'contain',
                  flexShrink: 0,
                }}
              />
            </motion.div>
            {!collapsed && (
              <motion.span
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                style={{
                  marginLeft: 12, color: '#fff', fontSize: 18, fontWeight: 700,
                  background: 'linear-gradient(135deg, #667eea, #a78bfa)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                BRIS
              </motion.span>
            )}
          </motion.div>

          {/* Menu */}
          <Menu
            mode="inline"
            selectedKeys={[location.pathname]}
            items={menuItems}
            onClick={handleMenuClick}
            style={{
              background: 'transparent',
              border: 'none',
              padding: '8px 8px',
            }}
            theme="dark"
            className="main-menu"
          />
        </Sider>
      </motion.div>

      <Layout style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {/* Header */}
        <Header style={{
          padding: '0 24px',
          background: 'rgba(255,255,255,0.95)',
          backdropFilter: 'blur(10px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
          borderBottom: '1px solid rgba(102,126,234,0.08)',
          flexShrink: 0,
          zIndex: 10,
        }}>
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Button
              type="text"
              icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => setCollapsed(!collapsed)}
              style={{ fontSize: 18, color: '#333' }}
            />
          </motion.div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <Badge count={0} size="small">
              <Button type="text" icon={<ThunderboltOutlined style={{ color: '#667eea', fontSize: 18 }} />} />
            </Badge>
            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
              <motion.div style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, padding: '4px 12px', borderRadius: 8 }} whileHover={{ backgroundColor: 'rgba(102,126,234,0.08)' }}>
                <Avatar
                  icon={<UserOutlined />}
                  style={{
                    backgroundColor: 'transparent',
                    background: 'linear-gradient(135deg, #667eea, #764ba2)',
                    boxShadow: '0 2px 8px rgba(102,126,234,0.3)',
                  }}
                />
                <span style={{ fontSize: 14, fontWeight: 500, color: '#333' }}>
                  {user?.username || 'User'}
                </span>
              </motion.div>
            </Dropdown>
          </div>
        </Header>

        {/* Content */}
        <Content style={{
          margin: '16px',
          background: '#f0f2f5',
          borderRadius: 12,
          flex: 1,
          overflow: 'auto',
          minHeight: 0,
        }}>
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25, ease: 'easeInOut' }}
              style={{
                padding: '20px',
                background: '#fff',
                borderRadius: 12,
                minHeight: '100%',
                boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
              }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </Content>
      </Layout>

      <style>{`
        .main-menu .ant-menu-item {
          margin: 2px 8px !important;
          border-radius: 8px !important;
          transition: all 0.2s ease !important;
        }
        .main-menu .ant-menu-item:hover {
          background: rgba(102,126,234,0.15) !important;
        }
        .main-menu .ant-menu-item-selected {
          background: linear-gradient(135deg, #667eea, #764ba2) !important;
          box-shadow: 0 2px 8px rgba(102,126,234,0.3) !important;
        }
        .main-menu .ant-menu-item-selected::after {
          display: none !important;
        }
        .main-menu .ant-menu-item-selected .anticon,
        .main-menu .ant-menu-item-selected .ant-typography {
          color: #fff !important;
        }
        .ant-layout-sider-children::-webkit-scrollbar {
          width: 4px;
        }
        .ant-layout-sider-children::-webkit-scrollbar-thumb {
          background: rgba(255,255,255,0.1);
          border-radius: 4px;
        }
        /* Force white text on all primary buttons */
        .ant-btn-primary,
        .ant-btn-primary:hover,
        .ant-btn-primary:active,
        .ant-btn-primary:focus {
          color: #fff !important;
        }
        .ant-btn-primary .anticon {
          color: #fff !important;
        }
      `}</style>
    </Layout>
  );
};

export default MainLayout;