const test = require('node:test');
const assert = require('node:assert/strict');
const { NuxeoClient } = require('../clients/NuxeoClient');

const api = '/nuxeo/api/v1';

function setup() {
  const calls = [];
  const response = { status: () => 200 };
  const request = {};

  for (const method of ['get', 'post', 'put', 'delete']) {
    request[method] = async (...args) => {
      calls.push([method, ...args]);
      return response;
    };
  }

  return {
    client: new NuxeoClient(request),
    calls,
    response
  };
}

test('OFF-001: Document retrieval routes', async () => {
  const { client, calls, response } = setup();

  assert.equal(
    await client.getByPath('/default-domain'),
    response
  );

  await client.getById('asset-123');

  assert.deepEqual(calls, [
    ['get', `${api}/path/default-domain`],
    ['get', `${api}/id/asset-123`, {}]
  ]);
});

test('OFF-002: Document creation payloads', async () => {
  const { client, calls } = setup();

  const data = {
    'entity-type': 'document',
    name: 'qa-asset',
    type: 'File'
  };

  await client.createByPath('/default-domain/workspaces', data);
  await client.createById('parent-123', data);

  assert.deepEqual(calls, [
    ['post', `${api}/path/default-domain/workspaces`, { data }],
    ['post', `${api}/id/parent-123`, { data }]
  ]);
});

test('OFF-003: Update and delete routes', async () => {
  const { client, calls } = setup();

  const data = {
    properties: { 'dc:title': 'Updated asset' }
  };

  await client.updateById('asset-123', data);
  await client.deleteById('asset-123');

  assert.deepEqual(calls, [
    ['put', `${api}/id/asset-123`, { data }],
    ['delete', `${api}/id/asset-123`]
  ]);
});

test('OFF-004: NXQL query parameter preservation', async () => {
  const { client, calls } = setup();

  const query = "SELECT * FROM File WHERE dc:title = 'QA Asset'";

  await client.search(query);

  assert.deepEqual(calls, [
    ['get', `${api}/search/lang/NXQL/execute`, {
      params: { query }
    }]
  ]);
});

test('OFF-005: User management contract', async () => {
  const { client, calls } = setup();

  await client.createUser('qa-user', 'synthetic-test-value');
  await client.getUser('qa-user');
  await client.deleteUser('qa-user');

  assert.equal(calls[0][0], 'post');
  assert.equal(calls[0][1], `${api}/user`);
  assert.equal(calls[0][2].data.properties.username, 'qa-user');

  assert.deepEqual(
    calls[0][2].data.properties.groups,
    ['members']
  );

  assert.deepEqual(calls[1], ['get', `${api}/user/qa-user`]);
  assert.deepEqual(calls[2], ['delete', `${api}/user/qa-user`]);
});

test('OFF-006: Upload batch lifecycle routes', async () => {
  const { client, calls } = setup();

  await client.createBatch();
  await client.deleteBatch('batch-123');

  assert.deepEqual(calls, [
    ['post', `${api}/upload/new/default`],
    ['delete', `${api}/upload/batch-123`]
  ]);
});

test('OFF-007: Binary upload headers and payload', async () => {
  const { client, calls } = setup();
  const content = Buffer.from([0, 1, 127, 255]);

  await client.uploadFile(
    'batch-123',
    'asset.bin',
    'application/octet-stream',
    content
  );

  const [method, path, options] = calls[0];

  assert.equal(method, 'post');
  assert.equal(path, `${api}/upload/batch-123/0`);
  assert.equal(options.headers['X-File-Name'], 'asset.bin');
  assert.equal(options.headers['Content-Length'], '4');
  assert.equal(options.headers['X-File-Type'], 'application/octet-stream');
  assert.equal(options.headers['Content-Type'], 'application/octet-stream');
  assert.deepEqual(options.data, content);
});

test('OFF-008: Binary download route', async () => {
  const { client, calls } = setup();

  await client.downloadBlob('asset-123');

  assert.deepEqual(calls, [
    ['get', `${api}/id/asset-123/@blob/file:content`]
  ]);
});

test('OFF-009: Move and copy automation contracts', async () => {
  const { client, calls } = setup();
  const target = '/default-domain/workspaces/destination';

  await client.moveDocument('asset-123', target);
  await client.copyDocument('asset-123', target);

  for (const [index, operation] of ['Move', 'Copy'].entries()) {
    const [method, path, options] = calls[index];

    assert.equal(method, 'post');
    assert.equal(path, `/nuxeo/site/automation/Document.${operation}`);
    assert.deepEqual(JSON.parse(options.data), {
      input: 'doc:asset-123',
      params: { target }
    });
  }
});

test('OFF-010: Versioning and permission contracts', async () => {
  const { client, calls } = setup();

  await client.createVersion('asset-123');
  await client.setPermission('asset-123', 'qa-user', 'Read', true);

  assert.equal(calls[0][1], '/nuxeo/site/automation/Document.CreateVersion');

  assert.deepEqual(JSON.parse(calls[0][2].data), {
    input: 'doc:asset-123',
    params: { increment: 'MAJOR' }
  });

  assert.equal(calls[1][1], '/nuxeo/site/automation/Document.SetACE');

  assert.deepEqual(JSON.parse(calls[1][2].data), {
    input: 'doc:asset-123',
    params: {
      user: 'qa-user',
      permission: 'Read',
      grant: 'true',
      overwrite: 'false',
      acl: 'local'
    }
  });
});
