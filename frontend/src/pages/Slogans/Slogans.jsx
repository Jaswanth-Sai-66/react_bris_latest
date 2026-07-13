import React, { useState, useEffect } from 'react';
import { Card, Table, Button, Space, Modal, Form, Input, App, Popconfirm, Select } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, ReloadOutlined } from '@ant-design/icons';
import { sloganApi, groupApi } from '../../services/api';
import { naturalSort } from '../../utils/naturalSort';
import { useRegionalNames } from '../../utils/useRegionalNames';
import { motion } from 'framer-motion';

const { Option } = Select;

const Slogans = () => {
  const [slogans, setSlogans] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingSlogan, setEditingSlogan] = useState(null);
  const [groups, setGroups] = useState([]);
  const regionalSettings = useRegionalNames();
  const [form] = Form.useForm();
  const { message } = App.useApp();

  const containerVariants = {
    visible: { transition: { staggerChildren: 0.06 } },
  };
  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.35 } },
  };

  // Fetch slogans on mount
  useEffect(() => {
    fetchSlogans();
    fetchGroups();
  }, []);

  // Fetch slogans from API
  const fetchSlogans = async () => {
    setLoading(true);
    try {
      const response = await sloganApi.getAll();
      setSlogans(naturalSort(response.data.data.slogans || [], s => s.SloganIDName));
    } catch (error) {
      message.error('Failed to fetch slogans');
      console.error('Error fetching slogans:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch groups for dropdown
  const fetchGroups = async () => {
    try {
      const response = await groupApi.getAll();
      setGroups(naturalSort(response.data.data.groups || [], g => g.GroupName));
    } catch (error) {
      console.error('Error fetching groups:', error);
    }
  };

  // Fetch regional language names from settings
  const fetchRegionalSettings = async () => {
    try {
      const response = await settingsApi.get();
      if (response.data.success && response.data.data) {
        const { regional1Name, regional2Name } = response.data.data;
        setRegionalSettings({
          regional1Name: getLanguageFullName(regional1Name) || 'Regional 1',
          regional2Name: getLanguageFullName(regional2Name) || 'Regional 2',
        });
      }
    } catch (error) {
      console.error('Error fetching regional settings:', error);
    }
  };

  // Open modal for adding new slogan
  const handleAdd = () => {
    setEditingSlogan(null);
    form.resetFields();
    setModalVisible(true);
  };

  // Open modal for editing slogan
  const handleEdit = (record) => {
    setEditingSlogan(record);
    form.setFieldsValue({
      SloganIDName: record.SloganIDName,
      Line1Data: record.Line1Data,
      Reg1data: record.Reg1data,
      Reg2Data: record.Reg2Data,
      DisplayBoardType: record.DisplayBoardType,
    });
    setModalVisible(true);
  };

  // Delete slogan
  const handleDelete = async (id) => {
    try {
      await sloganApi.delete(id);
      message.success('Slogan deleted successfully');
      fetchSlogans();
    } catch (error) {
      message.error('Failed to delete slogan');
      console.error('Error deleting slogan:', error);
    }
  };

  // Save slogan (create or update)
  const handleSave = async (values) => {
    try {
      if (!values.Line1Data && !values.Reg1data && !values.Reg2Data) {
        message.error('At least one language slogan must be provided');
        return;
      }

      if (editingSlogan) {
        await sloganApi.update(editingSlogan.SloganIDName, values);
        message.success('Slogan updated successfully');
      } else {
        await sloganApi.create(values);
        message.success('Slogan created successfully');
      }
      setModalVisible(false);
      form.resetFields();
      fetchSlogans();
    } catch (error) {
      message.error(error.response?.data?.message || 'Failed to save slogan');
      console.error('Error saving slogan:', error);
    }
  };

  const columns = [
    {
      title: 'Slogan ID',
      dataIndex: 'SloganIDName',
      key: 'SloganIDName',
    },
    {
      title: 'English (Line 1)',
      dataIndex: 'Line1Data',
      key: 'Line1Data',
      ellipsis: true,
    },
    {
      title: regionalSettings.regional1Name,
      dataIndex: 'Reg1data',
      key: 'Reg1data',
      ellipsis: true,
    },
    {
      title: regionalSettings.regional2Name,
      dataIndex: 'Reg2Data',
      key: 'Reg2Data',
      ellipsis: true,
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
            title="Delete Slogan"
            description="Are you sure you want to delete this slogan?"
            onConfirm={() => handleDelete(record.SloganIDName)}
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
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
      <motion.div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#1a1a2e' }}>Slogan Management</h2>
          <p style={{ margin: '2px 0 0', color: '#888', fontSize: 13 }}>Create and manage display slogans</p>
        </div>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={fetchSlogans} style={{ borderRadius: 8 }}>
            Refresh
          </Button>
          <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd} style={{ borderRadius: 8, color: '#fff' }}>
              Add New Slogan
            </Button>
          </motion.div>
        </Space>
      </motion.div>

      <Card style={{ borderRadius: 12, border: '1px solid rgba(0,0,0,0.04)', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
        <Table
          columns={columns}
          dataSource={slogans}
          rowKey="SloganIDName"
          loading={loading}
          pagination={{ pageSize: 10 }}
        />
      </Card>

      {/* Add/Edit Modal */}
      <Modal
        title={editingSlogan ? 'Edit Slogan' : 'Add New Slogan'}
        open={modalVisible}
        onCancel={() => {
          setModalVisible(false);
          form.resetFields();
        }}
        footer={null}
        width={700}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSave}
        >
          <Form.Item
            name="SloganIDName"
            label="Slogan ID Name"
            rules={[{ required: true, message: 'Please enter slogan ID' }]}
          >
            <Input placeholder="Enter slogan ID" />
          </Form.Item>

          <Form.Item
            name="DisplayBoardType"
            label="Display Board Type"
          >
            <Select>
              <Option value={1}>Internal Display</Option>
              <Option value={2}>Front Display</Option>
              <Option value={3}>Rear Display</Option>
              <Option value={4}>Side Display</Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="Line1Data"
            label="English (Line 1)"
          >
            <Input.TextArea 
              rows={3} 
              placeholder="Enter English slogan" 
              maxLength={500}
              showCount
            />
          </Form.Item>

          <Form.Item
            name="Reg1data"
            label={`${regionalSettings.regional1Name} Data`}
          >
            <Input.TextArea 
              rows={3} 
              placeholder={`Enter ${regionalSettings.regional1Name} slogan`} 
              maxLength={500}
              showCount
            />
          </Form.Item>

          <Form.Item
            name="Reg2Data"
            label={`${regionalSettings.regional2Name} Data`}
          >
            <Input.TextArea 
              rows={3} 
              placeholder={`Enter ${regionalSettings.regional2Name} slogan`} 
              maxLength={500}
              showCount
            />
          </Form.Item>

          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">
                {editingSlogan ? 'Update' : 'Create'}
              </Button>
              <Button onClick={() => {
                setModalVisible(false);
                form.resetFields();
              }}>
                Cancel
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </motion.div>
  );
};

export default Slogans;