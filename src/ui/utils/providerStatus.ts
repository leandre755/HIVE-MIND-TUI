export interface ProviderFamilyDefinition {
  id: string;
  name: string;
  envKeys: string[];
  models: string[];
}

export interface ProviderFamilyStatus {
  id: string;
  name?: string;
  keyCount: number;
  modelCount: number;
  hasApiKey: boolean;
}

export interface ProviderStatus {
  totalFamilies: number;
  activeFamilies: number;
  totalKeys: number;
  families: ProviderFamilyStatus[];
}

export interface ProviderFamilyInfo {
  id: string;
  name: string;
  models: string[];
  hasApiKey: boolean;
}

export const DEFAULT_FAMILIES: ProviderFamilyDefinition[] = [
  {
    id: 'google',
    name: 'Google Gemini',
    envKeys: ['GOOGLE_AI_KEY', 'GEMINI_API_KEY'],
    models: [
      'gemini-2.5-pro',
      'gemini-2.5-flash',
      'gemini-2.0-flash',
      'gemini-1.5-pro',
      'gemini-1.5-flash',
    ],
  },
  {
    id: 'anthropic',
    name: 'Anthropic Claude',
    envKeys: ['ANTHROPIC_API_KEY'],
    models: ['claude-3-7-sonnet', 'claude-3-5-sonnet', 'claude-3-5-haiku', 'claude-3-opus'],
  },
  {
    id: 'openai',
    name: 'OpenAI GPT',
    envKeys: ['OPENAI_API_KEY'],
    models: ['gpt-4o', 'gpt-4o-mini', 'o1', 'o3-mini'],
  },
  {
    id: 'groq',
    name: 'Groq',
    envKeys: ['GROQ_API_KEY'],
    models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'mixtral-8x7b-32768'],
  },
  {
    id: 'mistral',
    name: 'Mistral AI',
    envKeys: ['MISTRAL_API_KEY'],
    models: ['mistral-large-latest', 'mistral-small-latest', 'codestral-latest'],
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    envKeys: ['DEEPSEEK_API_KEY'],
    models: ['deepseek-chat', 'deepseek-reasoner'],
  },
  {
    id: 'ollama',
    name: 'Ollama (Local)',
    envKeys: ['OLLAMA_HOST'],
    models: ['llama3.2', 'qwen2.5-coder', 'mistral', 'deepseek-r1'],
  },
  {
    id: 'minimax',
    name: 'MiniMax',
    envKeys: ['MINIMAX_API_KEY'],
    models: ['MiniMax-Text-01', 'abab6.5s-chat'],
  },
];

let serverProviderStatusCache: ProviderStatus | null = null;

export function setServerProviderStatus(status: ProviderStatus): void {
  serverProviderStatusCache = status;
}

export function listFamilies(): ProviderFamilyInfo[] {
  return DEFAULT_FAMILIES.map((family) => {
    const hasKey = family.envKeys.some((k) => !!Reflect.get(process.env, k));
    return {
      id: family.id,
      name: family.name,
      models: family.models,
      hasApiKey: hasKey,
    };
  });
}

export function parseModelString(modelStr: string): { family: string; model: string } | null {
  if (!modelStr) return null;
  if (modelStr.includes(':')) {
    const [family, ...rest] = modelStr.split(':');
    return { family, model: rest.join(':') };
  }
  for (const f of DEFAULT_FAMILIES) {
    if (f.models.includes(modelStr)) {
      return { family: f.id, model: modelStr };
    }
  }
  return { family: 'custom', model: modelStr };
}

export function getProviderStatus(): ProviderStatus {
  if (serverProviderStatusCache) {
    return serverProviderStatusCache;
  }
  const families: ProviderFamilyStatus[] = DEFAULT_FAMILIES.map((family) => {
    const activeKeys = family.envKeys.filter((k) => !!Reflect.get(process.env, k)).length;
    return {
      id: family.id,
      name: family.name,
      keyCount: activeKeys,
      modelCount: family.models.length,
      hasApiKey: activeKeys > 0,
    };
  });
  const activeFamilies = families.filter((f) => f.keyCount > 0).length;
  const totalKeys = families.reduce((sum, f) => sum + f.keyCount, 0);
  return { totalFamilies: families.length, activeFamilies, totalKeys, families };
}
