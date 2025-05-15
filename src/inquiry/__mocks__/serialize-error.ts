// Mock for serialize-error
export const serializeError = (error: Error): Record<string, any> => {
	return {
		name: error.name,
		message: error.message,
		stack: error.stack,
	};
};
