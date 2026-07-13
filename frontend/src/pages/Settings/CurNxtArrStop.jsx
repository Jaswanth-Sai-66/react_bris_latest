import React, { useEffect, useState } from 'react';
import { Card, Form, Input, Button, Divider, App, Spin } from 'antd';
import { SaveOutlined, ReloadOutlined } from '@ant-design/icons';
import { curNxtArrApi, settingsApi, stopLabelsApi } from '../../services/api';
import { motion } from 'framer-motion';

const CurNxtArrStop = () => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [regional1Label, setRegional1Label] = useState('Regional Language 1');
  const [regional2Label, setRegional2Label] = useState('Regional Language 2');
  const [regional1Code, setRegional1Code] = useState('');
  const [regional2Code, setRegional2Code] = useState('');
  const [allStopLabels, setAllStopLabels] = useState({});
  const { message } = App.useApp();

  const defaultEnglishValues = {
    EngCurStop: 'Current Stop Is',
    EngNxtStop: 'Next Stop Is',
    EngArrStop: 'Arriving Stop Is',
  };

  // Fetch saved regional language details and per-language stop labels
  const fetchAllData = async () => {
    setFetching(true);
    try {
      const [langResponse, stopLabelsRes, curNxtArrRes] = await Promise.all([
        settingsApi.getLanguages(),
        stopLabelsApi.getAll(),
        curNxtArrApi.get(),
      ]);

      let lang1 = '', lang2 = '', lang1Code = '', lang2Code = '';
      if (langResponse.data.success && langResponse.data.data) {
        const { chkLang1, lang1: l1, lang1Code: c1, chkLang2, lang2: l2, lang2Code: c2 } = langResponse.data.data;
        lang1 = chkLang1 && l1 ? l1 : '';
        lang2 = chkLang2 && l2 ? l2 : '';
        lang1Code = chkLang1 && c1 ? c1 : '';
        lang2Code = chkLang2 && c2 ? c2 : '';
      }
      setRegional1Label(lang1 || 'Regional Language 1');
      setRegional2Label(lang2 || 'Regional Language 2');
      setRegional1Code(lang1Code);
      setRegional2Code(lang2Code);

      const labels = {};
      if (stopLabelsRes.data.success && stopLabelsRes.data.data) {
        for (const label of stopLabelsRes.data.data) {
          const key = `${label.languageCode}_${label.labelType}`;
          labels[key] = label.labelText || '';
        }
      }
      setAllStopLabels(labels);

      const curNxtData = curNxtArrRes.data.success && curNxtArrRes.data.data ? curNxtArrRes.data.data : {};
      const formValues = {
        EngCurStop: curNxtData?.EngCurStop || defaultEnglishValues.EngCurStop,
        EngNxtStop: curNxtData?.EngNxtStop || defaultEnglishValues.EngNxtStop,
        EngArrStop: curNxtData?.EngArrStop || defaultEnglishValues.EngArrStop,
        Reg1CurStop: lang1Code ? (labels[`${lang1Code}_CurStop`] || curNxtData?.Reg1CurStop || '') : '',
        Reg1NxtStop: lang1Code ? (labels[`${lang1Code}_NxtStop`] || curNxtData?.Reg1NxtStop || '') : '',
        Reg1ArrStop: lang1Code ? (labels[`${lang1Code}_ArrStop`] || curNxtData?.Reg1ArrStop || '') : '',
        Reg2CurStop: lang2Code ? (labels[`${lang2Code}_CurStop`] || curNxtData?.Reg2CurStop || '') : '',
        Reg2NxtStop: lang2Code ? (labels[`${lang2Code}_NxtStop`] || curNxtData?.Reg2NxtStop || '') : '',
        Reg2ArrStop: lang2Code ? (labels[`${lang2Code}_ArrStop`] || curNxtData?.Reg2ArrStop || '') : '',
      };
      form.setFieldsValue(formValues);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const handleSave = async (values) => {
    setLoading(true);
    try {
      if (regional1Code || regional2Code) {
        const labels = [];
        if (regional1Code) {
          labels.push({ languageCode: regional1Code, labelType: 'CurStop', labelText: values.Reg1CurStop });
          labels.push({ languageCode: regional1Code, labelType: 'NxtStop', labelText: values.Reg1NxtStop });
          labels.push({ languageCode: regional1Code, labelType: 'ArrStop', labelText: values.Reg1ArrStop });
        }
        if (regional2Code) {
          labels.push({ languageCode: regional2Code, labelType: 'CurStop', labelText: values.Reg2CurStop });
          labels.push({ languageCode: regional2Code, labelType: 'NxtStop', labelText: values.Reg2NxtStop });
          labels.push({ languageCode: regional2Code, labelType: 'ArrStop', labelText: values.Reg2ArrStop });
        }
        await stopLabelsApi.save(labels);
      }

      const response = await curNxtArrApi.save(values);
      if (response.data.success) {
        await fetchAllData();
        message.success('Stop labels saved successfully!');
      }
    } catch (error) {
      message.error('Failed to save stop labels');
      console.error('Error saving stop labels:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    await fetchAllData();
    message.info('Form reset to saved values');
  };

  const containerVariants = { visible: { transition: { staggerChildren: 0.06 } } };
  const itemVariants = { hidden: { opacity: 0, y: 15 }, visible: { opacity: 1, y: 0, transition: { duration: 0.35 } } };

  return (
    <Spin spinning={fetching}>
      <motion.div
        initial="hidden"
        animate="visible"
        variants={containerVariants}
      >
        <motion.div variants={itemVariants}>
        <Card
          title="Stop Label Configuration"
          extra={
            <Button
              icon={<ReloadOutlined />}
              onClick={handleReset}
              disabled={fetching}
            >
              Reset to Saved
            </Button>
          }
        >
          <Form
            form={form}
            layout="vertical"
            onFinish={handleSave}
          >
            <Divider orientation="left">Current Stop Labels</Divider>

            <Form.Item name="EngCurStop" label="English">
              <Input placeholder="e.g. Current Stop Is" />
            </Form.Item>

            <Form.Item name="Reg1CurStop" label={regional1Label}>
              <Input placeholder={`${regional1Label} current stop text`} />
            </Form.Item>

            <Form.Item name="Reg2CurStop" label={regional2Label}>
              <Input placeholder={`${regional2Label} current stop text`} />
            </Form.Item>

            <Divider orientation="left">Next Stop Labels</Divider>

            <Form.Item name="EngNxtStop" label="English">
              <Input placeholder="e.g. Next Stop Is" />
            </Form.Item>

            <Form.Item name="Reg1NxtStop" label={regional1Label}>
              <Input placeholder={`${regional1Label} next stop text`} />
            </Form.Item>

            <Form.Item name="Reg2NxtStop" label={regional2Label}>
              <Input placeholder={`${regional2Label} next stop text`} />
            </Form.Item>

            <Divider orientation="left">Arriving Stop Labels</Divider>

            <Form.Item name="EngArrStop" label="English">
              <Input placeholder="e.g. Arriving Stop Is" />
            </Form.Item>

            <Form.Item name="Reg1ArrStop" label={regional1Label}>
              <Input placeholder={`${regional1Label} arriving stop text`} />
            </Form.Item>

            <Form.Item name="Reg2ArrStop" label={regional2Label}>
              <Input placeholder={`${regional2Label} arriving stop text`} />
            </Form.Item>

            <Divider />

            <Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                icon={<SaveOutlined />}
                loading={loading}
                disabled={fetching}
              >
                Save Changes
              </Button>
            </Form.Item>
          </Form>
        </Card>
        </motion.div>
      </motion.div>
    </Spin>
  );
};

export default CurNxtArrStop;
