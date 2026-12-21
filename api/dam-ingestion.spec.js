const { test, expect } = require('../fixtures/nuxeo.fixture');
const { randomUUID } = require('node:crypto');

test('DAM-API-006: Upload and verify binary integrity', async ({ nuxeo }) => {
  const fileName = 'qa-image.png';

  const image = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    'base64'
  );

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

  let batchId;
  let attached = false;

  try {
    const batchResponse = await nuxeo.createBatch();

    expect(batchResponse.status()).toBe(200);

    batchId = (await batchResponse.json()).batchId;

    expect(batchId).toBeTruthy();

    const uploadResponse = await nuxeo.uploadFile(
      batchId,
      fileName,
      'image/png',
      image
    );

    expect(uploadResponse.status()).toBe(201);

    const assetResponse = await nuxeo.createById(workspace.uid, {
      'entity-type': 'document',
      name: 'qa-image',
      type: 'File',
      properties: {
        'dc:title': 'QA Test Image',
        'file:content': {
          'upload-batch': batchId,
          'upload-fileId': '0'
        }
      }
    });

    expect(assetResponse.status()).toBe(201);
    attached = true;

    const asset = await assetResponse.json();

    const downloadResponse = await nuxeo.downloadBlob(asset.uid);

    expect(downloadResponse.status()).toBe(200);

    const downloaded = await downloadResponse.body();

    expect(downloaded.length).toBe(image.length);
    expect(downloaded.equals(image)).toBe(true);

  } finally {
    try {
      if (batchId && !attached) {
        await nuxeo.deleteBatch(batchId);
      }
    } finally {
      const cleanup = await nuxeo.deleteById(workspace.uid);
      expect(cleanup.status()).toBe(204);
    }
  }
});