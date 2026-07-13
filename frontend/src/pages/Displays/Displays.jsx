import React, { useState, useEffect } from 'react';
import {
  Card, Tabs, Form, Switch, Select, Button, Space, Divider,
  App, Checkbox, Tag, Row, Col
} from 'antd';
import {
  SaveOutlined, ReloadOutlined, PlayCircleOutlined, SyncOutlined
} from '@ant-design/icons';
import { displayApi, groupApi, settingsApi } from '../../services/api';
import { getLanguageFullName } from '../../utils/constants';
import { color, motion } from 'framer-motion';

const { Option } = Select;

const Displays = () => {
  const [frontForm] = Form.useForm();
  const [rearForm] = Form.useForm();
  const [sideForm] = Form.useForm();
  const [internalForm] = Form.useForm();

  const [groups, setGroups] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [selectedGroupName, setSelectedGroupName] = useState('');
  const [loading, setLoading] = useState(false);
  const [regionalSettings, setRegionalSettings] = useState({
    regional1Name: 'Regional 1',
    regional2Name: 'Regional 2'
  });

  // Language toggle settings for Internal display - track language changes
  const [languageSettings, _setLanguageSettings] = useState({
    EnglChkLine1: true,
    EnglChkLine2: true,
    EnglChkLine3: false,
    EnglChkLine4: false,
    Reg1ChkLine1: false,
    Reg1ChkLine2: false,
    Reg1ChkLine3: false,
    Reg2ChkLine1: false,
    Reg2ChkLine2: false,
    Reg2ChkLine3: false,
  });

  const { message } = App.useApp();

  const containerVariants = {
    visible: { transition: { staggerChildren: 0.06 } },
  };
  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.35 } },
  };

  useEffect(() => {
    fetchGroups();
    fetchRegionalSettings();
  }, []);

  useEffect(() => {
    if (selectedGroup) {
      loadAllDisplays();
    }
  }, [selectedGroup]);

  const fetchGroups = async () => {
    try {
      const res = await groupApi.getAll();
      const list = res?.data?.data?.groups || [];
      setGroups(list);
      if (list.length > 0) {
        setSelectedGroup(list[0].GroupName);
        setSelectedGroupName(list[0].GroupName);
      }
    } catch (err) {
      console.error('Error fetching groups:', err);
    }
  };

  const fetchRegionalSettings = async () => {
    try {
      const res = await settingsApi.get();
      if (res.data?.success) {
        const data = res.data.data || {};
        setRegionalSettings({
          regional1Name: getLanguageFullName(data.regional1Name) || 'Regional 1',
          regional2Name: getLanguageFullName(data.regional2Name) || 'Regional 2',
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const loadAllDisplays = async () => {
    setLoading(true);
    try {
      const res = await displayApi.getByGroup(selectedGroup);
      if (res.data?.success && res.data?.data?.displays) {
        const displays = res.data.data.displays;
        if (displays.front) frontForm.setFieldsValue(displays.front);
        if (displays.rear) rearForm.setFieldsValue(displays.rear);
        if (displays.side) sideForm.setFieldsValue(displays.side);
        if (displays.internal) internalForm.setFieldsValue(displays.internal);
      }
    } catch (err) {
      console.error('Error loading displays:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (type, values) => {
    try {
      if (!selectedGroup) {
        message.error('Please select a group');
        return;
      }
      const payload = {
        ...values,
        GroupId: selectedGroup,
        boardType: type,
      };
      const response = await displayApi.save(payload);
      if (response.data?.success) {
        message.success(`${type} display saved successfully`);
      } else {
        message.error('Save failed');
      }
    } catch (err) {
      console.error(err);
      message.error(`Failed to save ${type} display`);
    }
  };

  const handlePreview = async (type) => {
    try {
      const form = getFormByType(type);
      const values = form.getFieldsValue();
      await displayApi.preview(type, values);
      message.success(`Preview sent to ${type}`);
    } catch (err) {
      console.error(err);
      message.error('Preview failed');
    }
  };

  const getFormByType = (type) => {
    if (type === 'front') return frontForm;
    if (type === 'rear') return rearForm;
    if (type === 'side') return sideForm;
    return internalForm;
  };

  const handleSync = async (groupId) => {
    const id = groupId || selectedGroup;
    try {
      await displayApi.sync(id);
      message.success('Displays synced to hardware');
    } catch (err) {
      console.error(err);
      message.error('Sync failed');
    }
  };

  const handleSaveAll = async () => {
    try {
      if (!selectedGroup) {
        message.error('Please select a group');
        return;
      }
      const boards = [
        { type: 'front', form: frontForm },
        { type: 'rear', form: rearForm },
        { type: 'side', form: sideForm },
        { type: 'internal', form: internalForm },
      ];

      let successCount = 0;
      for (const board of boards) {
        try {
          const values = board.form.getFieldsValue();
          const payload = {
            ...values,
            GroupId: selectedGroup,
            boardType: board.type,
          };
          const response = await displayApi.save(payload);
          if (response.data?.success) {
            successCount++;
          }
        } catch (err) {
          console.error(`Error saving ${board.type}:`, err);
        }
      }

      if (successCount === 4) {
        message.success('All display configurations saved successfully');
      } else if (successCount > 0) {
        message.warning(`${successCount}/4 display configurations saved`);
      } else {
        message.error('Failed to save configurations');
      }
    } catch (err) {
      console.error(err);
      message.error('Failed to save all configurations');
    }
  };

  const renderFRSForm = (type, form) => (
    <Form form={form} layout="vertical" onFinish={(values) => handleSave(type, values)}>
      <Form.Item name="DataSave" label="Save Route Information" valuePropName="checked">
        <Checkbox>Stores the Route Information permanently, same is displayed even after power off &amp; on/reset</Checkbox>
      </Form.Item>
      <Divider />
      {/* Language Controls */}
      <Form.Item label="Language Settings">
        <Space>
          <Form.Item name="chkEnglish" valuePropName="checked" style={{ margin: 0 }}>
            <Switch />
          </Form.Item>
          <span>English</span>
          <Form.Item name="chkReg1" valuePropName="checked" style={{ margin: 0 }}>
            <Switch />
          </Form.Item>
          <span>{regionalSettings.regional1Name}</span>
          <Form.Item name="chkReg2" valuePropName="checked" style={{ margin: 0 }}>
            <Switch />
          </Form.Item>
          <span>{regionalSettings.regional2Name}</span>
        </Space>
      </Form.Item>
      <Divider>English Settings</Divider>
      {/* Display Controls */}
      <Form.Item label="Display Controls">
        <Space>
          <Form.Item name="ChkRoute" valuePropName="checked" style={{ margin: 0 }}>
            <Switch />
          </Form.Item>
          <span>Route No</span>
          <Form.Item name="ChkSrc" valuePropName="checked" style={{ margin: 0 }}>
            <Switch />
          </Form.Item>
          <span>Source</span>
          <Form.Item name="ChkDes" valuePropName="checked" style={{ margin: 0 }}>
            <Switch />
          </Form.Item>
          <span>Destination</span>
          <Form.Item name="ChkVia" valuePropName="checked" style={{ margin: 0 }}>
            <Switch />
          </Form.Item>
          <span>Via</span>
        </Space>
      </Form.Item>
      {/* Route Settings */}
      <Form.Item noStyle shouldUpdate={(prev, curr) => prev.ChkRoute !== curr.ChkRoute}>
        {({ getFieldValue }) => getFieldValue('ChkRoute') ? (
          <>
            <Divider orientation="left">Route Number Settings</Divider>
            <Form.Item name="RoutePos" label="Position">
              <Select>
                <Option key={0} value={0}>Left - Full Screen</Option>
                <Option key={1} value={1}>Left - Upper Half</Option>
                <Option key={2} value={2}>Left - Lower Half</Option>
                <Option key={3} value={3}>Left - Fixed</Option>
                <Option key={4} value={4}>Right - Full Screen</Option>
                <Option key={5} value={5}>Right - Upper Half</Option>
                <Option key={6} value={6}>Right - Lower Half</Option>
                <Option key={7} value={7}>Right - Fixed</Option>
                <Option key={8} value={8}>Center - Full Screen</Option>
                <Option key={9} value={9}>Center - Upper Half</Option>
                <Option key={10} value={10}>Center - Lower Half</Option>
                <Option key={11} value={11}>Center - Fixed</Option>
              </Select>
            </Form.Item>
            <Form.Item name="RouteFont" label="Font">
              <Select>
                <Option key={0} value={0}>Regular</Option>
                <Option key={1} value={1}>Bold</Option>
              </Select>
            </Form.Item>
            <Form.Item name="RouteSpeed" label="Scroll Speed">
              <Select>
                {Array.from({ length: 10 }, (_, i) => <Option key={i + 1} value={i + 1}>{i + 1}</Option>)}
              </Select>
            </Form.Item>
          </>
        ) : null }
      </Form.Item>
      {/* Source Settings */}
      <Form.Item noStyle shouldUpdate={(prev, curr) => prev.ChkSrc !== curr.ChkSrc}>
        {({ getFieldValue }) => getFieldValue('ChkSrc') ? (
          <>
            <Divider orientation="left">Source Settings</Divider>
            <Form.Item name="SrcPos" label="Position">
              <Select>
                <Option key={0} value={0}>Scroll - Full Screen</Option>
                <Option key={1} value={1}>Scroll - Upper Half</Option>
                <Option key={2} value={2}>Scroll - Lower Half</Option>
                <Option key={3} value={3}>Fixed - Full Screen</Option>
                <Option key={4} value={4}>Fixed - Upper Half</Option>
                <Option key={5} value={5}>Fixed - Lower Half</Option>
                <Option key={9} value={9}>Flash - Full Screen</Option>
                <Option key={10} value={10}>Flash - Upper Half</Option>
                <Option key={11} value={11}>Flash - Lower Half</Option>
              </Select>
            </Form.Item>
            <Form.Item name="SrcFont" label="Font">
              <Select>
                <Option key={0} value={0}>Regular</Option>
                <Option key={1} value={1}>Bold</Option>
              </Select>
            </Form.Item>
            <Form.Item name="SrcSpeed" label="Speed">
              <Select>
                {Array.from({ length: 20 }, (_, i) => <Option key={i + 1} value={i + 1}>{i + 1}</Option>)}
              </Select>
            </Form.Item>
            <Form.Item name="ChkSrcScroll" label="Source Scrolling (Source & Destination together)" valuePropName="checked">
              <Checkbox />
            </Form.Item>
          </>
        ) : null }
      </Form.Item>
      {/* Destination Settings */}
      <Form.Item noStyle shouldUpdate={(prev, curr) => prev.ChkDes !== curr.ChkDes}>
        {({ getFieldValue }) => getFieldValue('ChkDes') ? (
          <>
            <Divider orientation="left">Destination Settings</Divider>
            <Form.Item name="DesPos" label="Position">
              <Select>
                <Option key={0} value={0}>Scroll - Full Screen</Option>
                <Option key={1} value={1}>Scroll - Upper Half</Option>
                <Option key={2} value={2}>Scroll - Lower Half</Option>
                <Option key={3} value={3}>Fixed - Full Screen</Option>
                <Option key={4} value={4}>Fixed - Upper Half</Option>
                <Option key={5} value={5}>Fixed - Lower Half</Option>
                <Option key={9} value={9}>Flash - Full Screen</Option>
                <Option key={10} value={10}>Flash - Upper Half</Option>
                <Option key={11} value={11}>Flash - Lower Half</Option>
              </Select>
            </Form.Item>
            <Form.Item name="DesFont" label="Font">
              <Select>
                <Option key={0} value={0}>Regular</Option>
                <Option key={1} value={1}>Bold</Option>
              </Select>
            </Form.Item>
            <Form.Item name="DesSpeed" label="Speed">
              <Select>
                {Array.from({ length: 20 }, (_, i) => <Option key={i + 1} value={i + 1}>{i + 1}</Option>)}
              </Select>
            </Form.Item>
          </>
        ) : null }
      </Form.Item>
      {/* Via Settings */}
      <Form.Item noStyle shouldUpdate={(prev, curr) => prev.ChkVia !== curr.ChkVia}>
        {({ getFieldValue }) => getFieldValue('ChkVia') ? (
          <>
            <Divider orientation="left">Via Settings</Divider>
            <Form.Item name="ViaPos" label="Position">
              <Select>
                <Option key={0} value={0}>Full Screen</Option>
                <Option key={1} value={1}>Upper Half</Option>
                <Option key={2} value={2}>Lower Half</Option>
              </Select>
            </Form.Item>
            <Form.Item name="ViaFont" label="Font">
              <Select>
                <Option key={0} value={0}>Regular</Option>
                <Option key={1} value={1}>Bold</Option>
              </Select>
            </Form.Item>
            <Form.Item name="ViaSpeed" label="Speed">
              <Select>
                {Array.from({ length: 20 }, (_, i) => <Option key={i + 1} value={i + 1}>{i + 1}</Option>)}
              </Select>
            </Form.Item>
          </>
        ) : null }
      </Form.Item>
      <Divider>Scrolling Options</Divider>
      <Form.Item label="Scrolling">
        <Space>
          <Form.Item name="ChkDesScroll" valuePropName="checked" style={{ margin: 0 }}>
            <Switch />
          </Form.Item>
          <span>Destination Scrolling</span>
          <Form.Item name="ChkViaScroll" valuePropName="checked" style={{ margin: 0 }}>
            <Switch />
          </Form.Item>
          <span>Via Scrolling</span>
        </Space>
      </Form.Item>
      {/* Regional 1 */}
      <Form.Item noStyle shouldUpdate={(prev, curr) => prev.chkReg1 !== curr.chkReg1}>
        {({ getFieldValue }) => getFieldValue('chkReg1') ? (
          <>
            <Divider>{regionalSettings.regional1Name} Settings</Divider>
            <Form.Item label="Display Controls">
              <Space>
                <Form.Item name="ChkReg1Route" valuePropName="checked" style={{ margin: 0 }}>
                  <Switch />
                </Form.Item>
                <span>Route No</span>
                <Form.Item name="ChkReg1Src" valuePropName="checked" style={{ margin: 0 }}>
                  <Switch />
                </Form.Item>
                <span>Source</span>
                <Form.Item name="ChkReg1Des" valuePropName="checked" style={{ margin: 0 }}>
                  <Switch />
                </Form.Item>
                <span>Destination</span>
                <Form.Item name="ChkReg1Via" valuePropName="checked" style={{ margin: 0 }}>
                  <Switch />
                </Form.Item>
                <span>Via</span>
              </Space>
            </Form.Item>
            <Form.Item name="Reg1Pos" label="Position">
              <Select>
                <Option key={0} value={0}>Scroll - Full Screen</Option>
                <Option key={1} value={1}>Scroll - Upper Half</Option>
                <Option key={2} value={2}>Scroll - Lower Half</Option>
                <Option key={3} value={3}>Fixed - Full Screen</Option>
                <Option key={4} value={4}>Fixed - Upper Half</Option>
                <Option key={5} value={5}>Fixed - Lower Half</Option>
                <Option key={9} value={9}>Flash - Full Screen</Option>
                <Option key={10} value={10}>Flash - Upper Half</Option>
                <Option key={11} value={11}>Flash - Lower Half</Option>
              </Select>
            </Form.Item>
            <Form.Item name="Reg1Font" label="Font">
              <Select>
                <Option key={0} value={0}>Regular</Option>
                <Option key={1} value={1}>Bold</Option>
              </Select>
            </Form.Item>
            <Form.Item name="Reg1Speed" label="Scroll Speed">
              <Select>
                {Array.from({ length: 20 }, (_, i) => <Option key={i + 1} value={i + 1}>{i + 1}</Option>)}
              </Select>
            </Form.Item>
          </>
        ) : null }
      </Form.Item>
      {/* Regional 2 */}
      <Form.Item noStyle shouldUpdate={(prev, curr) => prev.chkReg2 !== curr.chkReg2}>
        {({ getFieldValue }) => getFieldValue('chkReg2') ? (
          <>
            <Divider>{regionalSettings.regional2Name} Settings</Divider>
            <Form.Item label="Display Controls">
              <Space>
                <Form.Item name="ChkReg2Route" valuePropName="checked" style={{ margin: 0 }}>
                  <Switch />
                </Form.Item>
                <span>Route No</span>
                <Form.Item name="ChkReg2Src" valuePropName="checked" style={{ margin: 0 }}>
                  <Switch />
                </Form.Item>
                <span>Source</span>
                <Form.Item name="ChkReg2Des" valuePropName="checked" style={{ margin: 0 }}>
                  <Switch />
                </Form.Item>
                <span>Destination</span>
                <Form.Item name="ChkReg2Via" valuePropName="checked" style={{ margin: 0 }}>
                  <Switch />
                </Form.Item>
                <span>Via</span>
              </Space>
            </Form.Item>
            <Form.Item name="Reg2Pos" label="Position">
              <Select>
                <Option key={0} value={0}>Scroll - Full Screen</Option>
                <Option key={1} value={1}>Scroll - Upper Half</Option>
                <Option key={2} value={2}>Scroll - Lower Half</Option>
                <Option key={3} value={3}>Fixed - Full Screen</Option>
                <Option key={4} value={4}>Fixed - Upper Half</Option>
                <Option key={5} value={5}>Fixed - Lower Half</Option>
                <Option key={9} value={9}>Flash - Full Screen</Option>
                <Option key={10} value={10}>Flash - Upper Half</Option>
                <Option key={11} value={11}>Flash - Lower Half</Option>
              </Select>
            </Form.Item>
            <Form.Item name="Reg2Font" label="Font">
              <Select>
                <Option key={0} value={0}>Regular</Option>
                <Option key={1} value={1}>Bold</Option>
              </Select>
            </Form.Item>
            <Form.Item name="Reg2Speed" label="Scroll Speed">
              <Select>
                {Array.from({ length: 20 }, (_, i) => <Option key={i + 1} value={i + 1}>{i + 1}</Option>)}
              </Select>
            </Form.Item>
          </>
        ) : null }
      </Form.Item>
      <Divider />
      <Space>
        <Button type="primary" htmlType="submit" icon={<SaveOutlined />}>Save</Button>
        <Button icon={<ReloadOutlined />} onClick={loadAllDisplays}>Reset</Button>
        <Button icon={<PlayCircleOutlined />} onClick={() => handlePreview(type)}>Preview</Button>
        <Button icon={<SyncOutlined />} onClick={handleSync}>Sync</Button>
      </Space>
    </Form>
  );

  const renderInternalForm = (type, form) => (
    <Form form={form} layout="vertical" onFinish={(values) => handleSave(type, values)}>
      <Form.Item name="DataSave" label="Save Settings" valuePropName="checked">
        <Checkbox>Stores permanently, same is displayed even after power off &amp; on/reset</Checkbox>
      </Form.Item>
      <Divider />
      <Form.Item label="Language Settings">
        <Space>
          <Form.Item name="chkEnglish" valuePropName="checked" style={{ margin: 0 }}>
            <Switch />
          </Form.Item>
          <span>English</span>
          <Form.Item name="chkReg1" valuePropName="checked" style={{ margin: 0 }}>
            <Switch />
          </Form.Item>
          <span>{regionalSettings.regional1Name}</span>
          <Form.Item name="chkReg2" valuePropName="checked" style={{ margin: 0 }}>
            <Switch />
          </Form.Item>
          <span>{regionalSettings.regional2Name}</span>
        </Space>
      </Form.Item>
      <Divider>English - Line Settings</Divider>
      <Form.Item label="Enable Lines">
        <Space>
          <Form.Item name="ChkRoute" valuePropName="checked" style={{ margin: 0 }}>
            <Switch />
          </Form.Item>
          <span>Line 1</span>
          <Form.Item name="ChkSrc" valuePropName="checked" style={{ margin: 0 }}>
            <Switch />
          </Form.Item>
          <span>Line 2</span>
        </Space>
      </Form.Item>
      {/* Line 1 Settings */}
      <Form.Item noStyle shouldUpdate={(prev, curr) => prev.ChkRoute !== curr.ChkRoute}>
        {({ getFieldValue }) => getFieldValue('ChkRoute') ? (
          <>
            <Divider orientation="left">Line 1 Configuration</Divider>
            <Form.Item name="RoutePos" label="Mode & Size">
              <Select>
                <Option key={0} value={0}>Scroll - Full Screen</Option>
                <Option key={1} value={1}>Scroll - Upper Half</Option>
                <Option key={2} value={2}>Scroll - Lower Half</Option>
                <Option key={3} value={3}>Fixed - Full Screen</Option>
                <Option key={4} value={4}>Fixed - Upper Half</Option>
                <Option key={5} value={5}>Fixed - Lower Half</Option>
                <Option key={6} value={6}>Flash - Full Screen</Option>
                <Option key={7} value={7}>Flash - Upper Half</Option>
                <Option key={8} value={8}>Flash - Lower Half</Option>
              </Select>
            </Form.Item>
            <Form.Item name="RouteFont" label="Font">
              <Select>
                <Option key={0} value={0}>Regular</Option>
                <Option key={1} value={1}>Bold</Option>
              </Select>
            </Form.Item>
            <Form.Item name="RouteSpeed" label="Speed">
              <Select>
                {Array.from({ length: 20 }, (_, i) => <Option key={i + 1} value={i + 1}>{i + 1}</Option>)}
              </Select>
            </Form.Item>
          </>
        ) : null }
      </Form.Item>
      {/* Line 2 Settings */}
      <Form.Item noStyle shouldUpdate={(prev, curr) => prev.ChkSrc !== curr.ChkSrc}>
        {({ getFieldValue }) => getFieldValue('ChkSrc') ? (
          <>
            <Divider orientation="left">Line 2 Configuration</Divider>
            <Form.Item name="SrcPos" label="Mode & Size">
              <Select>
                <Option key={0} value={0}>Scroll - Full Screen</Option>
                <Option key={1} value={1}>Scroll - Upper Half</Option>
                <Option key={2} value={2}>Scroll - Lower Half</Option>
                <Option key={3} value={3}>Fixed - Full Screen</Option>
                <Option key={4} value={4}>Fixed - Upper Half</Option>
                <Option key={5} value={5}>Fixed - Lower Half</Option>
                <Option key={6} value={6}>Flash - Full Screen</Option>
                <Option key={7} value={7}>Flash - Upper Half</Option>
                <Option key={8} value={8}>Flash - Lower Half</Option>
              </Select>
            </Form.Item>
            <Form.Item name="SrcFont" label="Font">
              <Select>
                <Option key={0} value={0}>Regular</Option>
                <Option key={1} value={1}>Bold</Option>
              </Select>
            </Form.Item>
            <Form.Item name="SrcSpeed" label="Speed">
              <Select>
                {Array.from({ length: 20 }, (_, i) => <Option key={i + 1} value={i + 1}>{i + 1}</Option>)}
              </Select>
            </Form.Item>
          </>
        ) : null }
      </Form.Item>
      <Divider />
      <Space>
        <Button type="primary" htmlType="submit" icon={<SaveOutlined />} style={{color: '#fff'}}>Save</Button>
        <Button icon={<ReloadOutlined />} onClick={loadAllDisplays}>Reset</Button>
        <Button icon={<PlayCircleOutlined />} onClick={() => handlePreview(type)}>Preview</Button>
        <Button icon={<SyncOutlined />} onClick={handleSync}>Sync</Button>
      </Space>
    </Form>
  );

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
      <motion.div style={{ marginBottom: 20 }}>
        <Row justify="space-between" align="middle">
          <Col>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#1a1a2e' }}>Display Configuration</h2>
            <p style={{ margin: '2px 0 0', color: '#888', fontSize: 13 }}>Configure front, rear, side, and internal display boards</p>
          </Col>
          <Col>
            {selectedGroupName && (
              <Tag color="blue" style={{ fontSize: 14, marginBottom: 0 }}>
                Group: {selectedGroupName}
              </Tag>
            )}
          </Col>
        </Row>
      </motion.div>
      <Row gutter={16} style={{ marginBottom: 20 }}>
        <Col>
          <span style={{ marginRight: 8 }}>Group:</span>
          <Select
            style={{ width: 300, borderRadius: 8 }}
            value={selectedGroup}
            onChange={(val) => {
              const group = groups.find(g => g.GroupName === val);
              setSelectedGroup(val);
              if (group) setSelectedGroupName(group.GroupName);
            }}
          >
            {groups.map(g => (
              <Option key={g.GroupName} value={g.GroupName}>
                {g.GroupName}
              </Option>
            ))}
          </Select>
        </Col>
        <Col>
          <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
            <Button
              type="primary"
              icon={<SaveOutlined />}
              onClick={handleSaveAll}
              disabled={!selectedGroup}
              style={{ borderRadius: 8, color: '#fff', fontWeight: 500, padding: '0 20px' }}
            >
              Save All Displays
            </Button>
          </motion.div>
        </Col>
      </Row>
      <Card style={{ borderRadius: 12, border: '1px solid rgba(0,0,0,0.04)', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
        <Tabs
          defaultActiveKey="front"
          destroyOnHidden={false}
          items={[
            { key: 'front', label: 'Front', forceRender: true, children: renderFRSForm('front', frontForm) },
            { key: 'rear', label: 'Rear', forceRender: true, children: renderFRSForm('rear', rearForm) },
            { key: 'side', label: 'Side', forceRender: true, children: renderFRSForm('side', sideForm) },
            { key: 'internal', label: 'Internal', forceRender: true, children: renderInternalForm('internal', internalForm) },
          ]}
        />
      </Card>
    </motion.div>
  );
};

export default Displays;
