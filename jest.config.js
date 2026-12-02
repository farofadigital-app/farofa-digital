module.exports = {
  preset: 'jest-expo',
  testMatch: ['<rootDir>/src/**/*.test.js'],
  clearMocks: true,
  setupFiles: ['<rootDir>/jest.setup.js']
};
