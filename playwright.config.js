module.exports = {
  testMatch:       ['**/tests/test-app.js'],
  timeout:         60_000,   // 60 s per test — API calls can take several seconds
  expect:        { timeout: 15_000 },
  reporter:        'list',
  use: {
    headless:      true,
    viewport:    { width: 1280, height: 800 },
    baseURL:       'http://localhost:8080',
  },
};
