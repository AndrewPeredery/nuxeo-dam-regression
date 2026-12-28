const { test, expect } = require('../fixtures/nuxeo.fixture');
const { randomUUID } = require('node:crypto');

test('DAM-API-004: Create, retrieve and delete QA workspace', async ({ nuxeo }) => {
  const response = await nuxeo.createByPath(
    '/default-domain/workspaces',
    {
      'entity-type': 'document',
      name: `qa-workspace-${randomUUID()}`,
      type: 'Workspace',
      properties: {
        'dc:title': 'Automated QA Workspace'
      }
    }
  );

  expect(response.status()).toBe(201);

  const created = await response.json();
  expect(created.uid).toBeTruthy();

  try {
    expect(created.type).toBe('Workspace');

    const retrieved = await nuxeo.getById(created.uid);

    expect(retrieved.status()).toBe(200);

    const body = await retrieved.json();

    expect(body.uid).toBe(created.uid);
    expect(body.title).toBe('Automated QA Workspace');

  } finally {
    const deleted = await nuxeo.deleteById(created.uid);
    expect(deleted.status()).toBe(204);
  }

  const verification = await nuxeo.getById(created.uid);

  expect(verification.status()).toBe(404);
});

test('DAM-API-005: Create asset and update metadata', async ({ nuxeo }) => {
  const workspaceResponse = await nuxeo.createByPath(
    '/default-domain/workspaces',
    {
      'entity-type': 'document',
      name: `qa-${randomUUID()}`,
      type: 'Workspace',
      properties: {
        'dc:title': 'QA Asset Workspace'
      }
    }
  );

  expect(workspaceResponse.status()).toBe(201);

  const workspace = await workspaceResponse.json();

  try {
    const assetResponse = await nuxeo.createById(workspace.uid, {
      'entity-type': 'document',
      name: 'test-product-image',
      type: 'File',
      properties: {
        'dc:title': 'Product Image',
        'dc:description': 'Original asset description'
      }
    });

    expect(assetResponse.status()).toBe(201);

    const asset = await assetResponse.json();

    expect(asset.type).toBe('File');

    const updateResponse = await nuxeo.updateById(asset.uid, {
      'entity-type': 'document',
      properties: {
        'dc:title': 'Updated Product Image',
        'dc:description': 'Approved product asset'
      }
    });

    expect(updateResponse.status()).toBe(200);

    const getResponse = await nuxeo.getById(asset.uid, {
      headers: {
        'X-NXDocumentProperties': 'dublincore'
      }
    });

    expect(getResponse.status()).toBe(200);

    const updated = await getResponse.json();

    expect(updated.uid).toBe(asset.uid);
    expect(updated.title).toBe('Updated Product Image');
    expect(updated.properties['dc:description'])
      .toBe('Approved product asset');

  } finally {
    const cleanup = await nuxeo.deleteById(workspace.uid);
    expect(cleanup.status()).toBe(204);
  }
});

test('DAM-API-015: Move asset between workspaces', async ({ nuxeo }) => {
  let source;
  let destination;

  async function createWorkspace(prefix) {
    const response = await nuxeo.createByPath(
      '/default-domain/workspaces',
      {
        'entity-type': 'document',
        name: `${prefix}-${randomUUID()}`,
        type: 'Workspace'
      }
    );

    expect(response.status()).toBe(201);

    return response.json();
  }

  try {
    source = await createWorkspace('qa-source');
    destination = await createWorkspace('qa-destination');

    const assetResponse = await nuxeo.createById(source.uid, {
      'entity-type': 'document',
      name: 'movable-asset',
      type: 'File',
      properties: {
        'dc:title': 'QA Movable Asset'
      }
    });

    expect(assetResponse.status()).toBe(201);

    const asset = await assetResponse.json();

    const moved = await nuxeo.moveDocument(
      asset.uid,
      destination.path
    );

    expect(moved.status(), await moved.text()).toBe(200);

    const verification = await nuxeo.getById(asset.uid);

    expect(verification.status()).toBe(200);

    const updated = await verification.json();

    expect(updated.uid).toBe(asset.uid);
    expect(updated.title).toBe(asset.title);
    expect(updated.parentRef).toBe(destination.uid);
    expect(updated.path).toBe(
      `${destination.path}/movable-asset`
    );
    expect(updated.path).not.toBe(asset.path);

    const oldLocation = await nuxeo.getByPath(asset.path);

    expect(oldLocation.status()).toBe(404);

    const newLocation = await nuxeo.getByPath(updated.path);

    expect(newLocation.status()).toBe(200);
    expect((await newLocation.json()).uid).toBe(asset.uid);

  } finally {
    try {
      if (destination) {
        const cleanup = await nuxeo.deleteById(destination.uid);
        expect(cleanup.status()).toBe(204);
      }
    } finally {
      if (source) {
        const cleanup = await nuxeo.deleteById(source.uid);
        expect(cleanup.status()).toBe(204);
      }
    }
  }
});

test('DAM-API-017: Reject invalid document type', async ({ nuxeo }) => {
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
    const name = `invalid-${randomUUID()}`;

    const response = await nuxeo.createById(workspace.uid, {
      'entity-type': 'document',
      name,
      type: 'NonexistentQADocumentType',
      properties: {
        'dc:title': 'Invalid QA Asset'
      }
    });

    const errorBody = await response.text();

    const verification = await nuxeo.getByPath(
      `${workspace.path}/${name}`
    );

    expect(verification.status()).toBe(404);

    expect(response.status(), errorBody).toBeGreaterThanOrEqual(400);
    expect(response.status(), errorBody).toBeLessThan(500);

  } finally {
    const cleanup = await nuxeo.deleteById(workspace.uid);
    expect(cleanup.status()).toBe(204);
  }
});