const { test, expect } = require('../fixtures/nuxeo.fixture');

test('DAM-API-001: Retrieve default domain', async ({ nuxeo }) => {
  const response = await nuxeo.getByPath('/default-domain');

  expect(response.status()).toBe(200);

  const body = await response.json();

  expect(body['entity-type']).toBe('document');
  expect(body.type).toBe('Domain');
  expect(body.path).toBe('/default-domain');
  expect(body.repository).toBe('default');
  expect(body.uid).toBeTruthy();
});

test.describe('Invalid authentication', () => {
  test.use({
    httpCredentials: {
      username: 'invalid-user',
      password: 'invalid-password',
      origin: 'http://localhost:8080',
      send: 'always'
    }
  });

  test('DAM-API-002: Reject invalid credentials', async ({ nuxeo }) => {
    const response = await nuxeo.getByPath('/default-domain');

    expect(response.status()).toBe(401);
  });
});

test('DAM-API-003: Retrieve nonexistent document', async ({ nuxeo }) => {
  const response = await nuxeo.getByPath(
    `/default-domain/qa-missing-${Date.now()}`
  );

  expect(response.status()).toBe(404);
});