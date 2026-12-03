import { LLMConfig } from '@ibm-vibe/types';
import {
	maskLLMConfig,
	mergeLLMConfigSecrets,
	sanitizeImportedConfig,
	MASKED_SECRET_PLACEHOLDER
} from '../secretMasker';

describe('secretMasker', () => {
	describe('maskLLMConfig', () => {
		it('masks non-empty api_key in config JSON', () => {
			const config: LLMConfig = {
				id: 1,
				name: 'OpenAI Test',
				provider: 'openai',
				config: JSON.stringify({ model: 'gpt-4o', api_key: 'sk-secret-123' }),
				priority: 1
			};

			const masked = maskLLMConfig(config);
			const parsed = JSON.parse(masked.config);
			expect(parsed.api_key).toBe(MASKED_SECRET_PLACEHOLDER);
			expect(parsed.model).toBe('gpt-4o');
		});

		it('leaves empty api_key untouched', () => {
			const config: LLMConfig = {
				id: 2,
				name: 'No Key',
				provider: 'ollama',
				config: JSON.stringify({ model: 'llama3', api_key: '' }),
				priority: 2
			};

			const masked = maskLLMConfig(config);
			const parsed = JSON.parse(masked.config);
			expect(parsed.api_key).toBe('');
		});

		it('handles config objects without api_key', () => {
			const config: LLMConfig = {
				id: 3,
				name: 'Ollama',
				provider: 'ollama',
				config: JSON.stringify({ model: 'llama3' }),
				priority: 3
			};

			const masked = maskLLMConfig(config);
			expect(masked.config).toBe(JSON.stringify({ model: 'llama3' }));
		});

		it('handles invalid JSON gracefully', () => {
			const config: LLMConfig = {
				id: 4,
				name: 'Bad JSON',
				provider: 'custom',
				config: 'not-json',
				priority: 4
			};

			const masked = maskLLMConfig(config);
			expect(masked.config).toBe('{}');
		});

		it('returns input if falsy', () => {
			expect(maskLLMConfig(null as any)).toBeNull();
		});
	});

	describe('mergeLLMConfigSecrets', () => {
		it('preserves existing DB key when new config contains masked placeholder', () => {
			const existingConfig = JSON.stringify({ model: 'gpt-4', api_key: 'sk-real-secret' });
			const newConfig = JSON.stringify({ model: 'gpt-4o', api_key: MASKED_SECRET_PLACEHOLDER });

			const merged = mergeLLMConfigSecrets(newConfig, existingConfig, 'openai', 'openai');
			const parsed = JSON.parse(merged);
			expect(parsed.api_key).toBe('sk-real-secret');
			expect(parsed.model).toBe('gpt-4o');
		});

		it('preserves existing DB key when new config omits api_key', () => {
			const existingConfig = JSON.stringify({ model: 'gpt-4', api_key: 'sk-real-secret' });
			const newConfig = JSON.stringify({ model: 'gpt-4o' });

			const merged = mergeLLMConfigSecrets(newConfig, existingConfig, 'openai', 'openai');
			const parsed = JSON.parse(merged);
			expect(parsed.api_key).toBe('sk-real-secret');
			expect(parsed.model).toBe('gpt-4o');
		});

		it('updates key when a new unmasked string is provided', () => {
			const existingConfig = JSON.stringify({ model: 'gpt-4', api_key: 'sk-old-secret' });
			const newConfig = JSON.stringify({ model: 'gpt-4', api_key: 'sk-new-secret' });

			const merged = mergeLLMConfigSecrets(newConfig, existingConfig, 'openai', 'openai');
			const parsed = JSON.parse(merged);
			expect(parsed.api_key).toBe('sk-new-secret');
		});

		it('allows clearing key when empty string is provided', () => {
			const existingConfig = JSON.stringify({ model: 'gpt-4', api_key: 'sk-old-secret' });
			const newConfig = JSON.stringify({ model: 'gpt-4', api_key: '' });

			const merged = mergeLLMConfigSecrets(newConfig, existingConfig, 'openai', 'openai');
			const parsed = JSON.parse(merged);
			expect(parsed.api_key).toBe('');
		});

		it('handles object input as well as JSON string', () => {
			const existingConfig = JSON.stringify({ model: 'gpt-4', api_key: 'sk-real-secret' });
			const newConfigObj = { model: 'gpt-4.1', api_key: MASKED_SECRET_PLACEHOLDER };

			const merged = mergeLLMConfigSecrets(newConfigObj, existingConfig, 'openai', 'openai');
			const parsed = JSON.parse(merged);
			expect(parsed.api_key).toBe('sk-real-secret');
			expect(parsed.model).toBe('gpt-4.1');
		});

		it('drops the saved key for a changed URL or provider, including provider-only edits', () => {
			const existing = '{"base_url":"https://old.example","api_key":"saved"}';
			expect(
				JSON.parse(mergeLLMConfigSecrets({ base_url: 'https://new.example' }, existing, 'openai', 'openai'))
			).toEqual({
				base_url: 'https://new.example'
			});
			expect(JSON.parse(mergeLLMConfigSecrets(undefined, existing, 'openai', 'anthropic'))).toEqual({
				base_url: 'https://old.example'
			});
		});

		it('preserves the saved key for equivalent runtime destinations', () => {
			const previous = '{"api_key":"saved"}';
			const update = { base_url: 'https://API.OPENAI.COM:443/v1', api_key: MASKED_SECRET_PLACEHOLDER };
			expect(JSON.parse(mergeLLMConfigSecrets(update, previous, 'OpenAI', 'openai')).api_key).toBe('saved');
			expect(JSON.parse(mergeLLMConfigSecrets(undefined, previous, 'OpenAI', 'openai')).api_key).toBe('saved');
			expect(
				JSON.parse(
					mergeLLMConfigSecrets({ base_url: 'https://api.openai.com/v2' }, previous, 'openai', 'openai')
				).api_key
			).toBeUndefined();
		});

		it('drops a placeholder when no saved key exists', () => {
			expect(mergeLLMConfigSecrets({ api_key: MASKED_SECRET_PLACEHOLDER }, '{}', 'openai', 'openai')).toBe('{}');
		});

		it('rejects non-JSON inputs', () => {
			expect(() => mergeLLMConfigSecrets('plain-text', 'not-json', 'openai', 'openai')).toThrow('JSON object');
		});
	});

	describe('sanitizeImportedConfig', () => {
		it('clears masked placeholder from imported bundle config', () => {
			const imported = JSON.stringify({ model: 'gpt-4o', api_key: MASKED_SECRET_PLACEHOLDER });
			const sanitized = sanitizeImportedConfig(imported);
			const parsed = JSON.parse(sanitized);
			expect(parsed.api_key).toBe('');
			expect(parsed.model).toBe('gpt-4o');
		});

		it('leaves real keys or configs without masked placeholder untouched', () => {
			const imported = JSON.stringify({ model: 'gpt-4o', api_key: 'sk-live-key' });
			expect(sanitizeImportedConfig(imported)).toBe(imported);
		});

		it('handles invalid JSON gracefully', () => {
			expect(() => sanitizeImportedConfig('bad-json')).toThrow('JSON object');
		});
	});
});
