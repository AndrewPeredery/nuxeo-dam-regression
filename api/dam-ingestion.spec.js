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

test('DAM-API-013: Replace asset binary and verify integrity', async ({ nuxeo }) => {
  const original = Buffer.from('Original QA asset content');
  const replacement = Buffer.from('Updated QA asset content - revision 2');
  const title = 'QA Binary Replacement Asset';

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
  const pendingBatches = new Set();

  async function upload(fileName, content) {
    const batchResponse = await nuxeo.createBatch();
    expect(batchResponse.status()).toBe(200);

    const { batchId } = await batchResponse.json();
    expect(batchId).toBeTruthy();

    pendingBatches.add(batchId);

    const response = await nuxeo.uploadFile(
      batchId,
      fileName,
      'text/plain',
      content
    );

    expect(response.status()).toBe(201);

    return batchId;
  }

  try {
    const originalBatch = await upload('original.txt', original);

    const createdResponse = await nuxeo.createById(workspace.uid, {
      'entity-type': 'document',
      name: 'replacement-asset',
      type: 'File',
      properties: {
        'dc:title': title,
        'file:content': {
          'upload-batch': originalBatch,
          'upload-fileId': '0'
        }
      }
    });

    expect(createdResponse.status()).toBe(201);
    pendingBatches.delete(originalBatch);

    const asset = await createdResponse.json();

    const originalDownload = await nuxeo.downloadBlob(asset.uid);

    expect(originalDownload.status()).toBe(200);
    expect(await originalDownload.body()).toEqual(original);

    const replacementBatch = await upload(
      'replacement.txt',
      replacement
    );

    const updatedResponse = await nuxeo.updateById(asset.uid, {
      'entity-type': 'document',
      properties: {
        'file:content': {
          'upload-batch': replacementBatch,
          'upload-fileId': '0'
        }
      }
    });

    expect(updatedResponse.status()).toBe(200);
    pendingBatches.delete(replacementBatch);

    const verification = await nuxeo.getById(asset.uid);
    expect(verification.status()).toBe(200);

    const updated = await verification.json();

    expect(updated.uid).toBe(asset.uid);
    expect(updated.path).toBe(asset.path);
    expect(updated.title).toBe(title);

    const finalDownload = await nuxeo.downloadBlob(asset.uid);

    expect(finalDownload.status()).toBe(200);

    const downloaded = await finalDownload.body();

    expect(downloaded).toEqual(replacement);
    expect(downloaded.equals(original)).toBe(false);

  } finally {
    try {
      for (const batchId of pendingBatches) {
        await nuxeo.deleteBatch(batchId);
      }
    } finally {
      const cleanup = await nuxeo.deleteById(workspace.uid);
      expect(cleanup.status()).toBe(204);
    }
  }
});

test('DAM-API-016: Copy asset and preserve binary integrity', async ({ nuxeo }) => {
  const content = Buffer.from('QA content for asset duplication');
  const title = 'QA Original Asset';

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
    const folderResponse = await nuxeo.createById(workspace.uid, {
      'entity-type': 'document',
      name: 'destination',
      type: 'Folder'
    });

    expect(folderResponse.status()).toBe(201);

    const destination = await folderResponse.json();

    const batchResponse = await nuxeo.createBatch();
    expect(batchResponse.status()).toBe(200);

    batchId = (await batchResponse.json()).batchId;

    const uploadResponse = await nuxeo.uploadFile(
      batchId,
      'original.txt',
      'text/plain',
      content
    );

    expect(uploadResponse.status()).toBe(201);

    const assetResponse = await nuxeo.createById(workspace.uid, {
      'entity-type': 'document',
      name: 'original-asset',
      type: 'File',
      properties: {
        'dc:title': title,
        'file:content': {
          'upload-batch': batchId,
          'upload-fileId': '0'
        }
      }
    });

    expect(assetResponse.status()).toBe(201);
    attached = true;

    const original = await assetResponse.json();

    const copyResponse = await nuxeo.copyDocument(
      original.uid,
      destination.path
    );

    expect(copyResponse.status(), await copyResponse.text()).toBe(200);

    const copiedResponse = await nuxeo.getByPath(
      `${destination.path}/original-asset`
    );

    expect(copiedResponse.status()).toBe(200);

    const copied = await copiedResponse.json();

    expect(copied.uid).not.toBe(original.uid);
    expect(copied.title).toBe(title);
    expect(copied.parentRef).toBe(destination.uid);
    expect(copied.path).not.toBe(original.path);

    for (const uid of [original.uid, copied.uid]) {
      const download = await nuxeo.downloadBlob(uid);

      expect(download.status()).toBe(200);
      expect(await download.body()).toEqual(content);
    }

    const update = await nuxeo.updateById(copied.uid, {
      'entity-type': 'document',
      properties: {
        'dc:title': 'QA Independent Copy'
      }
    });

    expect(update.status()).toBe(200);

    const originalCheck = await nuxeo.getByPath(original.path);

    expect(originalCheck.status()).toBe(200);

    const unchanged = await originalCheck.json();

    expect(unchanged.uid).toBe(original.uid);
    expect(unchanged.title).toBe(title);

    const copyCheck = await nuxeo.getById(copied.uid);

    expect(copyCheck.status()).toBe(200);
    expect((await copyCheck.json()).title).toBe('QA Independent Copy');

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