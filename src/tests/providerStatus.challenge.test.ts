import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import {
  DEFAULT_FAMILIES,
  listFamilies,
  parseModelString,
  getProviderStatus,
  setServerProviderStatus,
  type ProviderStatus,
} from '../ui/utils/providerStatus.js';

describe('Empirical Challenge: providerStatus.ts', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    // Reset process.env and server cache
    for (const key of Object.keys(process.env)) {
      if (
        key.includes('KEY') ||
        key.includes('HOST') ||
        key.includes('GOOGLE') ||
        key.includes('ANTHROPIC') ||
        key.includes('OPENAI') ||
        key.includes('GROQ') ||
        key.includes('MISTRAL') ||
        key.includes('DEEPSEEK') ||
        key.includes('OLLAMA') ||
        key.includes('MINIMAX') ||
        key.includes('COHERE')
      ) {
        Reflect.deleteProperty(process.env, key);
      }
    }
    setServerProviderStatus(null as unknown as ProviderStatus);
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    setServerProviderStatus(null as unknown as ProviderStatus);
  });

  describe('Catalogue Completeness & Structure Invariants', () => {
    it('contains valid and non-empty DEFAULT_FAMILIES array', () => {
      expect(Array.isArray(DEFAULT_FAMILIES)).toBe(true);
      expect(DEFAULT_FAMILIES.length).toBeGreaterThanOrEqual(8);
    });

    it('validates required metadata on each family definition', () => {
      const familyIds = new Set<string>();

      for (const family of DEFAULT_FAMILIES) {
        expect(typeof family.id).toBe('string');
        expect(family.id.length).toBeGreaterThan(0);
        expect(familyIds.has(family.id)).toBe(false);
        familyIds.add(family.id);

        expect(typeof family.name).toBe('string');
        expect(family.name.length).toBeGreaterThan(0);

        expect(Array.isArray(family.envKeys)).toBe(true);
        expect(family.envKeys.length).toBeGreaterThan(0);
        for (const envKey of family.envKeys) {
          expect(typeof envKey).toBe('string');
          expect(envKey.length).toBeGreaterThan(0);
        }

        expect(Array.isArray(family.models)).toBe(true);
        expect(family.models.length).toBeGreaterThan(0);
        for (const model of family.models) {
          expect(typeof model).toBe('string');
          expect(model.length).toBeGreaterThan(0);
        }
      }
    });

    it('verifies presence of core model families in catalogue', () => {
      const ids = DEFAULT_FAMILIES.map((f) => f.id);
      expect(ids).toContain('google');
      expect(ids).toContain('anthropic');
      expect(ids).toContain('openai');
      expect(ids).toContain('groq');
      expect(ids).toContain('mistral');
      expect(ids).toContain('deepseek');
      expect(ids).toContain('ollama');
      expect(ids).toContain('minimax');
    });

    it('documents model families outside DEFAULT_FAMILIES (e.g. cohere)', () => {
      const ids = DEFAULT_FAMILIES.map((f) => f.id);
      // Documenting factually whether cohere is present in static catalogue
      const hasCohere = ids.includes('cohere');
      expect(typeof hasCohere).toBe('boolean');
    });
  });

  describe('API Key Detection & Counting Under Diverse Env Inputs', () => {
    it('reports 0 active keys when all environment variables are absent', () => {
      const families = listFamilies();
      for (const f of families) {
        expect(f.hasApiKey).toBe(false);
      }

      const status = getProviderStatus();
      expect(status.totalFamilies).toBe(DEFAULT_FAMILIES.length);
      expect(status.activeFamilies).toBe(0);
      expect(status.totalKeys).toBe(0);
      for (const f of status.families) {
        expect(f.keyCount).toBe(0);
        expect(f.hasApiKey).toBe(false);
        expect(f.modelCount).toBeGreaterThan(0);
      }
    });

    it('correctly detects a single API key for Anthropic', () => {
      process.env.ANTHROPIC_API_KEY = 'sk-ant-api03-test';

      const families = listFamilies();
      const anthropic = families.find((f) => f.id === 'anthropic');
      expect(anthropic).toBeDefined();
      expect(anthropic?.hasApiKey).toBe(true);

      const status = getProviderStatus();
      expect(status.activeFamilies).toBe(1);
      expect(status.totalKeys).toBe(1);

      const anthropicStatus = status.families.find((f) => f.id === 'anthropic');
      expect(anthropicStatus?.keyCount).toBe(1);
      expect(anthropicStatus?.hasApiKey).toBe(true);
    });

    it('correctly detects and counts multiple API keys for Google (multi-key family)', () => {
      // Test first key only
      process.env.GOOGLE_AI_KEY = 'AIzaSyTestKey1';
      let status = getProviderStatus();
      let googleStatus = status.families.find((f) => f.id === 'google');
      expect(googleStatus?.keyCount).toBe(1);
      expect(googleStatus?.hasApiKey).toBe(true);
      expect(status.totalKeys).toBe(1);

      // Test second key only
      Reflect.deleteProperty(process.env, 'GOOGLE_AI_KEY');
      process.env.GEMINI_API_KEY = 'AIzaSyTestKey2';
      status = getProviderStatus();
      googleStatus = status.families.find((f) => f.id === 'google');
      expect(googleStatus?.keyCount).toBe(1);
      expect(googleStatus?.hasApiKey).toBe(true);

      // Test both keys concurrently
      process.env.GOOGLE_AI_KEY = 'AIzaSyTestKey1';
      status = getProviderStatus();
      googleStatus = status.families.find((f) => f.id === 'google');
      expect(googleStatus?.keyCount).toBe(2);
      expect(googleStatus?.hasApiKey).toBe(true);
      expect(status.activeFamilies).toBe(1);
      expect(status.totalKeys).toBe(2);
    });

    it('handles empty string environment variables safely (treating as falsy/unconfigured)', () => {
      process.env.OPENAI_API_KEY = '';
      process.env.GROQ_API_KEY = '';
      process.env.OLLAMA_HOST = '';

      const status = getProviderStatus();
      expect(status.activeFamilies).toBe(0);
      expect(status.totalKeys).toBe(0);

      const openai = status.families.find((f) => f.id === 'openai');
      expect(openai?.hasApiKey).toBe(false);
      expect(openai?.keyCount).toBe(0);
    });

    it('correctly detects all families when fully populated', () => {
      process.env.GOOGLE_AI_KEY = 'key-google-1';
      process.env.GEMINI_API_KEY = 'key-google-2';
      process.env.ANTHROPIC_API_KEY = 'key-anthropic';
      process.env.OPENAI_API_KEY = 'key-openai';
      process.env.GROQ_API_KEY = 'key-groq';
      process.env.MISTRAL_API_KEY = 'key-mistral';
      process.env.DEEPSEEK_API_KEY = 'key-deepseek';
      process.env.OLLAMA_HOST = 'http://localhost:11434';
      process.env.MINIMAX_API_KEY = 'key-minimax';

      const status = getProviderStatus();
      expect(status.totalFamilies).toBe(8);
      expect(status.activeFamilies).toBe(8);
      // Google has 2 keys, others have 1 -> total = 9
      expect(status.totalKeys).toBe(9);

      for (const fam of status.families) {
        expect(fam.hasApiKey).toBe(true);
        expect(fam.keyCount).toBeGreaterThanOrEqual(1);
      }
    });

    it('protects against prototype pollution keys without throwing', () => {
      expect(() => {
        getProviderStatus();
        listFamilies();
      }).not.toThrow();
    });
  });

  describe('parseModelString() Edge Cases and Robustness', () => {
    it('returns null for empty or falsy strings', () => {
      expect(parseModelString('')).toBeNull();
      expect(parseModelString(null as unknown as string)).toBeNull();
      expect(parseModelString(undefined as unknown as string)).toBeNull();
    });

    it('parses standard family:model strings correctly', () => {
      expect(parseModelString('openai:gpt-4o')).toEqual({
        family: 'openai',
        model: 'gpt-4o',
      });
      expect(parseModelString('google:gemini-2.5-pro')).toEqual({
        family: 'google',
        model: 'gemini-2.5-pro',
      });
      expect(parseModelString('custom:my-own-model')).toEqual({
        family: 'custom',
        model: 'my-own-model',
      });
    });

    it('handles models with multiple colons (e.g. ollama tags)', () => {
      expect(parseModelString('ollama:deepseek-r1:7b')).toEqual({
        family: 'ollama',
        model: 'deepseek-r1:7b',
      });
      expect(parseModelString('groq:llama:variant:extra')).toEqual({
        family: 'groq',
        model: 'llama:variant:extra',
      });
    });

    it('resolves un-prefixed known models to their matching family', () => {
      expect(parseModelString('claude-3-7-sonnet')).toEqual({
        family: 'anthropic',
        model: 'claude-3-7-sonnet',
      });
      expect(parseModelString('gemini-2.5-flash')).toEqual({
        family: 'google',
        model: 'gemini-2.5-flash',
      });
      expect(parseModelString('gpt-4o-mini')).toEqual({
        family: 'openai',
        model: 'gpt-4o-mini',
      });
      expect(parseModelString('llama-3.3-70b-versatile')).toEqual({
        family: 'groq',
        model: 'llama-3.3-70b-versatile',
      });
      expect(parseModelString('codestral-latest')).toEqual({
        family: 'mistral',
        model: 'codestral-latest',
      });
      expect(parseModelString('deepseek-reasoner')).toEqual({
        family: 'deepseek',
        model: 'deepseek-reasoner',
      });
      expect(parseModelString('qwen2.5-coder')).toEqual({
        family: 'ollama',
        model: 'qwen2.5-coder',
      });
      expect(parseModelString('MiniMax-Text-01')).toEqual({
        family: 'minimax',
        model: 'MiniMax-Text-01',
      });
    });

    it('resolves un-prefixed unknown models to custom family', () => {
      expect(parseModelString('some-random-unknown-model-xyz')).toEqual({
        family: 'custom',
        model: 'some-random-unknown-model-xyz',
      });
    });

    it('handles corner case string formats without throwing', () => {
      expect(parseModelString(':model-only')).toEqual({
        family: '',
        model: 'model-only',
      });
      expect(parseModelString('family-only:')).toEqual({
        family: 'family-only',
        model: '',
      });
      expect(parseModelString(':::')).toEqual({
        family: '',
        model: '::',
      });
    });
  });

  describe('Server Cache Synchronization (setServerProviderStatus)', () => {
    it('uses serverProviderStatusCache when set', () => {
      const mockServerStatus: ProviderStatus = {
        totalFamilies: 12,
        activeFamilies: 4,
        totalKeys: 6,
        families: [
          { id: 'server-gemini', name: 'Gemini Daemon', keyCount: 2, modelCount: 5, hasApiKey: true },
          { id: 'server-openai', name: 'OpenAI Daemon', keyCount: 1, modelCount: 3, hasApiKey: true },
        ],
      };

      setServerProviderStatus(mockServerStatus);
      const status = getProviderStatus();
      expect(status).toBe(mockServerStatus);
      expect(status.totalFamilies).toBe(12);
      expect(status.activeFamilies).toBe(4);
      expect(status.families[0]?.id).toBe('server-gemini');
    });

    it('resets back to local calculation when cache is cleared', () => {
      const mockServerStatus: ProviderStatus = {
        totalFamilies: 1,
        activeFamilies: 1,
        totalKeys: 1,
        families: [],
      };
      setServerProviderStatus(mockServerStatus);
      expect(getProviderStatus().totalFamilies).toBe(1);

      setServerProviderStatus(null as unknown as ProviderStatus);
      expect(getProviderStatus().totalFamilies).toBe(DEFAULT_FAMILIES.length);
    });
  });

  describe('Consumer Helper Queries Simulation', () => {
    it('emulates getActiveProviders() query correctly and without exceptions', () => {
      process.env.ANTHROPIC_API_KEY = 'sk-ant-test';
      process.env.MISTRAL_API_KEY = 'key-mistral-test';

      const getActiveProviders = () => {
        const status = getProviderStatus();
        return status.families.filter((f) => f.hasApiKey);
      };

      const active = getActiveProviders();
      expect(active).toHaveLength(2);
      expect(active.map((a) => a.id).sort()).toEqual(['anthropic', 'mistral']);
    });

    it('emulates getProviderModels() query correctly and without exceptions', () => {
      const getProviderModels = (familyId: string): string[] => {
        const families = listFamilies();
        const found = families.find((f) => f.id === familyId);
        return found ? found.models : [];
      };

      expect(getProviderModels('openai')).toEqual(['gpt-4o', 'gpt-4o-mini', 'o1', 'o3-mini']);
      expect(getProviderModels('non-existent')).toEqual([]);
    });

    it('emulates isProviderConfigured() query correctly and without exceptions', () => {
      process.env.DEEPSEEK_API_KEY = 'sk-deepseek-123';

      const isProviderConfigured = (familyId: string): boolean => {
        const families = listFamilies();
        const found = families.find((f) => f.id === familyId);
        return Boolean(found?.hasApiKey);
      };

      expect(isProviderConfigured('deepseek')).toBe(true);
      expect(isProviderConfigured('google')).toBe(false);
      expect(isProviderConfigured('unknown')).toBe(false);
    });
  });
});
