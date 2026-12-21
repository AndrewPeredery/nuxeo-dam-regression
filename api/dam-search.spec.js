const { test, expect } = require('../fixtures/nuxeo.fixture');
const { randomUUID } = require('node:crypto');

test('DAM-API-007: Search asset by exact title', async ({ nuxeo }) => {
  const title = `QA-Search-${randomUUID()}`;

  const workspaceResponse = await nuxeo.createByPath(
    '/default-domain/workspaces',
    {
      'entity-type': 'document',
      name: `qa-${randomUUID()}`,
      type: 'Workspace'
    }
  );

  expect(workspaceResponse.status()).toBe(201);

  const workspace = await workspaceResponse.json();

  try {
    const assetResponse = await nuxeo.createById(workspace.uid, {
      'entity-type': 'document',
      name: 'search-asset',
      type: 'File',
      properties: {
        'dc:title': title
      }
    });

    expect(assetResponse.status()).toBe(201);

    const asset = await assetResponse.json();

    const query = `SELECT * FROM File WHERE dc:title = '${title}'`;

    await expect.poll(async () => {
      const response = await nuxeo.search(query);

      expect(response.status()).toBe(200);

      const body = await response.json();

      return body.entries.map(entry => entry.uid);
    }, {
      timeout: 10000,
      intervals: [100, 250, 500, 1000]
    }).toEqual([asset.uid]);

  } finally {
    const cleanup = await nuxeo.deleteById(workspace.uid);
    expect(cleanup.status()).toBe(204);
  }
});

test('DAM-API-008: Search for nonexistent asset', async ({ nuxeo }) => {
  const title = `missing-${randomUUID()}`;

  const query = `SELECT * FROM File WHERE dc:title = '${title}'`;

  const response = await nuxeo.search(query);

  expect(response.status()).toBe(200);

  const body = await response.json();

  expect(body.entries).toHaveLength(0);
});