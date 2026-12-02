import React, { useState, useEffect } from 'react';
import { X, Key, Sparkles, CheckCircle2, AlertCircle, ExternalLink, Eye, EyeOff, RefreshCw, Cpu } from 'lucide-react';
import { API_PROVIDERS, getApiConfig, saveApiConfig } from '../utils/apiConfig';
import { testApiConnection } from '../utils/aiEngine';
import { playPopSound, playTsundereBoing } from '../utils/soundEffects';

export default function ApiSettingsModal({ isOpen = false, onClose = () => {}, onConfigSaved = () => {} }) {
  const [providerId, setProviderId] = useState('deepseek');
  const [baseUrl, setBaseUrl] = useState('https://api.deepseek.com/v1');
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('deepseek-chat');
  const [temperature, setTemperature] = useState(0.7);

  const [showKey, setShowKey] = useState(false);
  const [testStatus, setTestStatus] = useState('idle'); // 'idle' | 'testing' | 'success' | 'error'
  const [testResult, setTestResult] = useState('');
  const [saveSuccessTip, setSaveSuccessTip] = useState(false);

  // 加载当前已有配置
  useEffect(() => {
    if (isOpen) {
      const config = getApiConfig();
      setProviderId(config.providerId || 'deepseek');
      setBaseUrl(config.baseUrl || 'https://api.deepseek.com/v1');
      setApiKey(config.apiKey || '');
      setModel(config.model || 'deepseek-chat');
      setTemperature(config.temperature ?? 0.7);
      setTestStatus('idle');
      setTestResult('');
      setSaveSuccessTip(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // 切换 Provider 预设
  const handleProviderSelect = (provider) => {
    playPopSound();
    setProviderId(provider.id);
    setBaseUrl(provider.baseUrl);
    setModel(provider.defaultModel);
    setTestStatus('idle');
    setTestResult('');
  };

  // 测试连接
  const handleTestConnection = async () => {
    if (!apiKey.trim()) {
      setTestStatus('error');
      setTestResult('请先输入 API Key 再进行测试连接哦~');
      return;
    }

    setTestStatus('testing');
    setTestResult('正在向软软发送测试碎碎念...');
    playTsundereBoing();

    try {
      const currentConfig = {
        providerId,
        baseUrl: baseUrl.trim(),
        apiKey: apiKey.trim(),
        model: model.trim(),
        temperature
      };
      const reply = await testApiConnection(currentConfig);
      setTestStatus('success');
      setTestResult(`连接成功！软软在线回应：\n“${reply.slice(0, 80)}...”`);
      playPopSound();
    } catch (err) {
      setTestStatus('error');
      setTestResult(`连接失败：${err.message || '网络错误或 Key 无效'}`);
    }
  };

  // 保存配置
  const handleSave = (e) => {
    e.preventDefault();
    playPopSound();

    const newConfig = {
      providerId,
      baseUrl: baseUrl.trim(),
      apiKey: apiKey.trim(),
      model: model.trim(),
      temperature
    };

    saveApiConfig(newConfig);
    setSaveSuccessTip(true);
    if (onConfigSaved) onConfigSaved(newConfig);

    setTimeout(() => {
      onClose();
    }, 600);
  };

  const currentProvider = API_PROVIDERS.find(p => p.id === providerId) || API_PROVIDERS[0];

  return (
    <div className="ruanruan-modal-backdrop animate-fade-in" onClick={onClose}>
      <div 
        className="api-settings-card-wrapper animate-scale-up" 
        onClick={(e) => e.stopPropagation()}
      >
        {/* 关闭按钮 */}
        <button className="modal-close-btn" onClick={onClose}>
          <X size={20} />
        </button>

        {/* 顶部标题 */}
        <div className="api-modal-header">
          <div className="header-icon-wrap">
            <Key size={22} className="key-icon" />
          </div>
          <div className="header-text-wrap">
            <h2 className="modal-title">接入大模型 API Key</h2>
            <p className="modal-subtitle">连接大模型，让软软能够回应当天的记录。</p>
          </div>
        </div>

        {/* 表单内容 */}
        <form className="api-settings-form" onSubmit={handleSave}>
          {/* 1. 服务商快捷切换 */}
          <div className="form-group">
            <label className="form-label">
              <span>选择大模型服务商</span>
              {currentProvider.docUrl && (
                <a 
                  href={currentProvider.docUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="provider-doc-link"
                  title="前往服务商后台获取 API Key"
                >
                  获取 {currentProvider.name} Key <ExternalLink size={12} />
                </a>
              )}
            </label>
            <div className="provider-pill-grid">
              {API_PROVIDERS.map((p) => (
                <button
                  type="button"
                  key={p.id}
                  className={`provider-chip ${providerId === p.id ? 'active' : ''}`}
                  onClick={() => handleProviderSelect(p)}
                >
                  <span className="p-icon">{p.icon}</span>
                  <span className="p-name">{p.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 2. API Key 输入 */}
          <div className="form-group">
            <label className="form-label" htmlFor="apiKeyInput">
              <span>API Key <span className="required-star">*</span></span>
              <span className="label-hint">保存在本地浏览器，并直接发送给你选择的模型服务商</span>
            </label>
            <div className="input-with-action">
              <input
                id="apiKeyInput"
                type={showKey ? 'text' : 'password'}
                className="api-input-field"
                placeholder="sk-..."
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                autoComplete="off"
                required
              />
              <button 
                type="button" 
                className="toggle-visibility-btn"
                onClick={() => setShowKey(!showKey)}
                title={showKey ? '隐藏密钥' : '显示密钥'}
              >
                {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* 3. Base URL 与 模型名 */}
          <div className="form-row-dual">
            <div className="form-group flex-1">
              <label className="form-label">接口地址 (Base URL)</label>
              <input
                type="text"
                className="api-input-field text-sm"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                placeholder="https://api.deepseek.com/v1"
                required
              />
            </div>

            <div className="form-group flex-1">
              <label className="form-label">模型标识 (Model)</label>
              <input
                type="text"
                className="api-input-field text-sm"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="deepseek-chat"
                required
              />
            </div>
          </div>

          {/* 4. 测试连接反馈框 */}
          {testStatus !== 'idle' && (
            <div className={`test-feedback-box ${testStatus} animate-fade-in`}>
              <div className="feedback-header">
                {testStatus === 'testing' && <RefreshCw size={15} className="animate-spin" />}
                {testStatus === 'success' && <CheckCircle2 size={15} className="text-green" />}
                {testStatus === 'error' && <AlertCircle size={15} className="text-red" />}
                <span className="feedback-title">
                  {testStatus === 'testing' ? '正在连接...' : testStatus === 'success' ? '连接正常' : '连接异常'}
                </span>
              </div>
              <p className="feedback-text">{testResult}</p>
            </div>
          )}

          {/* 底部按钮栏 */}
          <div className="api-modal-footer">
            <button
              type="button"
              className="test-conn-btn"
              onClick={handleTestConnection}
              disabled={testStatus === 'testing' || !apiKey.trim()}
            >
              <Cpu size={16} />
              <span>{testStatus === 'testing' ? '测试中...' : '测试连接'}</span>
            </button>

            <div className="footer-right-actions">
              <button type="button" className="cancel-btn" onClick={onClose}>
                取消
              </button>
              <button type="submit" className="save-config-btn">
                <Sparkles size={16} />
                <span>{saveSuccessTip ? '已保存！' : '保存并激活'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
