const baseConfig = require('./jest.config.js');

module.exports = {
	...baseConfig,
	moduleFileExtensions: ['ts', 'js', 'json'],
	testRegex: '.*\\.e2e-spec\\.ts$',
	roots: ['<rootDir>/'],
	moduleNameMapper: {
		'@/base/(.*)': '<rootDir>/src/core/base/$1',
		'@/(.*)': '<rootDir>/src/$1',
	},
	setupFilesAfterEnv: ['<rootDir>/test/jest.setup.js'],
	testTimeout: 30000,
	modulePathIgnorePatterns: ['/dist/'],
	transformIgnorePatterns: ['/node_modules/(?!serialize-error|@loglayer).+'],
};
