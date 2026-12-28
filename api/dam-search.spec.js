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

test('DAM-API-014: Search assets by metadata', async ({ nuxeo }) => {
  const marker = `QA-Product-${randomUUID()}`;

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
    async function createAsset(name, title, description) {
      const response = await nuxeo.createById(workspace.uid, {
        'entity-type': 'document',
        name,
        type: 'File',
        properties: {
          'dc:title': title,
          'dc:description': description
        }
      });

      expect(response.status()).toBe(201);

      return response.json();
    }

    const front = await createAsset(
      'product-front',
      'Product Front Image',
      marker
    );

    const back = await createAsset(
      'product-back',
      'Product Back Image',
      marker
    );

    const unrelated = await createAsset(
      'unrelated-product',
      'Unrelated Product Image',
      `${marker}-different`
    );

    const query =
      `SELECT * FROM File WHERE dc:description = '${marker}'`;

    await expect.poll(async () => {
      const response = await nuxeo.search(query);

      expect(response.status()).toBe(200);

      const body = await response.json();
      const ids = body.entries.map(entry => entry.uid);

      return ids.sort();

    }, {
      timeout: 10000,
      intervals: [100, 250, 500, 1000]
    }).toEqual([front.uid, back.uid].sort());

    const response = await nuxeo.search(query);
    expect(response.status()).toBe(200);

    const body = await response.json();
    const ids = body.entries.map(entry => entry.uid);

    expect(ids).not.toContain(unrelated.uid);

  } finally {
    const cleanup = await nuxeo.deleteById(workspace.uid);
    expect(cleanup.status()).toBe(204);
  }
});