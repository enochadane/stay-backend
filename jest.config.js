module.exports = {
	moduleFileExtensions: ['js', 'json', 'ts'],
	rootDir: '.',
	testRegex: '.*\\.spec\\.ts$',
	transform: {
		'^.+\\.(t|j)s$': 'ts-jest',
	},
	collectCoverageFrom: ['**/*.(t|j)s'],
	coverageDirectory: './coverage',
	testEnvironment: 'node',
	roots: ['<rootDir>/src/'],
	moduleNameMapper: {
		'@/base/(.*)': '<rootDir>/src/core/base/$1',
		'@/(.*)': '<rootDir>/src/$1',
	},
	modulePaths: ['<rootDir>'],
	transformIgnorePatterns: ['node_modules/(?!serialize-error|@loglayer|dayjs)'],
	globals: {
		'ts-jest': {
			isolatedModules: true,
			allowJs: true,
		},
	},
};
