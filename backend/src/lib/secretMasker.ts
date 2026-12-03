import { LLMConfig } from '@ibm-vibe/types';

export const MASKED_SECRET_PLACEHOLDER = '********';

/**
 * Masks sensitive fields (api_key) in an LLMConfig's config JSON string.
 */
export const maskLLMConfig = (llmConfig: LLMConfig): LLMConfig => {
	if (!llmConfig || !llmConfig.config) {
		return llmConfig;
	}

	try {
		const parsed = typeof llmConfig.config === 'string' ? JSON.parse(llmConfig.config) : llmConfig.config;
		if (parsed && typeof parsed === 'object' && 'api_key' in parsed) {
			if (typeof parsed.api_key === 'string' && parsed.api_key.length > 0) {
				return {
					...llmConfig,
					config: JSON.stringify({
						...parsed,
						api_key: MASKED_SECRET_PLACEHOLDER
					})
				};
			}
		}
	} catch {
		// Non-JSON config strings are preserved unmodified
	}

	return llmConfig;
};

/**
 * Merges updated config payload with existing config from DB.
 * If updated config's api_key is masked or omitted, preserves the existing unmasked api_key.
 */
export const mergeLLMConfigSecrets = (newConfigInput: unknown, existingConfigStr: string): string => {
	let existingParsed: Record<string, unknown> = {};
	try {
		if (typeof existingConfigStr === 'string') {
			existingParsed = JSON.parse(existingConfigStr);
		}
	} catch {
		existingParsed = {};
	}

	let newParsed: Record<string, unknown> = {};
	try {
		if (typeof newConfigInput === 'string') {
			newParsed = JSON.parse(newConfigInput);
		} else if (newConfigInput && typeof newConfigInput === 'object') {
			newParsed = { ...newConfigInput } as Record<string, unknown>;
		}
	} catch {
		return typeof newConfigInput === 'string' ? newConfigInput : JSON.stringify(newConfigInput);
	}

	if (
		newParsed.api_key === MASKED_SECRET_PLACEHOLDER ||
		(newParsed.api_key === undefined && existingParsed.api_key !== undefined)
	) {
		if (existingParsed.api_key !== undefined) {
			newParsed.api_key = existingParsed.api_key;
		}
	}

	return JSON.stringify(newParsed);
};

/**
 * Sanitizes imported bundle config to prevent storing the masked placeholder as a real API key.
 */
export const sanitizeImportedConfig = (configStr: string): string => {
	try {
		const parsed = JSON.parse(configStr);
		if (parsed && typeof parsed === 'object' && parsed.api_key === MASKED_SECRET_PLACEHOLDER) {
			parsed.api_key = '';
			return JSON.stringify(parsed);
		}
	} catch {
		// Non-JSON config strings are preserved unmodified
	}
	return configStr;
};
