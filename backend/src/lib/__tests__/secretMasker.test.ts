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
			expect(masked.config).toBe('not-json');
		});

		it('returns input if falsy', () => {
			expect(maskLLMConfig(null as any)).toBeNull();
		});
	});

	describe('mergeLLMConfigSecrets', () => {
		it('preserves existing DB key when new config contains masked placeholder', () => {
			const existingConfig = JSON.stringify({ model: 'gpt-4', api_key: 'sk-real-secret' });
			const newConfig = JSON.stringify({ model: 'gpt-4o', api_key: MASKED_SECRET_PLACEHOLDER });

			const merged = mergeLLMConfigSecrets(newConfig, existingConfig);
			const parsed = JSON.parse(merged);
			expect(parsed.api_key).toBe('sk-real-secret');
			expect(parsed.model).toBe('gpt-4o');
		});

		it('preserves existing DB key when new config omits api_key', () => {
			const existingConfig = JSON.stringify({ model: 'gpt-4', api_key: 'sk-real-secret' });
			const newConfig = JSON.stringify({ model: 'gpt-4o' });

			const merged = mergeLLMConfigSecrets(newConfig, existingConfig);
			const parsed = JSON.parse(merged);
			expect(parsed.api_key).toBe('sk-real-secret');
			expect(parsed.model).toBe('gpt-4o');
		});

		it('updates key when a new unmasked string is provided', () => {
			const existingConfig = JSON.stringify({ model: 'gpt-4', api_key: 'sk-old-secret' });
			const newConfig = JSON.stringify({ model: 'gpt-4', api_key: 'sk-new-secret' });

			const merged = mergeLLMConfigSecrets(newConfig, existingConfig);
			const parsed = JSON.parse(merged);
			expect(parsed.api_key).toBe('sk-new-secret');
		});

		it('allows clearing key when empty string is provided', () => {
			const existingConfig = JSON.stringify({ model: 'gpt-4', api_key: 'sk-old-secret' });
			const newConfig = JSON.stringify({ model: 'gpt-4', api_key: '' });

			const merged = mergeLLMConfigSecrets(newConfig, existingConfig);
			const parsed = JSON.parse(merged);
			expect(parsed.api_key).toBe('');
		});

		it('handles object input as well as JSON string', () => {
			const existingConfig = JSON.stringify({ model: 'gpt-4', api_key: 'sk-real-secret' });
			const newConfigObj = { model: 'gpt-4.1', api_key: MASKED_SECRET_PLACEHOLDER };

			const merged = mergeLLMConfigSecrets(newConfigObj, existingConfig);
			const parsed = JSON.parse(merged);
			expect(parsed.api_key).toBe('sk-real-secret');
			expect(parsed.model).toBe('gpt-4.1');
		});

		it('handles non-JSON inputs gracefully', () => {
			expect(mergeLLMConfigSecrets('plain-text', 'not-json')).toBe('plain-text');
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
			expect(sanitizeImportedConfig('bad-json')).toBe('bad-json');
		});
	});
});
