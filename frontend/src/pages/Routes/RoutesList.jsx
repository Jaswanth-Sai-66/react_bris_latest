import React, { useState, useEffect } from 'react';
import { Card, Table, Button, Space, Tag, Modal, Form, Input, Switch, App, Popconfirm, Select, Checkbox, Row, Col, Divider } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, ReloadOutlined } from '@ant-design/icons';
import { apiService } from '../../services/api';
import { naturalCompare } from '../../utils/naturalSort';
import { motion } from 'framer-motion';

const { TextArea } = Input;
const { Option } = Select;

const RoutesList = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [currentRoute, setCurrentRoute] = useState(null);
  const [form] = Form.useForm();
  const [srcDesViaType, setSrcDesViaType] = useState('src');
  const { message } = App.useApp();

  // Fetch routes from API
  const fetchRoutes = async () => {
    setLoading(true);
    try {
      const response = await apiService.get('/routes');

      if (response.data.success) {
        setData(response.data.data.routes || response.data.data);
      }
    } catch (error) {
      message.error('Failed to fetch routes: ' + (error.response?.data?.message || error.message));
      console.error('Error fetching routes:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoutes();
  }, []);

  // Handle Add New Route
  const handleAdd = () => {
    setIsEditMode(false);
    setCurrentRoute(null);
    form.resetFields();
    setSrcDesViaType('src');
    setIsModalVisible(true);
  };

  // Handle Edit Route
  const handleEdit = (record) => {
    setIsEditMode(true);
    setCurrentRoute(record);
    // Parse SrcDesViaType from Extra field
    let type = 'src';
    try {
      const extra = record.Extra ? JSON.parse(record.Extra) : {};
      type = extra.srcDesViaType || 'src';
    } catch {}
    setSrcDesViaType(type);
    form.setFieldsValue({
      RouteName: record.RouteName,
      SrcName: record.SrcName,
      DesName: record.DesName,
      ViaName: record.ViaName,
      Reg1SrcName: record.Reg1SrcName,
      Reg1DesName: record.Reg1DesName,
      Reg1ViaName: record.Reg1ViaName,
      Reg2SrcName: record.Reg2SrcName,
      Reg2DesName: record.Reg2DesName,
      Reg2ViaName: record.Reg2ViaName,
      DataSave: record.DataSave,
    });
    setIsModalVisible(true);
  };

  // Handle Delete Route
  const handleDelete = async (id) => {
    try {
      await apiService.delete(`/routes/${id}`);
      message.success('Route deleted successfully');
      fetchRoutes();
    } catch (error) {
      message.error('Failed to delete route: ' + (error.response?.data?.message || error.message));
      console.error('Error deleting route:', error);
    }
  };

  // Handle Form Submission
  const handleFormSubmit = async (values) => {
    const submitValues = {
      RouteName: values.RouteName,
      SrcName: values.SrcName || '',
      DesName: values.DesName || '',
      ViaName: values.ViaName || '',
      Reg1SrcName: values.Reg1SrcName || '',
      Reg1DesName: values.Reg1DesName || '',
      Reg1ViaName: values.Reg1ViaName || '',
      Reg2SrcName: values.Reg2SrcName || '',
      Reg2DesName: values.Reg2DesName || '',
      Reg2ViaName: values.Reg2ViaName || '',
      SrcDesViaType: srcDesViaType,
      DataSave: values.DataSave,
    };

    try {
      if (isEditMode && currentRoute) {
        await apiService.put(`/routes/${currentRoute.RouteName}`, submitValues);
        message.success('Route updated successfully');
      } else {
        await apiService.post('/routes', submitValues);
        message.success('Route created successfully');
      }
      
      setIsModalVisible(false);
      form.resetFields();
      fetchRoutes();
    } catch (error) {
      message.error(isEditMode ? 'Failed to update route: ' : 'Failed to create route: ' + (error.response?.data?.message || error.message));
      console.error('Error saving route:', error);
    }
  };

  // Table columns definition
  const columns = [
    {
      title: 'Route Name',
      dataIndex: 'RouteName',
      key: 'RouteName',
      sorter: (a, b) => naturalCompare(a.RouteName, b.RouteName),
    },
    {
      title: 'Source',
      dataIndex: 'SrcName',
      key: 'SrcName',
      sorter: (a, b) => naturalCompare(a.SrcName, b.SrcName),
    },
    {
      title: 'Destination',
      dataIndex: 'DesName',
      key: 'DesName',
      sorter: (a, b) => naturalCompare(a.DesName, b.DesName),
    },
    {
      title: 'Via',
      dataIndex: 'ViaName',
      key: 'ViaName',
      ellipsis: true,
    },
    {
      title: 'Saved',
      dataIndex: 'DataSave',
      key: 'DataSave',
      render: (saved) => (
        <Tag color={saved ? 'green' : 'orange'}>
          {saved ? 'Saved' : 'Draft'}
        </Tag>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => (
        <Space size="small">
          <Button 
            type="link" 
            icon={<EditOutlined />} 
            size="small"
            onClick={() => handleEdit(record)}
          >
            Edit
          </Button>
          <Popconfirm
            title="Delete Route"
            description="Are you sure you want to delete this route?"
            onConfirm={() => handleDelete(record.RouteName)}
            okText="Yes"
            cancelText="No"
          >
            <Button type="link" danger icon={<DeleteOutlined />} size="small">
              Delete
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{ visible: { transition: { staggerChildren: 0.06 } } }}
    >
      <motion.div variants={{ hidden: { opacity: 0, y: 10 }, visible: { opacity: 1, y: 0 } }} style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        marginBottom: 20 
      }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#1a1a2e' }}>Route Management</h2>
          <p style={{ margin: '2px 0 0', color: '#888', fontSize: 13 }}>Configure and manage bus routes</p>
        </div>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={fetchRoutes} style={{ borderRadius: 8 }}>
            Refresh
          </Button>
          <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd} style={{ borderRadius: 8, color: '#fff' }}>
              Add New Route
            </Button>
          </motion.div>
        </Space>
      </motion.div>

      <motion.div variants={{ hidden: { opacity: 0, y: 10 }, visible: { opacity: 1, y: 0 } }}>
        <Card style={{ borderRadius: 12, border: '1px solid rgba(0,0,0,0.04)', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
          <Table
            columns={columns}
            dataSource={data}
            rowKey={(record) => record.RouteName}
            loading={loading}
            pagination={{ pageSize: 10, showSizeChanger: true, showQuickJumper: true }}
            scroll={{ x: 1000 }}
          />
        </Card>
      </motion.div>

      {/* Add/Edit Modal */}
      <Modal
        title={isEditMode ? 'Edit Route' : 'Add New Route'}
        open={isModalVisible}
        onCancel={() => {
          setIsModalVisible(false);
          form.resetFields();
        }}
        footer={null}
        width={800}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleFormSubmit}
          initialValues={{ DataSave: false }}
        >
          <Form.Item
            name="RouteName"
            label="Route Name"
            rules={[{ required: true, message: 'Please enter route name' }]}
          >
            <Input placeholder="e.g., Route 101" />
          </Form.Item>

          {/* Display Mode Selector */}
          <Form.Item label="Display Mode" required>
            <Select
              value={srcDesViaType}
              onChange={setSrcDesViaType}
              style={{ width: '100%' }}
            >
              <Option value="src">Src</Option>
              <Option value="src-dest">Src-Dest</Option>
              <Option value="src-dest-via">Src-Dest-Via</Option>
            </Select>
          </Form.Item>

          {/* Source Section */}
          {(srcDesViaType === 'src' || srcDesViaType === 'src-dest') && (
            <>
              <Divider orientation="left">
                {srcDesViaType === 'src' ? 'Source' : 'Source-Destination'}
              </Divider>

              <Form.Item
                name="SrcName"
                label="Stop Name"
                rules={[{ required: true, message: 'Please enter stop name' }]}
              >
                <Input placeholder="Stop name" />
              </Form.Item>

              <Form.Item label="Display Name As">
                <Row gutter={8}>
                  <Col><Checkbox>FD</Checkbox></Col>
                  <Col><Checkbox>SD</Checkbox></Col>
                  <Col><Checkbox>RD</Checkbox></Col>
                </Row>
              </Form.Item>
            </>
          )}

          {/* Destination Section (only in "src" mode) */}
          {srcDesViaType === 'src' && (
            <>
              <Divider orientation="left">Destination</Divider>

              <Form.Item
                name="DesName"
                label="Stop Name"
                rules={[{ required: true, message: 'Please enter destination name' }]}
              >
                <Input placeholder="Destination stop name" />
              </Form.Item>

              <Form.Item label="Display Name As">
                <Row gutter={8}>
                  <Col><Checkbox>FD</Checkbox></Col>
                  <Col><Checkbox>SD</Checkbox></Col>
                  <Col><Checkbox>RD</Checkbox></Col>
                </Row>
              </Form.Item>
            </>
          )}

          {/* Via Section */}
          {(srcDesViaType === 'src' || srcDesViaType === 'src-dest') && (
            <>
              <Divider orientation="left">Via</Divider>

              <Form.Item name="ViaName" label="Via (English)">
                <Input placeholder="Via Kushaiguda, Chakripuram, Nagaaram" />
              </Form.Item>

              <Form.Item name="Reg1ViaName" label="Via (Reg1)">
                <Input placeholder="Regional language 1 via" />
              </Form.Item>

              <Form.Item name="Reg2ViaName" label="Via (Reg2)">
                <Input placeholder="Regional language 2 via" />
              </Form.Item>
            </>
          )}

          {/* Src-Dest-Via mode: only Via fields */}
          {srcDesViaType === 'src-dest-via' && (
            <>
              <Divider orientation="left">Source-Destination-Via</Divider>

              <Form.Item name="ViaName" label="Via (English)">
                <Input placeholder="Full via string" />
              </Form.Item>

              <Form.Item name="Reg1ViaName" label="Via (Reg1)">
                <Input placeholder="Regional language 1" />
              </Form.Item>

              <Form.Item name="Reg2ViaName" label="Via (Reg2)">
                <Input placeholder="Regional language 2" />
              </Form.Item>
            </>
          )}

          {/* Save Status */}
          <Form.Item
            name="DataSave"
            label="Save Status"
            valuePropName="checked"
          >
            <Switch checkedChildren="Saved" unCheckedChildren="Draft" />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button
                onClick={() => {
                  setIsModalVisible(false);
                  form.resetFields();
                }}
              >
                Cancel
              </Button>
              <Button type="primary" htmlType="submit">
                {isEditMode ? 'Update' : 'Create'} Route
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </motion.div>
  );
};

export default RoutesList;