import React, { useState, useEffect } from 'react';
import { Card, Form, Input, InputNumber, Select, Switch, Button, Divider, App, Space, Tabs } from 'antd';
import { SaveOutlined, ReloadOutlined } from '@ant-design/icons';
import { settingsApi, hardwareApi, fontConfigApi } from '../../services/api';
import { getLanguageFullName, getFontConfigByCode, getLanguageCodeByName, FONT_NAMES } from '../../utils/constants';
import { motion } from 'framer-motion';

const { Option } = Select;

const Settings = () => {
  const [form] = Form.useForm();
  const [hardwareForm] = Form.useForm();
  const [fontForm] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [fontLoading, setFontLoading] = useState(false);
  const [hardwareStatus, setHardwareStatus] = useState(null);
  const [fontConfig, setFontConfig] = useState(null);
  const { message } = App.useApp();

  const containerVariants = {
    visible: { transition: { staggerChildren: 0.08 } },
  };
  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.35 } },
  };

  // Watch regional language fields to update labels dynamically
  const regional1Name = Form.useWatch('regional1Name', form);
  const regional2Name = Form.useWatch('regional2Name', form);

  const regional1Label = (regional1Name && (getLanguageFullName(regional1Name) || 'Regional Language 1')) || 'Regional Language 1';
  const regional2Label = (regional2Name && (getLanguageFullName(regional2Name) || 'Regional Language 2')) || 'Regional Language 2';

  useEffect(() => {
    fetchSettings();
    fetchHardwareStatus();
    fetchFontConfig();
  }, []);

  // Fetch current settings
  const fetchSettings = async () => {
    try {
      const [settingsResponse, languagesResponse] = await Promise.all([
        settingsApi.get(),
        settingsApi.getLanguages(),
      ]);
      if (settingsResponse.data.success) {
        form.setFieldsValue(settingsResponse.data.data);
      }
      if (languagesResponse.data.success && languagesResponse.data.data) {
        const langData = languagesResponse.data.data;
        // Only set regional1Name if we have a valid language code
        if (langData.chkLang1 && langData.lang1 && langData.lang1Code) {
          form.setFieldsValue({ regional1Name: langData.lang1Code });
        }
        if (langData.chkLang2 && langData.lang2 && langData.lang2Code) {
          form.setFieldsValue({ regional2Name: langData.lang2Code });
        }
        form.setFieldsValue({ showRegional1: langData.chkLang1 });
        form.setFieldsValue({ showRegional2: langData.chkLang2 });
      }
    } catch (error) {
      console.error('Error fetching settings:', error);
    }
  };

  // Fetch hardware status
  const fetchHardwareStatus = async () => {
    try {
      const response = await hardwareApi.getStatus();
      if (response.data.success) {
        setHardwareStatus(response.data.data);
        hardwareForm.setFieldsValue(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching hardware status:', error);
    }
  };

  // Save settings
  const handleSave = async (values) => {
    setLoading(true);
    try {
      const response = await settingsApi.save(values);
      if (response.data.success) {
        // Also save language details to the database
        const languagePayload = {
          chkLang1: !!values.showRegional1 && !!values.regional1Name,
          lang1: values.regional1Name ? getLanguageFullName(values.regional1Name) || values.regional1Name : '',
          lang1Code: values.regional1Name || null,
          chkLang2: !!values.showRegional2 && !!values.regional2Name,
          lang2: values.regional2Name ? getLanguageFullName(values.regional2Name) || values.regional2Name : '',
          lang2Code: values.regional2Name || null,
        };
        await settingsApi.saveLanguages(languagePayload);
        message.success('Settings saved successfully!');
      }
    } catch (error) {
      message.error('Failed to save settings');
      console.error('Error saving settings:', error);
    } finally {
      setLoading(false);
    }
  };

  // Save hardware settings
  const handleHardwareSave = async (values) => {
    setLoading(true);
    try {
      const response = await hardwareApi.connect(values);
      if (response.data.success) {
        message.success('Hardware settings saved successfully!');
        fetchHardwareStatus();
      }
    } catch (error) {
      message.error('Failed to save hardware settings');
      console.error('Error saving hardware settings:', error);
    } finally {
      setLoading(false);
    }
  };

  // Test hardware connection
  const handleTestConnection = async () => {
    try {
      const values = await hardwareForm.validateFields();
      const response = await hardwareApi.connect(values);
      if (response.data.success) {
        message.success('Hardware connection successful!');
        fetchHardwareStatus();
      }
    } catch (error) {
      message.error('Failed to connect to hardware');
      console.error('Error testing connection:', error);
    }
  };

  // Disconnect hardware
  const handleDisconnect = async () => {
    try {
      const response = await hardwareApi.disconnect();
      if (response.data.success) {
        message.success('Hardware disconnected successfully!');
        setHardwareStatus(null);
      }
    } catch (error) {
      message.error('Failed to disconnect hardware');
      console.error('Error disconnecting:', error);
    }
  };

  // Sync data to hardware
  const handleSyncData = async () => {
    setLoading(true);
    try {
      const response = await hardwareApi.syncData();
      if (response.data.success) {
        message.success('Data synchronized successfully!');
      }
    } catch (error) {
      message.error('Failed to sync data');
      console.error('Error syncing data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch font config
  const fetchFontConfig = async () => {
    try {
      const response = await fontConfigApi.get();
      if (response.data.success) {
        const data = response.data.data;
        setFontConfig(data);
        fontForm.setFieldsValue(data);

        // Auto-populate font defaults based on loaded language names
        // This ensures fonts are set correctly even when loading from database
        if (data.regional1Name) {
          const lang1Code = getLanguageCodeByName(data.regional1Name);
          const config1 = getFontConfigByCode(lang1Code);
          if (config1 && !data.regional1?.full_bold_font) {
            fontForm.setFieldsValue({
              'regional1.full_bold_font': config1.fontName,
              'regional1.full_bold_size': config1.boldSize,
              'regional1.full_bold_height': config1.heightOffsetBold,
              'regional1.full_reg_font': config1.fontName,
              'regional1.full_reg_size': config1.regularSize,
              'regional1.full_reg_height': config1.heightOffsetRegular,
              'regional1.half_bold_font': config1.fontName,
              'regional1.half_bold_size': config1.halfBoldSize,
              'regional1.half_bold_height': config1.heightOffsetHalfBold,
              'regional1.half_reg_font': config1.fontName,
              'regional1.half_reg_size': config1.halfRegularSize,
              'regional1.half_reg_height': config1.heightOffsetHalfReg,
            });
          }
        }
        if (data.regional2Name) {
          const lang2Code = getLanguageCodeByName(data.regional2Name);
          const config2 = getFontConfigByCode(lang2Code);
          if (config2 && !data.regional2?.full_bold_font) {
            fontForm.setFieldsValue({
              'regional2.full_bold_font': config2.fontName,
              'regional2.full_bold_size': config2.boldSize,
              'regional2.full_bold_height': config2.heightOffsetBold,
              'regional2.full_reg_font': config2.fontName,
              'regional2.full_reg_size': config2.regularSize,
              'regional2.full_reg_height': config2.heightOffsetRegular,
              'regional2.half_bold_font': config2.fontName,
              'regional2.half_bold_size': config2.halfBoldSize,
              'regional2.half_bold_height': config2.heightOffsetHalfBold,
              'regional2.half_reg_font': config2.fontName,
              'regional2.half_reg_size': config2.halfRegularSize,
              'regional2.half_reg_height': config2.heightOffsetHalfReg,
            });
          }
        }
        // Set English defaults if not loaded
        if (!data.english?.full_bold_font) {
          const engConfig = getFontConfigByCode('en');
          if (engConfig) {
            fontForm.setFieldsValue({
              'english.full_bold_font': engConfig.fontName,
              'english.full_bold_size': engConfig.boldSize,
              'english.full_bold_height': engConfig.heightOffsetBold,
              'english.full_reg_font': engConfig.fontName,
              'english.full_reg_size': engConfig.regularSize,
              'english.full_reg_height': engConfig.heightOffsetRegular,
              'english.half_bold_font': engConfig.fontName,
              'english.half_bold_size': engConfig.halfBoldSize,
              'english.half_bold_height': engConfig.heightOffsetHalfBold,
              'english.half_reg_font': engConfig.fontName,
              'english.half_reg_size': engConfig.halfRegularSize,
              'english.half_reg_height': engConfig.heightOffsetHalfReg,
            });
          }
        }
      }
    } catch (error) {
      console.error('Error fetching font config:', error);
    }
  };

  // Save font config
  const handleSaveFontConfig = async (values) => {
    setFontLoading(true);
    try {
      const response = await fontConfigApi.save(values);
      if (response.data.success) {
        message.success('Font configuration saved successfully!');
        setFontConfig(response.data.data);
      }
    } catch (error) {
      message.error('Failed to save font configuration');
      console.error('Error saving font config:', error);
    } finally {
      setFontLoading(false);
    }
  };

  // Auto-populate font settings when regional language is selected (matches .NET cmbReg1_SelectedIndexChanged / cmbReg2_SelectedIndexChanged)
  const handleRegionalLanguageChange = (channel, value) => {
    if (!value) return;
    // Accept both language code (e.g. 'hi') and language name (e.g. 'hindi', 'Hindi')
    const code = getLanguageCodeByName(value);
    const config = getFontConfigByCode(code);
    if (!config) return;
    const prefix = channel === 1 ? 'regional1' : 'regional2';
    fontForm.setFieldsValue({
      [`${prefix}.full_bold_font`]: config.fontName,
      [`${prefix}.full_bold_size`]: config.boldSize,
      [`${prefix}.full_bold_height`]: config.heightOffsetBold,
      [`${prefix}.full_reg_font`]: config.fontName,
      [`${prefix}.full_reg_size`]: config.regularSize,
      [`${prefix}.full_reg_height`]: config.heightOffsetRegular,
      [`${prefix}.half_bold_font`]: config.fontName,
      [`${prefix}.half_bold_size`]: config.halfBoldSize,
      [`${prefix}.half_bold_height`]: config.heightOffsetHalfBold,
      [`${prefix}.half_reg_font`]: config.fontName,
      [`${prefix}.half_reg_size`]: config.halfRegularSize,
      [`${prefix}.half_reg_height`]: config.heightOffsetHalfReg,
    });
  };

  // Auto-populate regional fonts when font config loads and includes language names
  useEffect(() => {
    if (!fontConfig) return;
    // Populate regional1 fonts based on language
    if (fontConfig.regional1Name) {
      const code1 = getLanguageCodeByName(fontConfig.regional1Name);
      const config1 = getFontConfigByCode(code1);
      if (config1) {
        fontForm.setFieldsValue({
          'regional1.full_bold_font': config1.fontName,
          'regional1.full_bold_size': config1.boldSize,
          'regional1.full_bold_height': config1.heightOffsetBold,
          'regional1.full_reg_font': config1.fontName,
          'regional1.full_reg_size': config1.regularSize,
          'regional1.full_reg_height': config1.heightOffsetRegular,
          'regional1.half_bold_font': config1.fontName,
          'regional1.half_bold_size': config1.halfBoldSize,
          'regional1.half_bold_height': config1.heightOffsetHalfBold,
          'regional1.half_reg_font': config1.fontName,
          'regional1.half_reg_size': config1.halfRegularSize,
          'regional1.half_reg_height': config1.heightOffsetHalfReg,
        });
      }
    }
    // Populate regional2 fonts based on language
    if (fontConfig.regional2Name) {
      const code2 = getLanguageCodeByName(fontConfig.regional2Name);
      const config2 = getFontConfigByCode(code2);
      if (config2) {
        fontForm.setFieldsValue({
          'regional2.full_bold_font': config2.fontName,
          'regional2.full_bold_size': config2.boldSize,
          'regional2.full_bold_height': config2.heightOffsetBold,
          'regional2.full_reg_font': config2.fontName,
          'regional2.full_reg_size': config2.regularSize,
          'regional2.full_reg_height': config2.heightOffsetRegular,
          'regional2.half_bold_font': config2.fontName,
          'regional2.half_bold_size': config2.halfBoldSize,
          'regional2.half_bold_height': config2.heightOffsetHalfBold,
          'regional2.half_reg_font': config2.fontName,
          'regional2.half_reg_size': config2.halfRegularSize,
          'regional2.half_reg_height': config2.heightOffsetHalfReg,
        });
      }
    }
    // Set English defaults
    {
      const engConfig = getFontConfigByCode('en');
      if (engConfig) {
        fontForm.setFieldsValue({
          'english.full_bold_font': engConfig.fontName,
          'english.full_bold_size': engConfig.boldSize,
          'english.full_bold_height': engConfig.heightOffsetBold,
          'english.full_reg_font': engConfig.fontName,
          'english.full_reg_size': engConfig.regularSize,
          'english.full_reg_height': engConfig.heightOffsetRegular,
          'english.half_bold_font': engConfig.fontName,
          'english.half_bold_size': engConfig.halfBoldSize,
          'english.half_bold_height': engConfig.heightOffsetHalfBold,
          'english.half_reg_font': engConfig.fontName,
          'english.half_reg_size': engConfig.halfRegularSize,
          'english.half_reg_height': engConfig.heightOffsetHalfReg,
        });
      }
    }
  }, [fontConfig]);

  const tabItems = [
    {
      key: 'general',
      label: 'General Settings',
      forceRender: true,
      children: (
        <Card>
          <Form
            form={form}
            layout="vertical"
            onFinish={handleSave}
            initialValues={{
              systemName: 'BRIS - Bus Route Information System',
              defaultLanguage: 'en',
              enableMultiLanguage: true,
              autoSave: true,
              gpsUpdateInterval: 5,
              displayRefreshRate: 1000,
            }}
          >
            <Divider orientation="left">System Configuration</Divider>
            
            <Form.Item
              name="systemName"
              label="System Name"
              rules={[{ required: true, message: 'Please enter system name' }]}
            >
              <Input placeholder="System name" />
            </Form.Item>

            <Form.Item
              name="defaultLanguage"
              label="Default Language"
              rules={[{ required: true }]}
            >
              <Select>
                <Option value="en">English</Option>
                <Option value="hi">Hindi (Regional 1)</Option>
                <Option value="te">Telugu (Regional 2)</Option>
                <Option value="ta">Tamil</Option>
                <Option value="kn">Kannada</Option>
              </Select>
            </Form.Item>

            <Form.Item
              name="enableMultiLanguage"
              label="Enable Multi-Language Support"
              valuePropName="checked"
            >
              <Switch />
            </Form.Item>

            <Divider orientation="left">Language Settings</Divider>

            <Form.Item
              name="regional1Name"
              label="Regional Language 1"
            >
              <Select placeholder="Select regional language 1" onChange={(v) => handleRegionalLanguageChange(1, v)}>
                <Option value="hi">Hindi (हिन्दी)</Option>
                <Option value="te">Telugu (తెలుగు)</Option>
                <Option value="ta">Tamil (தமிழ்)</Option>
                <Option value="kn">Kannada (ಕನ್ನಡ)</Option>
                <Option value="ml">Malayalam (മലയാളം)</Option>
                <Option value="mr">Marathi (मराठी)</Option>
                <Option value="bn">Bengali (বাংলা)</Option>
                <Option value="gu">Gujarati (ગુજરાતી)</Option>
                <Option value="pa">Punjabi (ਪੰਜਾਬੀ)</Option>
                <Option value="or">Odia (ଓଡ଼ିଆ)</Option>
                <Option value="ur">Urdu (اردو)</Option>
              </Select>
            </Form.Item>

            <Form.Item
              name="regional2Name"
              label="Regional Language 2"
            >
              <Select placeholder="Select regional language 2" onChange={(v) => handleRegionalLanguageChange(2, v)}>
                <Option value="hi">Hindi (हिन्दी)</Option>
                <Option value="te">Telugu (తెలుగు)</Option>
                <Option value="ta">Tamil (தமிழ்)</Option>
                <Option value="kn">Kannada (ಕನ್ನಡ)</Option>
                <Option value="ml">Malayalam (മലയാളം)</Option>
                <Option value="mr">Marathi (मराठी)</Option>
                <Option value="bn">Bengali (বাংলা)</Option>
                <Option value="gu">Gujarati (ગુજરાતી)</Option>
                <Option value="pa">Punjabi (ਪੰਜਾਬੀ)</Option>
                <Option value="or">Odia (ଓଡ଼ିଆ)</Option>
                <Option value="ur">Urdu (اردو)</Option>
              </Select>
            </Form.Item>

            <Form.Item
              name="showEnglish"
              label="Show English Text"
              valuePropName="checked"
            >
              <Switch defaultChecked />
            </Form.Item>

            <Form.Item
              name="showRegional1"
              label={`Show ${regional1Label} Text`}
              valuePropName="checked"
            >
              <Switch defaultChecked />
            </Form.Item>

            <Form.Item
              name="showRegional2"
              label={`Show ${regional2Label} Text`}
              valuePropName="checked"
            >
              <Switch />
            </Form.Item>

            <Divider orientation="left">GPS & Display Settings</Divider>

            <Form.Item
              name="gpsUpdateInterval"
              label="GPS Update Interval (seconds)"
            >
              <InputNumber min={1} max={60} style={{ width: '100%' }} />
            </Form.Item>

            <Form.Item
              name="displayRefreshRate"
              label="Display Refresh Rate (ms)"
            >
              <InputNumber min={100} max={5000} step={100} style={{ width: '100%' }} />
            </Form.Item>

            <Form.Item
              name="autoSave"
              label="Auto-save Configuration"
              valuePropName="checked"
            >
              <Switch />
            </Form.Item>

            <Form.Item>
              <Space>
                <Button 
                  type="primary" 
                  htmlType="submit" 
                  icon={<SaveOutlined />}
                  loading={loading}
                >
                  Save Settings
                </Button>
                <Button htmlType="reset" icon={<ReloadOutlined />}>
                  Reset
                </Button>
              </Space>
            </Form.Item>
          </Form>
        </Card>
      )
    },
    {
      key: 'hardware',
      label: 'Hardware Settings',
      forceRender: true,
      children: (
        <Card>
          <div style={{ marginBottom: 16 }}>
            <Space>
              <Button 
                type="primary" 
                onClick={handleTestConnection}
                disabled={hardwareStatus?.connected}
              >
                Test Connection
              </Button>
              <Button 
                danger 
                onClick={handleDisconnect}
                disabled={!hardwareStatus?.connected}
              >
                Disconnect
              </Button>
              <Button 
                type="default" 
                onClick={handleSyncData}
                loading={loading}
                disabled={!hardwareStatus?.connected}
              >
                Sync Data to Hardware
              </Button>
            </Space>
          </div>

          {hardwareStatus && (
            <div style={{ 
              padding: '12px', 
              background: hardwareStatus.connected ? '#f6ffed' : '#fff1f0',
              border: `1px solid ${hardwareStatus.connected ? '#b7eb8f' : '#ffccc7'}`,
              borderRadius: '4px',
              marginBottom: 16
            }}>
              <strong>Status:</strong> {hardwareStatus.connected ? 'Connected' : 'Disconnected'}
              {hardwareStatus.port && (
                <span style={{ marginLeft: 16 }}>
                  <strong>Port:</strong> {hardwareStatus.port}
                </span>
              )}
              {hardwareStatus.lastSync && (
                <span style={{ marginLeft: 16 }}>
                  <strong>Last Sync:</strong> {new Date(hardwareStatus.lastSync).toLocaleString()}
                </span>
              )}
            </div>
          )}

          <Form
            form={hardwareForm}
            layout="vertical"
            onFinish={handleHardwareSave}
            initialValues={{
              port: 'COM3',
              baudRate: 9600,
              dataBits: 8,
              stopBits: 1,
              parity: 'none',
              enableHardware: true,
            }}
          >
            <Divider orientation="left">Serial Port Configuration</Divider>

            <Form.Item
              name="port"
              label="COM Port"
              rules={[{ required: true, message: 'Please select COM port' }]}
            >
              <Select>
                <Option value="COM1">COM1</Option>
                <Option value="COM2">COM2</Option>
                <Option value="COM3">COM3</Option>
                <Option value="COM4">COM4</Option>
                <Option value="USB">USB Serial</Option>
              </Select>
            </Form.Item>

            <Form.Item
              name="baudRate"
              label="Baud Rate"
              rules={[{ required: true }]}
            >
              <Select>
                <Option value={4800}>4800</Option>
                <Option value={9600}>9600</Option>
                <Option value={19200}>19200</Option>
                <Option value={38400}>38400</Option>
                <Option value={115200}>115200</Option>
              </Select>
            </Form.Item>

            <Form.Item
              name="dataBits"
              label="Data Bits"
            >
              <Select>
                <Option value={7}>7</Option>
                <Option value={8}>8</Option>
              </Select>
            </Form.Item>

            <Form.Item
              name="stopBits"
              label="Stop Bits"
            >
              <Select>
                <Option value={1}>1</Option>
                <Option value={2}>2</Option>
              </Select>
            </Form.Item>

            <Form.Item
              name="parity"
              label="Parity"
            >
              <Select>
                <Option value="none">None</Option>
                <Option value="even">Even</Option>
                <Option value="odd">Odd</Option>
              </Select>
            </Form.Item>

            <Form.Item
              name="enableHardware"
              label="Enable Hardware Communication"
              valuePropName="checked"
            >
              <Switch />
            </Form.Item>

            <Form.Item>
              <Space>
                <Button 
                  type="primary" 
                  htmlType="submit" 
                  icon={<SaveOutlined />}
                  loading={loading}
                >
                  Save Hardware Settings
                </Button>
                <Button htmlType="reset" icon={<ReloadOutlined />}>
                  Reset
                </Button>
              </Space>
            </Form.Item>
          </Form>
        </Card>
      )
    },
    {
      key: 'advanced',
      label: 'Advanced Settings',
      forceRender: true,
      children: (
        <Card>
          <Form
            layout="vertical"
            onFinish={(values) => {
              settingsApi.save(values).then(() => {
                message.success('Advanced settings saved successfully!');
              }).catch(() => {
                message.error('Failed to save advanced settings');
              });
            }}
            initialValues={{
              enableLogging: true,
              logLevel: 'info',
              enableNotifications: true,
              autoBackup: true,
              backupInterval: 24,
            }}
          >
            <Divider orientation="left">Logging</Divider>

            <Form.Item
              name="enableLogging"
              label="Enable System Logging"
              valuePropName="checked"
            >
              <Switch />
            </Form.Item>

            <Form.Item
              name="logLevel"
              label="Log Level"
            >
              <Select>
                <Option value="debug">Debug</Option>
                <Option value="info">Info</Option>
                <Option value="warning">Warning</Option>
                <Option value="error">Error</Option>
              </Select>
            </Form.Item>

            <Divider orientation="left">Notifications</Divider>

            <Form.Item
              name="enableNotifications"
              label="Enable Notifications"
              valuePropName="checked"
            >
              <Switch />
            </Form.Item>

            <Divider orientation="left">Backup</Divider>

            <Form.Item
              name="autoBackup"
              label="Enable Auto Backup"
              valuePropName="checked"
            >
              <Switch />
            </Form.Item>

            <Form.Item
              name="backupInterval"
              label="Backup Interval (hours)"
            >
              <InputNumber min={1} max={168} style={{ width: '100%' }} />
            </Form.Item>

            <Form.Item>
              <Space>
                <Button type="primary" htmlType="submit" icon={<SaveOutlined />}>
                  Save Advanced Settings
                </Button>
              </Space>
            </Form.Item>
          </Form>
        </Card>
      )
    },
    {
      key: 'font',
      label: 'Font Settings',
      forceRender: true,
      children: (
        <Card>
          <Form
            form={fontForm}
            layout="vertical"
            onFinish={handleSaveFontConfig}
          >
            <Divider orientation="left">English Font</Divider>
            <Form.Item name="english.full_bold_font" label="Full Bold Font">
              <Select placeholder="Select font" showSearch>
                {FONT_NAMES.map((font) => (
                  <Option key={font} value={font}>{font}</Option>
                ))}
              </Select>
            </Form.Item>
            <Form.Item name="english.full_bold_size" label="Full Bold Size">
              <InputNumber min={8} max={24} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="english.full_bold_height" label="Full Bold Height">
              <InputNumber min={-10} max={10} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="english.full_reg_font" label="Full Regular Font">
              <Select placeholder="Select font" showSearch>
                {FONT_NAMES.map((font) => (
                  <Option key={font} value={font}>{font}</Option>
                ))}
              </Select>
            </Form.Item>
            <Form.Item name="english.full_reg_size" label="Full Regular Size">
              <InputNumber min={8} max={24} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="english.full_reg_height" label="Full Regular Height">
              <InputNumber min={-10} max={10} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="english.half_bold_font" label="Half Bold Font">
              <Select placeholder="Select font" showSearch>
                {FONT_NAMES.map((font) => (
                  <Option key={font} value={font}>{font}</Option>
                ))}
              </Select>
            </Form.Item>
            <Form.Item name="english.half_bold_size" label="Half Bold Size">
              <InputNumber min={4} max={16} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="english.half_bold_height" label="Half Bold Height">
              <InputNumber min={-10} max={10} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="english.half_reg_font" label="Half Regular Font">
              <Select placeholder="Select font" showSearch>
                {FONT_NAMES.map((font) => (
                  <Option key={font} value={font}>{font}</Option>
                ))}
              </Select>
            </Form.Item>
            <Form.Item name="english.half_reg_size" label="Half Regular Size">
              <InputNumber min={4} max={16} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="english.half_reg_height" label="Half Regular Height">
              <InputNumber min={-10} max={10} style={{ width: '100%' }} />
            </Form.Item>

            <Divider orientation="left">Regional Language 1 Font</Divider>
            <Form.Item name="regional1.full_bold_font" label="Full Bold Font">
              <Select placeholder="Select font" showSearch>
                {FONT_NAMES.map((font) => (
                  <Option key={font} value={font}>{font}</Option>
                ))}
              </Select>
            </Form.Item>
            <Form.Item name="regional1.full_bold_size" label="Full Bold Size">
              <InputNumber min={8} max={24} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="regional1.full_bold_height" label="Full Bold Height">
              <InputNumber min={-10} max={10} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="regional1.full_reg_font" label="Full Regular Font">
              <Select placeholder="Select font" showSearch>
                {FONT_NAMES.map((font) => (
                  <Option key={font} value={font}>{font}</Option>
                ))}
              </Select>
            </Form.Item>
            <Form.Item name="regional1.full_reg_size" label="Full Regular Size">
              <InputNumber min={8} max={24} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="regional1.full_reg_height" label="Full Regular Height">
              <InputNumber min={-10} max={10} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="regional1.half_bold_font" label="Half Bold Font">
              <Select placeholder="Select font" showSearch>
                {FONT_NAMES.map((font) => (
                  <Option key={font} value={font}>{font}</Option>
                ))}
              </Select>
            </Form.Item>
            <Form.Item name="regional1.half_bold_size" label="Half Bold Size">
              <InputNumber min={4} max={16} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="regional1.half_bold_height" label="Half Bold Height">
              <InputNumber min={-10} max={10} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="regional1.half_reg_font" label="Half Regular Font">
              <Select placeholder="Select font" showSearch>
                {FONT_NAMES.map((font) => (
                  <Option key={font} value={font}>{font}</Option>
                ))}
              </Select>
            </Form.Item>
            <Form.Item name="regional1.half_reg_size" label="Half Regular Size">
              <InputNumber min={4} max={16} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="regional1.half_reg_height" label="Half Regular Height">
              <InputNumber min={-10} max={10} style={{ width: '100%' }} />
            </Form.Item>

            <Divider orientation="left">Regional Language 2 Font</Divider>
            <Form.Item name="regional2.full_bold_font" label="Full Bold Font">
              <Select placeholder="Select font" showSearch>
                {FONT_NAMES.map((font) => (
                  <Option key={font} value={font}>{font}</Option>
                ))}
              </Select>
            </Form.Item>
            <Form.Item name="regional2.full_bold_size" label="Full Bold Size">
              <InputNumber min={8} max={24} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="regional2.full_bold_height" label="Full Bold Height">
              <InputNumber min={-10} max={10} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="regional2.full_reg_font" label="Full Regular Font">
              <Select placeholder="Select font" showSearch>
                {FONT_NAMES.map((font) => (
                  <Option key={font} value={font}>{font}</Option>
                ))}
              </Select>
            </Form.Item>
            <Form.Item name="regional2.full_reg_size" label="Full Regular Size">
              <InputNumber min={8} max={24} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="regional2.full_reg_height" label="Full Regular Height">
              <InputNumber min={-10} max={10} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="regional2.half_bold_font" label="Half Bold Font">
              <Select placeholder="Select font" showSearch>
                {FONT_NAMES.map((font) => (
                  <Option key={font} value={font}>{font}</Option>
                ))}
              </Select>
            </Form.Item>
            <Form.Item name="regional2.half_bold_size" label="Half Bold Size">
              <InputNumber min={4} max={16} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="regional2.half_bold_height" label="Half Bold Height">
              <InputNumber min={-10} max={10} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="regional2.half_reg_font" label="Half Regular Font">
              <Select placeholder="Select font" showSearch>
                {FONT_NAMES.map((font) => (
                  <Option key={font} value={font}>{font}</Option>
                ))}
              </Select>
            </Form.Item>
            <Form.Item name="regional2.half_reg_size" label="Half Regular Size">
              <InputNumber min={4} max={16} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="regional2.half_reg_height" label="Half Regular Height">
              <InputNumber min={-10} max={10} style={{ width: '100%' }} />
            </Form.Item>

            <Form.Item>
              <Space>
                <Button
                  type="primary"
                  htmlType="submit"
                  icon={<SaveOutlined />}
                  loading={fontLoading}
                >
                  Save Font Settings
                </Button>
                <Button htmlType="reset" icon={<ReloadOutlined />}>
                  Reset
                </Button>
              </Space>
            </Form.Item>
          </Form>
        </Card>
      )
    }
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#1a1a2e' }}>System Settings</h2>
        <p style={{ margin: '2px 0 0', color: '#888', fontSize: 13 }}>Configure language, hardware, and font settings</p>
      </div>

      <Tabs defaultActiveKey="general" items={tabItems} />
    </motion.div>
  );
};

export default Settings;