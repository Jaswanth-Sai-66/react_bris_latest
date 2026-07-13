import React, { useState, useEffect } from 'react';
import { Form, Input, Button, Typography, App } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';

const { Title, Text } = Typography;

const bgImage = '../../../public/assets/image1.jpg';

const Login = () => {
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { login } = useAuth();
  const { message } = App.useApp();
  const navigate = useNavigate();

  useEffect(() => setMounted(true), []);

  const handleLogin = async (values) => {
    setLoading(true);
    const success = await login(values.login, values.password);
    setLoading(false);
    if (success) {
      navigate('/dashboard');
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { duration: 0.6, staggerChildren: 0.1 } },
  };

  const cardVariants = {
    hidden: { opacity: 0, y: 40, scale: 0.95 },
    visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: 'easeOut' } },
  };

  const floatAnimation = {
    animate: { y: [0, -15, 0], transition: { duration: 4, repeat: Infinity, ease: 'easeInOut' } },
  };

  const floatAnimation2 = {
    animate: { y: [0, 20, 0], x: [0, -10, 0], transition: { duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 1 } },
  };

  return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '100vh',
      backgroundImage: `linear-gradient(135deg, rgba(0, 51, 102, 0.5) 0%, rgba(0, 102, 153, 0.4) 50%, rgba(0, 153, 204, 0.3) 100%), url(${bgImage}), linear-gradient(135deg, #003366 0%, #006699 50%, #0099CC 100%)`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundAttachment: 'fixed',
      backgroundRepeat: 'no-repeat',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Dark overlay */}
      <div style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0, 0, 0, 0.45)', zIndex: 0 }} />

      <AnimatePresence>
        {mounted && (
          <motion.div variants={containerVariants} initial="hidden" animate="visible" exit="hidden">
            <motion.div variants={cardVariants} style={{
              width: 420,
              borderRadius: 20,
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.15) 0%, rgba(255, 255, 255, 0.05) 100%)',
              backdropFilter: 'blur(30px) saturate(180%)',
              WebkitBackdropFilter: 'blur(30px) saturate(180%)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              borderTop: '1px solid rgba(255, 255, 255, 0.4)',
              borderLeft: '1px solid rgba(255, 255, 255, 0.4)',
              boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37), 0 0 80px rgba(255, 255, 255, 0.05) inset, 0 2px 8px rgba(255, 255, 255, 0.1) inset',
              padding: '40px 36px',
              position: 'relative',
              zIndex: 1,
            }}>
              {/* Logo area */}
              <motion.div style={{ textAlign: 'center', marginBottom: 32 }} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.3, type: 'spring', stiffness: 200 }}>
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <img
                    src="/assets/route logo.webp"
                    alt="Logo"
                    style={{
                      width: 64,
                      height: 64,
                      borderRadius: 16,
                      objectFit: 'contain',
                      marginBottom: 16,
                    }}
                  />
                </motion.div>
                <Title level={2} style={{ marginBottom: 4, color: '#fff' }}>BRIS</Title>
                <Text style={{ fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>Bus Route Information System</Text>
              </motion.div>

              <Form
                name="login"
                initialValues={{ remember: true }}
                onFinish={handleLogin}
                layout="vertical"
                size="large"
                requiredMark={false}
              >
                <Form.Item name="login" rules={[{ required: true, message: 'Please enter your email or username' }]}>
                  <Input
                    prefix={<UserOutlined style={{ color: 'rgba(255,255,255,0.8)' }} />}
                    placeholder="Email or Username"
                    autoComplete="username"
                    style={{ borderRadius: 12, height: 48, border: '1px solid rgba(255,255,255,0.25)', backgroundColor: 'rgba(255,255,255,0.08)', color: '#fff', backdropFilter: 'blur(10px)' }}
                    onFocus={(e) => { e.target.style.borderColor = 'rgba(255,255,255,0.7)'; e.target.style.boxShadow = '0 0 0 3px rgba(255,255,255,0.15), 0 0 20px rgba(255,255,255,0.1) inset'; e.target.style.backgroundColor = 'rgba(255,255,255,0.12)'; }}
                    onBlur={(e) => { e.target.style.borderColor = 'rgba(255,255,255,0.25)'; e.target.style.boxShadow = 'none'; e.target.style.backgroundColor = 'rgba(255,255,255,0.08)'; }}
                  />
                </Form.Item>

                <Form.Item name="password" rules={[{ required: true, message: 'Please enter your password' }]}>
                  <Input.Password
                    prefix={<LockOutlined style={{ color: 'rgba(255,255,255,0.8)' }} />}
                    placeholder="Password"
                    autoComplete="current-password"
                    style={{ borderRadius: 12, height: 48, border: '1px solid rgba(255,255,255,0.25)', backgroundColor: 'rgba(255,255,255,0.08)', color: '#fff', backdropFilter: 'blur(10px)' }}
                    onFocus={(e) => { e.target.style.borderColor = 'rgba(255,255,255,0.7)'; e.target.style.boxShadow = '0 0 0 3px rgba(255,255,255,0.15), 0 0 20px rgba(255,255,255,0.1) inset'; e.target.style.backgroundColor = 'rgba(255,255,255,0.12)'; }}
                    onBlur={(e) => { e.target.style.borderColor = 'rgba(255,255,255,0.25)'; e.target.style.boxShadow = 'none'; e.target.style.backgroundColor = 'rgba(255,255,255,0.08)'; }}
                  />
                </Form.Item>

                <Form.Item style={{ marginTop: 8 }}>
                  <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}>
                    <Button
                      type="primary"
                      htmlType="submit"
                      loading={loading}
                      block
                      size="large"
                      style={{
                        height: 46,
                        borderRadius: 8,
                        background: 'linear-gradient(135deg, #667eea, #764ba2)',
                        border: 'none',
                        color: '#fff',
                        fontSize: 16,
                        fontWeight: 600,
                        boxShadow: '0 10px 15px rgba(216, 59, 11, 0.38)',
                      }}
                    >
                      Log In
                    </Button>
                  </motion.div>
                </Form.Item>

                <motion.div style={{ textAlign: 'center', marginTop: 8 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>
                  <Text style={{ fontSize: 12,fontWeight:800 ,color: 'rgba(252, 5, 5, 0.7)' }}>
                    Default: admin / user
                  </Text>
                </motion.div>
              </Form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Login;