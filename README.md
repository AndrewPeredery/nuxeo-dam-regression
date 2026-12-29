# Nuxeo DAM QA Automation Framework

An independent enterprise Digital Asset Management QA automation portfolio project using Playwright and JavaScript against a real, locally deployed Hyland Nuxeo Platform LTS 2025 instance.

## Latest verified results — December 28, 2026

| Metric | Result |
|---|---|
| Unique regression scenarios | 17 |
| Repeated test executions | 51 |
| Passed | 51 |
| Failed | 0 |
| Pass rate | 100% |
| Total repeated execution time | 1.8 seconds |

## Regression coverage

| Test ID | Scenario |
|---|---|
| DAM-API-001 | Retrieve default domain |
| DAM-API-002 | Reject invalid credentials |
| DAM-API-003 | Retrieve nonexistent document |
| DAM-API-004 | Create, retrieve and delete QA workspace |
| DAM-API-005 | Create asset and update metadata |
| DAM-API-006 | Upload and verify binary integrity |
| DAM-API-007 | Search asset by exact title |
| DAM-API-008 | Search for nonexistent asset |
| DAM-API-009 | Preserve archived asset version |
| DAM-API-010 | Create, retrieve and delete test user |
| DAM-API-011 | Enforce read-only asset permissions |
| DAM-API-012 | Reject unauthorized user creation |
| DAM-API-013 | Replace asset binary and verify integrity |
| DAM-API-014 | Search assets by metadata |
| DAM-API-015 | Move asset between workspaces |
| DAM-API-016 | Copy asset and preserve binary integrity |
| DAM-API-017 | Reject invalid document type |

## Key validation areas

- REST API authentication and negative testing
- Workspace and document lifecycle management
- Asset metadata persistence
- Binary ingestion and byte-for-byte integrity validation
- Binary replacement with asset identity preservation
- NXQL title and metadata-based search
- Historical asset version preservation
- User lifecycle management
- Role-based access control and read-only permissions
- Administrative privilege enforcement
- Asset movement between workspaces
- Asset duplication and binary integrity
- Independent metadata modification of copied assets
- Invalid document type rejection and repository integrity

## Framework reliability

A global authentication preflight validates Nuxeo API accessibility before regression execution.

Verified setup scenarios:

- Valid credentials allow regression execution.
- Invalid credentials block regression execution.
- Missing credentials produce a clear configuration error.

These setup validations are tracked separately from the 17 automated DAM regression scenarios.

Additional reliability features include:

- Reusable API client and Playwright fixtures
- Unique test identifiers using UUIDs
- Independent test data
- Polling for search consistency
- Automated test data cleanup
- Repeatability validation
- HTML test reporting

## Technology stack

- Hyland Nuxeo Platform LTS 2025
- Playwright 1.66.1
- JavaScript and Node.js
- Azul Zulu JDK 21
- REST API, NXQL and Nuxeo Content Automation
- Git and GitHub

## Framework architecture

- `api/` — Automated regression scenarios
- `clients/NuxeoClient.js` — Centralized REST API client
- `fixtures/nuxeo.fixture.js` — Reusable Playwright fixture
- `fixtures/global-setup.js` — Fail-fast authentication preflight
- `playwright.config.js` — Execution and reporting configuration

## Execution

Requires a running local Nuxeo server at `http://localhost:8080` and valid credentials supplied through environment variables.

### Install dependencies

```bash
npm ci
```

### Required environment variables

- `NUXEO_USER` — Local Nuxeo username
- `NUXEO_PASSWORD` — Local Nuxeo password

On macOS using zsh:

```bash
export NUXEO_USER=Administrator
read -rs "NUXEO_PASSWORD?Enter local Nuxeo password: "
export NUXEO_PASSWORD
```

### Run the complete regression suite

```bash
npx playwright test
```

### Run an individual scenario

```bash
npx playwright test --grep "DAM-API-013"
```

### Repeatability validation

```bash
npx playwright test --repeat-each=3
```

### View the HTML report

```bash
npx playwright show-report
```

## Security and test data

The framework uses synthetic assets, unique test identifiers, temporary test users, independent authentication contexts and automated cleanup.

Credentials are supplied through environment variables and excluded from source control. No production assets or confidential enterprise data are used.

## Enterprise relevance

The framework demonstrates automated validation of common enterprise DAM workflows, including:

- Digital asset ingestion and migration
- Metadata management and discovery
- Content integrity and version preservation
- Asset organization and duplication
- Access control and administrative security
- Regression execution reliability

## Continuous integration

GitHub Actions validates dependency installation, JavaScript syntax and Playwright test discovery on pushes and pull requests.

Live Nuxeo API regression execution is currently performed locally.

## Offline contract testing

Verified December 29, 2026: 10/10 tests passed.

The offline suite validates API client request routes,
payloads, binary uploads, search, user management,
versioning, permissions, asset movement and duplication.

These tests use mocked request contexts and do not require
a running Nuxeo server or credentials.

Run locally:

```bash
node --test offline/nuxeo-client.test.js
```

GitHub Actions executes the offline contract suite
automatically.

## Current limitations

Live API regression testing is implemented and verified locally.

Web UI automation remains pending Nuxeo Online Services registration and Web UI package installation.

Continuous integration against a deployed Nuxeo instance has not yet been implemented.

## Author

Andrew Peredery

Senior Enterprise QA and Systems Integration Specialist