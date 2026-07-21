## ADDED Requirements

### Requirement: Bundled story snapshot

The system SHALL render the scroll story from a bundled static snapshot of the ~25-year Treasury par-yield series, fetched once at build time, normalized, and committed to the repo, so the cinematic intro loads instantly and never depends on a live network call.

#### Scenario: Story loads from the bundle

- **WHEN** the app opens in story mode
- **THEN** the surface is built from the bundled snapshot without any network request
- **AND** the intro renders even with no network connectivity

#### Scenario: Snapshot is normalized at build

- **WHEN** the build-time snapshot is produced
- **THEN** it is stored as a normalized maturity × date × rate grid ready for derivation

### Requirement: Live Treasury fetch for the tool

The system SHALL fetch the U.S. Treasury daily par yield curve for the tool's user-selected date range from the keyless public Treasury endpoint, without requiring an API key.

#### Scenario: Successful tool fetch

- **WHEN** the user selects a valid date range in the tool and triggers a re-derivation
- **THEN** the system retrieves daily par yield rates covering that range and stores them in the global store

#### Scenario: Empty result for range

- **WHEN** the requested range returns no observations
- **THEN** the system surfaces a clear "no data for this range" message and does not proceed to derivation

### Requirement: Optional FRED data source

The system SHALL support FRED as an alternate source for the tool when a FRED API key is provided via configuration; if no key is present, the FRED option is disabled and Treasury is used.

#### Scenario: FRED without key

- **WHEN** no FRED API key is configured
- **THEN** the FRED source option is shown as disabled and Treasury remains the active source

### Requirement: Normalize into maturity × date × rate grid

The system SHALL normalize fetched data into a canonical structure keyed by maturity (e.g., 1M, 3M, 6M, 1Y, 2Y, 3Y, 5Y, 7Y, 10Y, 20Y, 30Y) and observation date, with numeric rate values.

#### Scenario: Consistent maturity ordering

- **WHEN** data is normalized
- **THEN** maturities are ordered shortest-to-longest regardless of source column order

#### Scenario: Missing cell handling

- **WHEN** a given date is missing a rate for a maturity
- **THEN** the cell is marked as missing (null) rather than dropped, so downstream derivation can interpolate or gap it

### Requirement: Caching and error handling for live fetch

The system SHALL cache successful live responses per (source, range) and SHALL handle network/HTTP errors gracefully with a retryable error state. This applies to the tool's live path only; the bundled story path cannot fail.

#### Scenario: Cache hit avoids refetch

- **WHEN** the user requests a range identical to one already fetched in the session
- **THEN** the cached data is used without a new network request

#### Scenario: Network failure in the tool

- **WHEN** a live fetch fails due to a network or HTTP error
- **THEN** the tool shows a retryable error message and does not corrupt existing state
- **AND** the story experience is unaffected because it renders from the bundle
