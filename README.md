# Nuxeo DAM QA Automation Framework

An independent enterprise Digital Asset Management QA automation portfolio project using Playwright and JavaScript against a real, locally deployed Hyland Nuxeo Platform LTS 2025 instance.

## Latest verified results — December 21, 2026

| Metric | Result |
|---|---|
| Unique regression scenarios | 12 |
| Repeated test executions | 36 |
| Passed | 36 |
| Failed | 0 |
| Pass rate | 100% |
| Total repeated execution time | 1.3 seconds |

## Regression coverage

- REST API authentication and negative testing
- Workspace and document lifecycle
- Asset metadata persistence
- Binary ingestion and byte-for-byte integrity validation
- NXQL asset search
- Historical asset version preservation
- User lifecycle management
- Read-only asset permissions
- Administrative privilege enforcement

## Technology stack

- Hyland Nuxeo Platform LTS 2025
- Playwright 1.66.1
- JavaScript and Node.js
- Azul Zulu JDK 21
- REST API, NXQL and Nuxeo Content Automation

## Framework architecture

- `api/` — Automated regression scenarios
- `clients/NuxeoClient.js` — Centralized REST API client
- `fixtures/nuxeo.fixture.js` — Reusable Playwright fixture
- `playwright.config.js` — Execution and reporting configuration

## Execution

Requires a running local Nuxeo server and valid credentials supplied through environment variables.

```bash
npm ci
npx playwright test
```

Repeatability validation:

```bash
npx playwright test --repeat-each=3
```

HTML report:

```bash
npx playwright show-report
```

## Security and test data

The framework uses synthetic assets, unique test identifiers, temporary test users, independent authentication contexts and automated cleanup. Credentials are excluded from source control.

## Current limitations

Live API regression testing is implemented and verified locally. Web UI automation remains pending Nuxeo Online Services registration and Web UI package installation.

## Author

Andrew Peredery — Senior Enterprise QA and Systems Integration Specialist.