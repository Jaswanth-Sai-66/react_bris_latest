import React, { useState, useEffect } from 'react';
import { Card, Select, Button, Input, Spin, App, Descriptions, Alert, Space, Divider } from 'antd';
import {
  DownloadOutlined,
  FolderOpenOutlined,
  FileZipOutlined,
} from '@ant-design/icons';
import axios from 'axios';
import { naturalSort } from '../../utils/naturalSort';
import { motion } from 'framer-motion';
import BusProgress from '../../components/BusProgress';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1';

const Export = () => {
  const [groups, setGroups] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [version, setVersion] = useState('');
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState(null);
  const [selectedFolder, setSelectedFolder] = useState(null);
  const [folderName, setFolderName] = useState('');
  const [exportProgress, setExportProgress] = useState(null);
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
  }, []);

  const fetchGroups = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_BASE_URL}/export/groups`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.data.success) {
        setGroups(naturalSort(response.data.data, g => g.groupName));
      }
    } catch (err) {
      console.error('Failed to fetch groups:', err);
      setError('Failed to load groups. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGroupChange = (value) => {
    setSelectedGroup(value);
    const group = groups.find(g => g.id === value);
    setVersion(group?.versionNo || '');
  };

  const handleSelectFolder = async () => {
    if (!window.showDirectoryPicker) {
      message.warning('Folder browsing is not supported in this browser. Please use Chrome, Edge, or another Chromium-based browser.');
      return;
    }
    try {
      const dirHandle = await window.showDirectoryPicker();
      setSelectedFolder(dirHandle);
      setFolderName(dirHandle.name);
      setExportProgress(null);
      message.success(`Folder selected: ${dirHandle.name}`);
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.error('Failed to select folder:', err);
        message.error('Failed to select folder. Please try again.');
      }
    }
  };

  const handleGenerate = async () => {
    if (!selectedGroup) {
      message.warning('Please select a group');
      return;
    }

    const useFileSystemAPI = window.showDirectoryPicker;

    try {
      setGenerating(true);
      setExportProgress({ current: 0, total: 0, percent: 0 });
      const token = localStorage.getItem('token');

      if (useFileSystemAPI) {
        // Step 1: Fetch files from the API FIRST (no handle involved)
        message.info('Generating export files...');
        const response = await axios.post(
          `${API_BASE_URL}/export/files`,
          { groupId: selectedGroup, version: version || '1.0' },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        const { files, fileCount } = response.data.data;
        const total = files.length;

        // Step 2: Use pre-selected folder, or show folder picker only if none was chosen
        let dirHandle = selectedFolder;
        if (!dirHandle) {
          message.info('Select destination folder...');
          try {
            dirHandle = await window.showDirectoryPicker();
          } catch (pickerErr) {
            if (pickerErr.name === 'AbortError') {
              setGenerating(false);
              return;
            }
            throw pickerErr;
          }
        }

        // Refresh permission immediately to prevent InvalidStateError
        const perm = await dirHandle.queryPermission({ mode: 'readwrite' });
        if (perm !== 'granted') {
          try {
            await dirHandle.requestPermission({ mode: 'readwrite' });
          } catch (permErr) {
            setGenerating(false);
            message.error('Write permission denied for selected folder. Please select a different folder.');
            return;
          }
        }

        // Step 3: Write files immediately while permission is fresh
        // Phase 1: Create all subdirectories FIRST (avoids InvalidStateError from mixed create/write)
        const dirCache = { '': dirHandle };
        for (const file of files) {
          const parts = file.name.split('/');
          if (parts.length <= 1) continue;
          let currentDir = dirHandle;
          for (let p = 0; p < parts.length - 1; p++) {
            if (!parts[p]) continue;
            const path = parts.slice(0, p + 1).join('/');
            if (dirCache[path]) {
              currentDir = dirCache[path];
            } else {
              currentDir = await currentDir.getDirectoryHandle(parts[p], { create: true });
              dirCache[path] = currentDir;
            }
          }
        }

        // Phase 2: Write all files (all directories already exist — no state changes during writes)
        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          const parts = file.name.split('/');

          // Navigate to target subdirectory using cached handles
          let currentDir = dirHandle;
          for (let p = 0; p < parts.length - 1; p++) {
            if (!parts[p]) continue;
            const path = parts.slice(0, p + 1).join('/');
            currentDir = dirCache[path] || currentDir;
          }

          const fileHandle = await currentDir.getFileHandle(parts[parts.length - 1], { create: true });
          const writable = await fileHandle.createWritable();

          const hexString = (file.data || '').replace(/[\n\r]/g, '');
          if (hexString) {
            const bytes = new Uint8Array(hexString.length / 2);
            for (let j = 0; j < hexString.length; j += 2) {
              bytes[j / 2] = parseInt(hexString.substring(j, j + 2), 16);
            }
            await writable.write(bytes);
          }
          await writable.close();

          setExportProgress({ current: i + 1, total, percent: Math.round(((i + 1) / total) * 100) });
        }

        message.success(`Export complete! ${fileCount} files saved to ${dirHandle.name}`);
      } else {
        // Fallback: download ZIP
        const response = await axios.post(
          `${API_BASE_URL}/export/generate`,
          { groupId: selectedGroup, version: version || '1.0' },
          {
            headers: { Authorization: `Bearer ${token}` },
            responseType: 'blob',
          }
        );

        const blob = new Blob([response.data]);
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;

        const contentDisposition = response.headers['content-disposition'];
        let filename = 'route_db.zip';
        if (contentDisposition) {
          const filenameMatch = contentDisposition.match(/filename="?(.+)"?$/i);
          if (filenameMatch && filenameMatch[1]) {
            filename = filenameMatch[1];
          }
        }
        link.setAttribute('download', filename);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);

        message.success('Export generated successfully! Files are ready for USB copy.');
      }
    } catch (err) {
      console.error('Export failed:', err);
      if (err instanceof DOMException && err.name === 'InvalidStateError') {
        message.error('Export handle became stale. Please click "Select Folder" and try again.');
      } else {
        message.error('Failed to generate export. Please try again.');
      }
    } finally {
      setGenerating(false);
    }
  };

  const selectedGroupData = groups.find(g => g.id === selectedGroup);

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      <motion.div variants={itemVariants} style={{ marginBottom: 24 }}>
        <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#1a1a2e' }}>Export Files</h2>
        <p style={{ color: '#888', marginTop: 4, fontSize: 13 }}>
          Generate route_db files for display board communication (FDB/SDB/RDB protocol)
        </p>
      </motion.div>

      {error && (
        <Alert message={error} type="error" style={{ marginBottom: 24 }} closable />
      )}

      <div style={{ maxWidth: 800 }}>
        <motion.div variants={itemVariants}>
          <Card title="Select Group" style={{ marginBottom: 24 }}
            styles={{
              header: {
                borderRadius: '12px 12px 0 0',
                background: '#fafafa',
                borderBottom: '1px solid #f0f0f0',
              },
              body: { borderRadius: '0 0 12px 12px' },
            }}
          >
          <Space direction="vertical" style={{ width: '100%' }} size="large">
            <div>
              <label style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>
                Group
              </label>
              <Select
                value={selectedGroup}
                onChange={handleGroupChange}
                placeholder="Select a group to export"
                style={{ width: '100%' }}
                loading={loading}
                options={groups.map(g => ({
                  label: `${g.groupName} (v${g.versionNo}) - ${g.routeCount} routes`,
                  value: g.id,
                }))}
              />
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>
                Version Number
              </label>
              <Input
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                placeholder="Enter version number"
              />
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>
                Export Destination
              </label>
              <Button
                icon={<FolderOpenOutlined />}
                onClick={handleSelectFolder}
                block
                size="large"
                style={{ marginBottom: 8 }}
              >
                {folderName ? `Change Folder: ${folderName}` : 'Select Folder to Export Files'}
              </Button>
              {selectedFolder && (
                <div style={{ padding: '8px 12px', background: '#f6ffed', border: '1px solid #b7eb8f', borderRadius: 4 }}>
                  Folder selected: <strong>{folderName}</strong>
                </div>
              )}
            </div>

            <Button
              type="primary"
              icon={<DownloadOutlined />}
              onClick={handleGenerate}
              loading={generating}
              disabled={!selectedGroup}
              size="large"
              block
            >
              {generating ? 'Exporting...' : 'Export Files'}
            </Button>

            {exportProgress && (
              <BusProgress
                percent={exportProgress.percent}
                text={`${exportProgress.current} / ${exportProgress.total} files`}
              />
            )}

          </Space>
        </Card>
        </motion.div>

        {selectedGroupData && (
          <motion.div variants={itemVariants}>
          <Card title="Group Details" styles={{ body: { borderRadius: '0 0 12px 12px' } }}>
            <Descriptions bordered column={2}>
              <Descriptions.Item label="Group Name">
                {selectedGroupData.groupName}
              </Descriptions.Item>
              <Descriptions.Item label="Version">
                {selectedGroupData.versionNo}
              </Descriptions.Item>
              <Descriptions.Item label="Routes">
                {selectedGroupData.routeCount}
              </Descriptions.Item>
              <Descriptions.Item label="Front Slogans">
                {selectedGroupData.frontSloganCount}
              </Descriptions.Item>
              <Descriptions.Item label="Side Slogans">
                {selectedGroupData.sideSloganCount}
              </Descriptions.Item>
              <Descriptions.Item label="Rear Slogans">
                {selectedGroupData.rearSloganCount}
              </Descriptions.Item>
              <Descriptions.Item label="Internal Slogans">
                {selectedGroupData.internalSloganCount}
              </Descriptions.Item>
            </Descriptions>

            <Divider />

            <Alert
              type="info"
              icon={<FileZipOutlined />}
              title="Files that will be exported:"
              description={
                <div>
                  <p><strong>Files will be saved directly to the selected folder:</strong></p>
                  <ul style={{ margin: '8px 0', paddingLeft: 20 }}>
                    <li><code>*.fdb, *.sdb, *.rdb</code> - Binary packets per route</li>
                    <li><code>*.cur</code> - Current stop data files</li>
                    <li><code>*.ids</code> - Slogan data files</li>
                    <li>versionm.txt, routemas.txt, routeinf.txt, stopmas.txt</li>
                    <li>phonenum.txt, codedmsg.txt, speclmsg.txt, presloga.txt</li>
                    <li>drivrlst.txt, preDefLoc.txt, TSPPoint.txt</li>
                    <li>driver_details.txt, ConductorIds.txt, FILECOPY.LST</li>
                  </ul>
                  <p style={{ marginTop: 8 }}>
                    <strong>Protocol:</strong> FDB/SDB/RDB binary packets follow the exact display board
                    communication protocol (Header: 0xAA 0xCC, Source: VMU=1, Dest: FD=2/SD=3/RD=4/ID=5,
                    Type: 0x80, CRC checksum footer).
                  </p>
                  <p style={{ marginTop: 8 }}>
                    <strong>Usage:</strong> Copy the exported folder to a USB pendrive and insert into the
                    display board controller. The board will read the route_db files and update its display data.
                  </p>
                </div>
              }
              showIcon
            />
          </Card>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
};

export default Export;