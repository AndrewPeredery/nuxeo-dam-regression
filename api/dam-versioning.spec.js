const { test, expect } = require('../fixtures/nuxeo.fixture');
const { randomUUID } = require('node:crypto');

test('DAM-API-009: Preserve archived asset version', async ({ nuxeo }) => {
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
      name: 'versioned-asset',
      type: 'File',
      properties: {
        'dc:title': 'Original Product Asset'
      }
    });

    expect(assetResponse.status()).toBe(201);

    const asset = await assetResponse.json();

    const versionResponse = await nuxeo.createVersion(asset.uid);

    expect(versionResponse.status()).toBe(200);

    const updateResponse = await nuxeo.updateById(asset.uid, {
      'entity-type': 'document',
      properties: {
        'dc:title': 'Updated Product Asset'
      }
    });

    expect(updateResponse.status()).toBe(200);

    const liveResponse = await nuxeo.getById(asset.uid);

    expect(liveResponse.status()).toBe(200);

    const live = await liveResponse.json();

    expect(live.title).toBe('Updated Product Asset');

    const query = `SELECT * FROM Document
      WHERE ecm:isVersion = 1
      AND ecm:versionVersionableId = '${asset.uid}'`;

    await expect.poll(async () => {
      const response = await nuxeo.search(query);

      expect(response.status()).toBe(200);

      const body = await response.json();

      return body.entries.some(entry =>
        entry.isVersion === true &&
        entry.title === 'Original Product Asset' &&
        entry.uid !== asset.uid
      );
    }, {
      timeout: 10000
    }).toBe(true);

  } finally {
    const cleanup = await nuxeo.deleteById(workspace.uid);
    expect(cleanup.status()).toBe(204);
  }
});