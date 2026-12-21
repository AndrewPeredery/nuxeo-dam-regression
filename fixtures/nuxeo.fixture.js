const { test: base, expect } = require('@playwright/test');
const { NuxeoClient } = require('../clients/NuxeoClient');

const test = base.extend({
  nuxeo: async ({ request }, use) => {
    const client = new NuxeoClient(request);

    await use(client);
  }
});

module.exports = { test, expect };