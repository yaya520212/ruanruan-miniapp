// API Configuration Manager for Ruanruan AI Agent

export const API_PROVIDERS = [
  {
    id: 'deepseek',
    name: 'DeepSeek',
    icon: '🐳',
    baseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
    models: ['deepseek-chat', 'deepseek-coder', 'deepseek-reasoner'],
    docUrl: 'https://platform.deepseek.com/'
  },
  {
    id: 'openai',
    name: 'OpenAI',
    icon: '✨',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    models: ['gpt-4o-mini', 'gpt-4o', 'gpt-3.5-turbo'],
    docUrl: 'https://platform.openai.com/'
  },
  {
    id: 'kimi',
    name: 'Kimi (Moonshot)',
    icon: '🌙',
    baseUrl: 'https://api.moonshot.cn/v1',
    defaultModel: 'moonshot-v1-8k',
    models: ['moonshot-v1-8k', 'moonshot-v1-32k'],
    docUrl: 'https://platform.moonshot.cn/'
  },
  {
    id: 'qwen',
    name: '通义千问 (DashScope)',
    icon: '🌟',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    defaultModel: 'qwen-plus',
    models: ['qwen-plus', 'qwen-turbo', 'qwen-max'],
    docUrl: 'https://dashscope.console.aliyun.com/'
  },
  {
    id: 'minimax',
    name: 'MiniMax',
    icon: '⚡',
    baseUrl: 'https://api.minimax.chat/v1',
    defaultModel: 'abab6.5s-chat',
    models: ['abab6.5s-chat', 'abab6.5g-chat'],
    docUrl: 'https://www.minimaxi.com/'
  },
  {
    id: 'custom',
    name: '自定义 OpenAI 兼容接口',
    icon: '⚙️',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    models: ['gpt-4o-mini', 'deepseek-chat', 'custom-model'],
    docUrl: ''
  }
];

const STORAGE_KEY = 'ruanruan_llm_api_config_v1';
const DEFAULT_API_KEY = 'sk-67997f2fa3664d2a8cd727e481ce26e1';

export function getApiConfig() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        providerId: parsed.providerId || 'deepseek',
        baseUrl: parsed.baseUrl || 'https://api.deepseek.com/v1',
        apiKey: parsed.apiKey || DEFAULT_API_KEY,
        model: parsed.model || 'deepseek-chat',
        temperature: parsed.temperature ?? 0.7,
      };
    }
  } catch (e) {
    console.error('Failed to load API config from localStorage:', e);
  }

  // Pre-configured default
  return {
    providerId: 'deepseek',
    baseUrl: 'https://api.deepseek.com/v1',
    apiKey: DEFAULT_API_KEY,
    model: 'deepseek-chat',
    temperature: 0.7,
  };
}

export function saveApiConfig(config) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    return true;
  } catch (e) {
    console.error('Failed to save API config to localStorage:', e);
    return false;
  }
}

export function hasValidApiKey() {
  const config = getApiConfig();
  return Boolean(config && config.apiKey && config.apiKey.trim().length > 5);
}
