import React, { useState, useEffect } from 'react';
import {
  Card, Table, Button, Space, Modal,
  Form, Input, InputNumber, Select,
  Popconfirm, message
} from 'antd';
import {
  PlusOutlined, EditOutlined, DeleteOutlined, ReloadOutlined
} from '@ant-design/icons';
import { apiService } from '../../services/api';
import { naturalCompare, naturalSort } from '../../utils/naturalSort';
import { motion } from 'framer-motion';

const { Option } = Select;

const GpsData = () => {
  const [gpsDataList, setGpsDataList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [routes, setRoutes] = useState([]);
  const [stationsByRoute, setStationsByRoute] = useState([]);
  const [form] = Form.useForm();

  const containerVariants = {
    visible: { transition: { staggerChildren: 0.06 } },
  };
  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.35 } },
  };

  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  });

  useEffect(() => {
    fetchGpsData();
    fetchRoutes();
  }, []);

  const fetchGpsData = async (page = 1, pageSize = 10) => {
    setLoading(true);
    try {
      const response = await apiService.get('/gps-data', {
        page,
        limit: pageSize,
      });

      if (response.data.success) {
        setGpsDataList(response.data.data.gpsData || []);

        setPagination({
          current: response.data.data.pagination?.page || page,
          pageSize: response.data.data.pagination?.limit || pageSize,
          total: response.data.data.pagination?.total || 0,
        });
      }
    } catch (error) {
      message.error('Failed to fetch GPS data');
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

  const fetchStationsByRoute = async (routeName) => {
    if (!routeName) {
      setStationsByRoute([]);
      return;
    }
    try {
      const response = await apiService.get(`/stations/route/${encodeURIComponent(routeName)}`);
      if (response.data.success) {
        setStationsByRoute(naturalSort(response.data.data.stations || [], s => s.StopName));
      }
    } catch (error) {
      console.error('Error fetching stations:', error);
      setStationsByRoute([]);
    }
  };

  const fetchBusStopLatLong = async (stationName) => {
    if (!stationName) {
      form.setFieldsValue({ StopIdNames: '' });
      return;
    }
    try {
      const response = await apiService.get(`/stations/bus-stop-lat-long/${encodeURIComponent(stationName)}`);
      if (response.data.success && response.data.data) {
        form.setFieldsValue({ StopIdNames: response.data.data.StopId });
      } else {
        form.setFieldsValue({ StopIdNames: '' });
        message.warning(`No GPS coordinates found for "${stationName}". Please add coordinates in the Stations form first.`);
      }
    } catch (error) {
      console.error('Error fetching GPS coordinates:', error);
      form.setFieldsValue({ StopIdNames: '' });
    }
  };

  const handleTableChange = (page, pageSize) => {
    fetchGpsData(page, pageSize);
  };

  const handleAdd = () => {
    setEditingRecord(null);
    setStationsByRoute([]);
    form.resetFields();
    setModalVisible(true);
  };

  const handleEdit = (record) => {
    setEditingRecord(record);
    form.setFieldsValue({
      RouteName: record.RouteName,
      StopName: record.StopName,
      NextStopDistance: record.NextStopDistance ? Number(record.NextStopDistance) : undefined,
      CurrentStopDistance: record.CurrentStopDistance ? Number(record.CurrentStopDistance) : undefined,
      ArrivingStopDistance: record.ArrivingStopDistance ? Number(record.ArrivingStopDistance) : undefined,
      StopIdNames: record.StopIdNames,
      StoptoStopDistance: record.StoptoStopDistance ? Number(record.StoptoStopDistance) : 0,
    });
    if (record.RouteName) {
      fetchStationsByRoute(record.RouteName);
      // Auto-fetch GPS coordinates for the editing record's station
      if (record.StopName) {
        setTimeout(() => fetchBusStopLatLong(record.StopName), 300);
      }
    }
    setModalVisible(true);
  };

  const handleFormSubmit = async (values) => {
    const submitValues = {
      ...values,
      NextStopDistance: values.NextStopDistance || null,
      CurrentStopDistance: values.CurrentStopDistance || null,
      ArrivingStopDistance: values.ArrivingStopDistance || null,
      StoptoStopDistance: values.StoptoStopDistance ?? 0,
    };

    try {
      if (editingRecord) {
        const response = await apiService.put(
          `/gps-data/${editingRecord.id}`,
          submitValues
        );

        if (response.data.success) {
          message.success('GPS data updated successfully');
          setModalVisible(false);
          fetchGpsData(pagination.current, pagination.pageSize);
        }
      } else {
        const response = await apiService.post('/gps-data', submitValues);

        if (response.data.success) {
          message.success('GPS data created successfully');
          setModalVisible(false);
          fetchGpsData(pagination.current, pagination.pageSize);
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

  const handleDelete = async (id) => {
    try {
      const response = await apiService.delete(`/gps-data/${id}`);

      if (response.data.success) {
        message.success('GPS data deleted successfully');
        fetchGpsData(pagination.current, pagination.pageSize);
      }
    } catch (error) {
      message.error('Failed to delete GPS data');
    }
  };

  const columns = [
    {
      title: 'Route',
      dataIndex: 'RouteName',
      key: 'RouteName',
      sorter: (a, b) => naturalCompare(a.RouteName || '', b.RouteName || ''),
      filters: routes.map((route) => ({
        text: route.RouteName,
        value: route.RouteName,
      })),
      onFilter: (value, record) => record.RouteName === value,
    },
    {
      title: 'Stop Name',
      dataIndex: 'StopName',
      key: 'StopName',
      sorter: (a, b) => naturalCompare(a.StopName || '', b.StopName || ''),
    },
    {
      title: 'Next Stop Dist.',
      dataIndex: 'NextStopDistance',
      key: 'NextStopDistance',
      render: (val) => val ? Number(val) : '-',
      sorter: (a, b) => Number(a.NextStopDistance || 0) - Number(b.NextStopDistance || 0),
    },
    {
      title: 'Current Stop Dist.',
      dataIndex: 'CurrentStopDistance',
      key: 'CurrentStopDistance',
      render: (val) => val ? Number(val) : '-',
      sorter: (a, b) => Number(a.CurrentStopDistance || 0) - Number(b.CurrentStopDistance || 0),
    },
    {
      title: 'Arriving Stop Dist.',
      dataIndex: 'ArrivingStopDistance',
      key: 'ArrivingStopDistance',
      render: (val) => val ? Number(val) : '-',
      sorter: (a, b) => Number(a.ArrivingStopDistance || 0) - Number(b.ArrivingStopDistance || 0),
    },
    {
      title: 'Stop ID Names',
      dataIndex: 'StopIdNames',
      key: 'StopIdNames',
      ellipsis: true,
    },
    {
      title: 'Stop-to-Stop Dist.',
      dataIndex: 'StoptoStopDistance',
      key: 'StoptoStopDistance',
      render: (val) => val ? Number(val) : '0',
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
            title="Delete GPS Data"
            description="Are you sure you want to delete this GPS record?"
            onConfirm={() => handleDelete(record.id)}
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
    <motion.div
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      <motion.div variants={itemVariants} style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 20,
      }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#1a1a2e' }}>GPS Data Management</h2>
          <p style={{ margin: '2px 0 0', color: '#888', fontSize: 13 }}>Configure GPS distances between bus stops</p>
        </div>

        <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
          <Space>
            <Button
              icon={<ReloadOutlined />}
              onClick={() => fetchGpsData(pagination.current, pagination.pageSize)}
              style={{ borderRadius: 8 }}
            >
              Refresh
            </Button>

            <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd} style={{ borderRadius: 8, color: '#fff' }}>
              Add GPS Data
            </Button>
          </Space>
        </motion.div>
      </motion.div>

      <Card style={{ borderRadius: 12, border: '1px solid rgba(0,0,0,0.04)', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
        <Table
          columns={columns}
          dataSource={gpsDataList}
          rowKey="id"
          loading={loading}
          pagination={{
            ...pagination,
            onChange: handleTableChange,
            showSizeChanger: true,
            showTotal: (total) => `Total ${total} records`,
          }}
        />
      </Card>

      <Modal
        title={editingRecord ? 'Edit GPS Data' : 'Add GPS Data'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={600}
      >
        <Form form={form} layout="vertical" onFinish={handleFormSubmit}>
          <Form.Item
            name="RouteName"
            label="Route"
            rules={[{ required: true, message: 'Please select a route' }]}
          >
            <Select
              placeholder="Select a route"
              onChange={(value) => {
                fetchStationsByRoute(value);
                form.setFieldsValue({ StopName: undefined, StopIdNames: '' });
              }}
            >
              {routes.map((route) => (
                <Option
                  key={route.RouteName}
                  value={route.RouteName}
                >
                  {route.RouteName}
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="StopName"
            label="Stop Name"
            rules={[{ required: true, message: 'Please select a stop' }]}
          >
            <Select
              placeholder="Select a stop from the route"
              showSearch
              optionFilterProp="children"
              onChange={fetchBusStopLatLong}
            >
              {stationsByRoute.map((station) => (
                <Option
                  key={station.StopName}
                  value={station.StopName}
                >
                  {station.StopName}
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="NextStopDistance"
            label="Next Stop Distance"
          >
            <InputNumber
              style={{ width: '100%' }}
              placeholder="Distance to next stop"
              min={0}
            />
          </Form.Item>

          <Form.Item
            name="CurrentStopDistance"
            label="Current Stop Distance"
          >
            <InputNumber
              style={{ width: '100%' }}
              placeholder="Distance to current stop"
              min={0}
            />
          </Form.Item>

          <Form.Item
            name="ArrivingStopDistance"
            label="Arriving Stop Distance"
          >
            <InputNumber
              style={{ width: '100%' }}
              placeholder="Distance when arriving at stop"
              min={0}
            />
          </Form.Item>

          <Form.Item
            name="StopIdNames"
            hidden
          />

          <Form.Item
            name="StoptoStopDistance"
            label="Stop-to-Stop Distance"
          >
            <InputNumber
              style={{ width: '100%' }}
              placeholder="Distance between stops"
              min={0}
              defaultValue={0}
            />
          </Form.Item>

          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">
                {editingRecord ? 'Update' : 'Create'}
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

export default GpsData;
