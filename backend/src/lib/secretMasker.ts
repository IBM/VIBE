import { sameLLMDestination } from './llmEndpoint';
import type { LLMConfig } from '@ibm-vibe/types';

export const MASKED_SECRET_PLACEHOLDER = '********';

export const parseLLMConfig = (input: unknown): Record<string, unknown> | undefined => {
	try {
		const value = typeof input === 'string' ? JSON.parse(input) : input;
		if (value && typeof value === 'object' && !Array.isArray(value)) {
			return { ...value };
		}
	} catch {}
	return undefined;
};

export const maskLLMConfig = (llmConfig: LLMConfig): LLMConfig => {
	if (!llmConfig) return llmConfig;
	const parsed = parseLLMConfig(llmConfig.config);
	if (!parsed) return { ...llmConfig, config: '{}' };
	if (parsed.api_key === undefined || parsed.api_key === '') return llmConfig;
	return { ...llmConfig, config: JSON.stringify({ ...parsed, api_key: MASKED_SECRET_PLACEHOLDER }) };
};

export const mergeLLMConfigSecrets = (
	input: unknown,
	existingConfig: string,
	existingProvider: string,
	provider: string
): string => {
	const existing = parseLLMConfig(existingConfig);
	const next = input === undefined ? { ...existing } : parseLLMConfig(input);
	if (!next) throw new Error('LLM config must be a JSON object');
	if (input === undefined) delete next.api_key;

	if (next.api_key === undefined || next.api_key === MASKED_SECRET_PLACEHOLDER) {
		delete next.api_key;
		if (
			existing &&
			sameLLMDestination(existingProvider, existing.base_url, provider, next.base_url) &&
			typeof existing.api_key === 'string' &&
			existing.api_key !== MASKED_SECRET_PLACEHOLDER
		) {
			next.api_key = existing.api_key;
		}
	}
	return JSON.stringify(next);
};

export const sanitizeImportedConfig = (configStr: string): string => {
	const parsed = parseLLMConfig(configStr);
	if (!parsed) throw new Error('LLM config must be a JSON object');
	if (parsed.api_key === MASKED_SECRET_PLACEHOLDER) {
		parsed.api_key = '';
		return JSON.stringify(parsed);
	}
	return configStr;
};
