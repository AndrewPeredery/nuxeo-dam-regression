class NuxeoClient {
  constructor(request) {
    this.request = request;
    this.basePath = '/nuxeo/api/v1';
  }

    async search(query) {
    return this.request.get(
      `${this.basePath}/search/lang/NXQL/execute`,
      {
        params: { query }
      }
    );
  }

    async createUser(username, password) {
    return this.request.post(`${this.basePath}/user`, {
      data: {
        'entity-type': 'user',
        properties: {
          username,
          password,
          firstName: 'QA',
          lastName: 'Test User',
          groups: ['members']
        }
      }
    });
  }

  async getUser(username) {
    return this.request.get(
      `${this.basePath}/user/${encodeURIComponent(username)}`
    );
  }

  async deleteUser(username) {
    return this.request.delete(
      `${this.basePath}/user/${encodeURIComponent(username)}`
    );
  }

      async createVersion(uid, increment = 'MAJOR') {
    return this.request.post(
      '/nuxeo/site/automation/Document.CreateVersion',
      {
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        data: JSON.stringify({
          input: `doc:${uid}`,
          params: { increment }
        })
      }
    );
  } 
    async setPermission(uid, username, permission, grant) {
    return this.request.post(
      '/nuxeo/site/automation/Document.SetACE',
      {
        headers: {
          'Content-Type': 'application/json'
        },
        data: JSON.stringify({
          input: `doc:${uid}`,
          params: {
            user: username,
            permission,
            grant: String(grant),
            overwrite: 'false',
            acl: 'local'
          }
        })
      }
    );
  }

  async getByPath(path) {
    return this.request.get(`${this.basePath}/path${path}`);
  }

  async moveDocument(uid, targetPath) {
    return this.request.post(
      '/nuxeo/site/automation/Document.Move',
      {
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        data: JSON.stringify({
          input: `doc:${uid}`,
          params: {
            target: targetPath
          }
        })
      }
    );
  }

    async copyDocument(uid, targetPath) {
    return this.request.post(
      '/nuxeo/site/automation/Document.Copy',
      {
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        data: JSON.stringify({
          input: `doc:${uid}`,
          params: {
            target: targetPath
          }
        })
      }
    );
  }

  async getById(uid, options = {}) {
    return this.request.get(`${this.basePath}/id/${uid}`, options);
  }

  async createByPath(path, data) {
    return this.request.post(`${this.basePath}/path${path}`, { data });
  }

  async createById(uid, data) {
    return this.request.post(`${this.basePath}/id/${uid}`, { data });
  }

  async updateById(uid, data) {
    return this.request.put(`${this.basePath}/id/${uid}`, { data });
  }

  async deleteById(uid) {
    return this.request.delete(`${this.basePath}/id/${uid}`);
  }

    async createBatch() {
    return this.request.post(
      `${this.basePath}/upload/new/default`
    );
  }

  async uploadFile(batchId, fileName, mimeType, buffer) {
    return this.request.post(
      `${this.basePath}/upload/${batchId}/0`,
      {
        headers: {
          'X-File-Name': fileName,
          'X-File-Type': mimeType,
          'Content-Type': 'application/octet-stream',
          'Content-Length': String(buffer.length)
        },
        data: buffer
      }
    );
  }

  async downloadBlob(uid) {
    return this.request.get(
      `${this.basePath}/id/${uid}/@blob/file:content`
    );
  }

  async deleteBatch(batchId) {
    return this.request.delete(
      `${this.basePath}/upload/${batchId}`
    );
  }
}

module.exports = { NuxeoClient };