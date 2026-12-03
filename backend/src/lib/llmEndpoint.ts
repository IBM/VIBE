const endpoints = new Map([
	['ollama', { base: 'http://localhost:11434', path: '/api/generate' }],
	['openai', { base: 'https://api.openai.com/v1', path: '/chat/completions' }],
	['anthropic', { base: 'https://api.anthropic.com/v1', path: '/messages' }],
	['watsonx', { base: 'https://us-south.ml.cloud.ibm.com', path: '/ml/v1/text/generation?version=2023-05-29' }],
	['bob', { base: 'https://api.us-east.bob.ibm.com', path: '/inference/v1/chat/completions' }]
]);

// Build the exact URL used for inference, including the provider-specific path.
export const getLLMEndpoint = (provider: string, baseUrl: unknown): string | undefined => {
	const endpoint = endpoints.get(provider.toLowerCase());
	if (!endpoint || (baseUrl && typeof baseUrl !== 'string')) return undefined;
	return `${baseUrl || endpoint.base}${endpoint.path}`;
};

export const sameLLMDestination = (
	oldProvider: string,
	oldBase: unknown,
	newProvider: string,
	newBase: unknown
): boolean => {
	if (oldProvider.toLowerCase() !== newProvider.toLowerCase()) return false;
	if (oldBase === newBase) return true;
	const oldUrl = getLLMEndpoint(oldProvider, oldBase);
	const newUrl = getLLMEndpoint(newProvider, newBase);
	if (!oldUrl || !newUrl) return false;
	try {
		return new URL(oldUrl).href === new URL(newUrl).href;
	} catch {
		return false;
	}
};
