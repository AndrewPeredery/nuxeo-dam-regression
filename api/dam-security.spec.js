const { test, expect } = require('../fixtures/nuxeo.fixture');
const { randomUUID } = require('node:crypto');
const { request: apiRequest } = require('@playwright/test');
const { NuxeoClient } = require('../clients/NuxeoClient');

test('DAM-API-010: Create, retrieve and delete test user', async ({ nuxeo }) => {
  const username = `qa-${randomUUID().slice(0, 12)}`;
  const password = `Qa!${randomUUID()}`;

  const created = await nuxeo.createUser(username, password);
  expect(created.status()).toBe(201);

  try {
    const response = await nuxeo.getUser(username);
    expect(response.status()).toBe(200);

    const user = await response.json();

    expect(user.properties.username).toBe(username);
    expect(user.properties.groups).toContain('members');

  } finally {
    const cleanup = await nuxeo.deleteUser(username);
    expect(cleanup.status()).toBe(204);
  }

  const verification = await nuxeo.getUser(username);
  expect(verification.status()).toBe(404);
});


test('DAM-API-011: Enforce read-only asset permissions', async ({ nuxeo }) => {
  const username = `qa-${randomUUID().slice(0, 12)}`;
  const password = `Qa!${randomUUID()}`;

  const userResponse = await nuxeo.createUser(username, password);
  expect(userResponse.status()).toBe(201);

  let workspaceUid;
  let readerContext;

  try {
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
    workspaceUid = workspace.uid;

    const assetResponse = await nuxeo.createById(workspaceUid, {
      'entity-type': 'document',
      name: 'protected-asset',
      type: 'File',
      properties: {
        'dc:title': 'Protected Product Asset'
      }
    });

    expect(assetResponse.status()).toBe(201);

    const asset = await assetResponse.json();

    const grantRead = await nuxeo.setPermission(
      asset.uid, username, 'Read', true
    );

    expect(grantRead.status()).toBe(200);

    readerContext = await apiRequest.newContext({
      baseURL: 'http://localhost:8080',
      httpCredentials: {
        username,
        password,
        origin: 'http://localhost:8080',
        send: 'always'
      }
    });

    const reader = new NuxeoClient(readerContext);

    const readResponse = await reader.getById(asset.uid);
    expect(readResponse.status()).toBe(200);

    const writeResponse = await reader.updateById(asset.uid, {
      'entity-type': 'document',
      properties: {
        'dc:title': 'Unauthorized Change'
      }
    });

    expect(writeResponse.status()).toBe(403);

    const verification = await nuxeo.getById(asset.uid);
    expect(verification.status()).toBe(200);

    const unchanged = await verification.json();

    expect(unchanged.title).toBe('Protected Product Asset');

  } finally {
    try {
      if (readerContext) {
        await readerContext.dispose();
      }

      if (workspaceUid) {
        const cleanup = await nuxeo.deleteById(workspaceUid);
        expect(cleanup.status()).toBe(204);
      }
    } finally {
      const cleanup = await nuxeo.deleteUser(username);
      expect(cleanup.status()).toBe(204);
    }
  }
});


test('DAM-API-012: Reject unauthorized user creation', async ({ nuxeo }) => {
  const username = `qa-${randomUUID().slice(0, 12)}`;
  const password = `Qa!${randomUUID()}`;
  const targetUser = `qa-${randomUUID().slice(0, 12)}`;

  const created = await nuxeo.createUser(username, password);
  expect(created.status()).toBe(201);

  let userContext;

  try {
    userContext = await apiRequest.newContext({
      baseURL: 'http://localhost:8080',
      httpCredentials: {
        username,
        password,
        origin: 'http://localhost:8080',
        send: 'always'
      }
    });

    const regularUser = new NuxeoClient(userContext);

    const response = await regularUser.createUser(
      targetUser,
      `Qa!${randomUUID()}`
    );

    expect(response.status()).toBe(403);

    const verification = await nuxeo.getUser(targetUser);
    expect(verification.status()).toBe(404);

  } finally {
    try {
      if (userContext) {
        await userContext.dispose();
      }

      const target = await nuxeo.getUser(targetUser);

      if (target.status() === 200) {
        const cleanup = await nuxeo.deleteUser(targetUser);
        expect(cleanup.status()).toBe(204);
      }
    } finally {
      const cleanup = await nuxeo.deleteUser(username);
      expect(cleanup.status()).toBe(204);
    }
  }
});