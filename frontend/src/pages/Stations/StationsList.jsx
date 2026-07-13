import React, { useState, useEffect } from 'react';
import {
  Card, Table, Button, Space, Modal,
  Form, Input, Select,
  App, Popconfirm
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, ReloadOutlined, LoadingOutlined } from '@ant-design/icons';
import { apiService } from '../../services/api';
import { naturalCompare, naturalSort } from '../../utils/naturalSort';
import { useTranslation } from '../../utils/useTranslation';
import { useRegionalNames } from '../../utils/useRegionalNames';
import { motion } from 'framer-motion';

const { Option } = Select;

const StationsList = () => {
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingStation, setEditingStation] = useState(null);
  const [routes, setRoutes] = useState([]);
  const regionalSettings = useRegionalNames();
  const translation = useTranslation({ debounceMs: 400 });
  const [form] = Form.useForm();
  const { message } = App.useApp();

  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  });

  useEffect(() => {
    fetchStations();
    fetchRoutes();
  }, []);

  const fetchStations = async (page = 1, pageSize = 10, filters = {}) => {
    setLoading(true);
    try {
      const params = { page, limit: pageSize };

      const response = await apiService.get('/stations', params);

      if (response.data.success) {
        setStations(response.data.data.stations);

        setPagination({
          current: response.data.data.pagination.page,
          pageSize: response.data.data.pagination.limit,
          total: response.data.data.pagination.total,
        });
      }
    } catch (error) {
      message.error('Failed to fetch stations');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const fetchRoutes = async () => {
    try {
      const response = await apiService.get('/routes');
      if (response.data.success) {
        setRoutes(naturalSort(response.data.data.routes || [], r => r.RouteName));
      }
    } catch (error) {
      console.error('Error fetching routes:', error);
    }
  };

  const handleTableChange = (pagination, filters, sorter) => {
    fetchStations(pagination.current, pagination.pageSize, filters);
  };

  const handleAdd = () => {
    setEditingStation(null);
    form.resetFields();
    translation.resetFlags();
    setModalVisible(true);
  };

  const handleEdit = (record) => {
    setEditingStation(record);

    form.setFieldsValue({
      StopName: record.StopName,
      Reg1StopName: record.Reg1StopName,
      Reg2StopName: record.Reg2StopName,
      Latitude: record.Latitude || undefined,
      Longitude: record.Longitude || undefined,
    });

    translation.setInitialValues(
      record.StopName,
      record.Reg2StopName,
      record.Reg1StopName
    );
    translation.resetFlags();

    setModalVisible(true);
  };

  const handleFormSubmit = async (values) => {
    const submitValues = {
      StopName: values.StopName,
      Latitude: values.Latitude !== undefined && values.Latitude !== null
        ? String(values.Latitude)
        : null,
      Longitude: values.Longitude !== undefined && values.Longitude !== null
        ? String(values.Longitude)
        : null,
      Reg1StopName: translation.telugu,
      Reg2StopName: translation.hindi,
    };

    try {
      if (editingStation) {
        const response = await apiService.put(
          `/stations/${editingStation.StopName}`,
          submitValues
        );

        if (response.data.success) {
          message.success('Stop updated successfully');
          setModalVisible(false);
          fetchStations(pagination.current, pagination.pageSize);
        }
      } else {
        const response = await apiService.post('/stations', submitValues);

        if (response.data.success) {
          message.success('Stop created successfully');
          setModalVisible(false);
          fetchStations(pagination.current, pagination.pageSize);
        }
      }
    } catch (error) {
      const msg =
        error.response?.data?.error?.message ||
        error.response?.data?.message ||
        'Operation failed';

      message.error(msg);
    }
  };

  const handleDelete = async (stopName) => {
    try {
      const response = await apiService.delete(`/stations/${stopName}`);

      if (response.data.success) {
        message.success('Stop deleted successfully');
        fetchStations(pagination.current, pagination.pageSize);
      }
    } catch (error) {
      message.error('Failed to delete stop');
    }
  };

  const columns = [
    {
      title: 'Stop Name',
      dataIndex: 'StopName',
      key: 'StopName',
      sorter: (a, b) => naturalCompare(a.StopName, b.StopName),
    },
    {
      title: regionalSettings.regional1Name,
      dataIndex: 'Reg1StopName',
      key: 'Reg1StopName',
      ellipsis: true,
    },
    {
      title: regionalSettings.regional2Name,
      dataIndex: 'Reg2StopName',
      key: 'Reg2StopName',
      ellipsis: true,
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            Edit
          </Button>

          <Popconfirm
            title="Delete Station"
            onConfirm={() => handleDelete(record.StopName)}
            okText="Yes"
            cancelText="No"
          >
            <Button type="link" danger icon={<DeleteOutlined />}>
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
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#1a1a2e' }}>Station Management</h2>
          <p style={{ margin: '2px 0 0', color: '#888', fontSize: 13 }}>Manage bus stops and station information</p>
        </div>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={() => fetchStations(pagination.current, pagination.pageSize)} style={{ borderRadius: 8 }}>
            Refresh
          </Button>
          <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd} style={{ borderRadius: 8, color: '#fff' }}>
              Add Station
            </Button>
          </motion.div>
        </Space>
      </motion.div>

      <Card style={{ borderRadius: 12, border: '1px solid rgba(0,0,0,0.04)', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
        <Table
          columns={columns}
          dataSource={stations}
          rowKey="StopName"
          loading={loading}
          onChange={handleTableChange}
          pagination={{
            ...pagination,
            showSizeChanger: true,
            showTotal: (total) => `Total ${total} stations`,
          }}
        />
      </Card>

      <Modal
        title={editingStation ? 'Edit Station' : 'Add Station'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={700}
      >
        <Form form={form} layout="vertical" onFinish={handleFormSubmit}>
          <Form.Item
            name="StopName"
            label="Stop Name"
            rules={[{ required: true }]}
          >
            <Input
              placeholder="Enter stop name"
              onChange={(e) => translation.onEnglishChange(e.target.value)}
            />
          </Form.Item>

          <Form.Item
            name="Reg1StopName"
            label={`${regionalSettings.regional1Name}${translation.translating && !translation.isTeluguEdited ? ' (translating...)' : ''}`}
          >
            <Input
              placeholder="Auto-translated or enter manually"
              value={translation.telugu}
              onChange={(e) => translation.onTeluguChange(e.target.value)}
              suffix={
                translation.translating && !translation.isTeluguEdited
                  ? <LoadingOutlined />
                  : translation.isTeluguEdited
                    ? <span style={{ color: '#faad14', fontSize: 12 }}>(edited)</span>
                    : null
              }
            />
          </Form.Item>

          <Form.Item
            name="Reg2StopName"
            label={`${regionalSettings.regional2Name}${translation.translating && !translation.isHindiEdited ? ' (translating...)' : ''}`}
          >
            <Input
              placeholder="Auto-translated or enter manually"
              value={translation.hindi}
              onChange={(e) => translation.onHindiChange(e.target.value)}
              suffix={
                translation.translating && !translation.isHindiEdited
                  ? <LoadingOutlined />
                  : translation.isHindiEdited
                    ? <span style={{ color: '#faad14', fontSize: 12 }}>(edited)</span>
                    : null
              }
            />
          </Form.Item>

          <Form.Item
            name="Latitude"
            label="Latitude"
            rules={[
              { pattern: /^-?(\d+\.?\d*|\.\d+)$/, message: 'Enter a valid number' },
              { validator: (_, value) => { const n = parseFloat(value); if (value && (isNaN(n) || n < -90 || n > 90)) return Promise.reject('Latitude must be -90 to 90'); return Promise.resolve(); } }
            ]}
          >
            <Input placeholder="-90 to 90" />
          </Form.Item>

          <Form.Item
            name="Longitude"
            label="Longitude"
            rules={[
              { pattern: /^-?(\d+\.?\d*|\.\d+)$/, message: 'Enter a valid number' },
              { validator: (_, value) => { const n = parseFloat(value); if (value && (isNaN(n) || n < -180 || n > 180)) return Promise.reject('Longitude must be -180 to 180'); return Promise.resolve(); } }
            ]}
          >
            <Input placeholder="-180 to 180" />
          </Form.Item>

          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">
                {editingStation ? 'Update' : 'Create'}
              </Button>

              <Button onClick={() => setModalVisible(false)}>
                Cancel
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </motion.div>
  );
};

export default StationsList;