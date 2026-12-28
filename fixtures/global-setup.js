const { request } = require('@playwright/test');

module.exports = async function globalSetup(config) {
  const { baseURL, httpCredentials } = config.projects[0].use;

  if (!httpCredentials?.username || !httpCredentials?.password) {
    throw new Error(
      'Preflight failed: NUXEO_USER or NUXEO_PASSWORD is missing.'
    );
  }

  const context = await request.newContext({
    baseURL,
    httpCredentials,
    timeout: 10000
  });

  try {
    const response = await context.get(
      '/nuxeo/api/v1/path/default-domain'
    );

    if (response.status() !== 200) {
      throw new Error(
        `Preflight failed: Nuxeo returned HTTP ${response.status()}.`
      );
    }

    console.log('Preflight passed: Nuxeo API is accessible.');
  } finally {
    await context.dispose();
  }
};