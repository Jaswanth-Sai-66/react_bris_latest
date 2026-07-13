import React, { useState, useEffect } from 'react';
import {
  Card, Table, Button, Space, Tag, Modal, Form,
  Input, Select, App, Popconfirm, Divider
} from 'antd';

import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  ReloadOutlined
} from '@ant-design/icons';

import { groupApi, sloganApi } from '../../services/api';
import { naturalCompare, naturalSort } from '../../utils/naturalSort';
import { motion } from 'framer-motion';

const { Option } = Select;

const Groups = () => {
  const [groups, setGroups] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [slogans, setSlogans] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingGroup, setEditingGroup] = useState(null);

  const [form] = Form.useForm();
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
    fetchRoutes();
    fetchSlogans();
  }, []);

  // ---------------- GROUPS ----------------
  const fetchGroups = async () => {
    setLoading(true);
    try {
      const res = await groupApi.getAll();
      setGroups(
        naturalSort(res.data?.data?.groups || [], g => g.GroupName).map(
          (g, i) => ({ ...g, id: g.id ?? g.GroupName ?? `group-${i}` })
        )
      );
    } catch (error) {
      console.error("❌ Fetch Groups Error:", error);
      message.error("Failed to fetch groups");
    } finally {
      setLoading(false);
    }
  };

  // ---------------- ROUTES (FIXED) ----------------
  const fetchRoutes = async () => {
    try {
      // IMPORTANT: replace with real API
      const res = await fetch("http://localhost:3000/api/v1/routes");
      const data = await res.json();

      setRoutes(naturalSort(data?.data?.routes || [], r => r.RouteName));
    } catch (error) {
      console.error("❌ Fetch Routes Error:", error);
    }
  };

  // ---------------- SLOGANS ----------------
  const fetchSlogans = async () => {
    try {
      const res = await sloganApi.getAll();
      setSlogans(naturalSort(res.data?.data?.slogans || [], s => s.SloganIDName));
    } catch (error) {
      console.error("❌ Fetch Slogans Error:", error);
    }
  };

  // ---------------- ADD ----------------
  const handleAdd = () => {
    setEditingGroup(null);
    form.resetFields();
    setModalVisible(true);
  };

  // ---------------- EDIT ----------------
  const handleEdit = (record) => {
    setEditingGroup(record);

    form.setFieldsValue({
      GroupName: record.GroupName,
      RouteNames: record.RouteNames
        ? record.RouteNames.split(",")
        : [],
      VersionNo: record.VersionNo || '',
    });

    setModalVisible(true);
  };

  // ---------------- DELETE ----------------
  const handleDelete = async (id) => {
    try {
      await groupApi.delete(id);
      message.success("Deleted successfully");
      fetchGroups();
    } catch (error) {
      console.error(error);
      message.error("Delete failed");
    }
  };

  // ---------------- SAVE (FIXED IMPORTANT PART) ----------------
  const handleSave = async (values) => {
    try {
      const payload = {
        ...values,
        RouteNames: values.RouteNames?.join(",") || ""
      };

      if (editingGroup) {
        await groupApi.update(editingGroup.id, payload);
        message.success("Updated successfully");
      } else {
        await groupApi.create(payload);
        message.success("Created successfully");
      }

      setModalVisible(false);
      form.resetFields();
      fetchGroups();

    } catch (error) {
      console.error("❌ SAVE ERROR:", error);

      message.error(
        error.response?.data?.error?.message ||
        error.response?.data?.message ||
        "Save failed"
      );
    }
  };

  // ---------------- TABLE ----------------
  const columns = [
    {
      title: "Group Name",
      dataIndex: "GroupName",
      key: "GroupName",
      sorter: (a, b) => naturalCompare(a.GroupName, b.GroupName)
    },
    {
      title: "Routes",
      dataIndex: "RouteNames",
      key: "RouteNames",
      render: (text) => {
        if (!text) return "-";

        return (
          <Space wrap>
            {text.split(",").map((r, i) => {
              const trimmed = r.trim();
              return <Tag key={`${trimmed}-${i}`}>{trimmed}</Tag>;
            })}
          </Space>
        );
      }
    },
    {
      title: "Version",
      dataIndex: "VersionNo"
    },
    {
      title: "Actions",
      render: (_, record) => (
        <Space>
          <Button
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            Edit
          </Button>

          <Popconfirm
            title="Delete?"
            onConfirm={() => handleDelete(record.id)}
          >
            <Button danger icon={<DeleteOutlined />}>
              Delete
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ];

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      <motion.div variants={itemVariants} style={{ display: "flex", justifyContent: "space-between", alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#1a1a2e' }}>Groups</h2>
          <p style={{ margin: '2px 0 0', color: '#888', fontSize: 13 }}>Organize routes and slogans into export groups</p>
        </div>

        <Space>
          <Button icon={<ReloadOutlined />} onClick={fetchGroups} style={{ borderRadius: 8 }}>
            Refresh
          </Button>

          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd} style={{ borderRadius: 8, color: '#fff' }}>
              Add Group
            </Button>
          </motion.div>
        </Space>
      </motion.div>

      <motion.div variants={itemVariants}>
        <Card style={{ borderRadius: 12, border: '1px solid rgba(0,0,0,0.04)', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
        <Table
          rowKey={(record) => record.id ?? record.GroupName}
          dataSource={groups}
          columns={columns}
          loading={loading}
        />
      </Card>
      </motion.div>

      {/* MODAL */}
      <Modal
        open={modalVisible}
        title={editingGroup ? "Edit Group" : "Create Group"}
        onCancel={() => setModalVisible(false)}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={handleSave}>
          <Form.Item
            name="GroupName"
            label="Group Name"
            rules={[{ required: true }]}
          >
            <Input />
          </Form.Item>

          <Form.Item
            name="RouteNames"
            label="Routes"
            rules={[{ required: true }]}
          >
            <Select
              mode="multiple"
              placeholder="Select routes"
            >
              {naturalSort(routes, r => r.RouteName).map((r) => (
                <Option key={r.id ?? r.RouteName} value={r.RouteName}>
                  {r.RouteName} ({r.SrcName} → {r.DesName})
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="VersionNo"
            label="Version Number"
          >
            <Input placeholder="e.g. 1.0" />
          </Form.Item>

          <Button type="primary" htmlType="submit">
            Save
          </Button>
        </Form>
      </Modal>
    </motion.div>
  );
};

export default Groups;