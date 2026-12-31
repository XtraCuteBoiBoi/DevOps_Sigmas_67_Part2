module.exports = {
    testEnvironment: 'node',

    testMatch: [
        '**/tests/**/*.test.js'
    ],

    testPathIgnorePatterns: [
        '<rootDir>/node_modules/',
        '<rootDir>/stryker-tmp/',
        '<rootDir>/.stryker-tmp/'
    ],

    modulePathIgnorePatterns: [
        '<rootDir>/stryker-tmp/',
        '<rootDir>/.stryker-tmp/'
    ],

    collectCoverage: false
};