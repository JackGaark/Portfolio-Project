## ADDED Requirements

### Requirement: Two-stage derivation pipeline

The system SHALL derive the rendered surface via a two-stage pipeline: **(1)** interpolate the discrete par yields across maturities into a dense par curve on 6-month nodes using the selected fitting method, then **(2)** bootstrap the dense par curve into a spot (zero-coupon) curve and compute the forward curve from it. The curve-type selection (par / spot / forward) determines which stage's output is rendered. Fitting method and curve type are therefore composable, not redundant.

#### Scenario: Par output

- **WHEN** the user selects curve type "par"
- **THEN** the rendered surface uses the dense interpolated par curve (stage 1 output)

#### Scenario: Spot output

- **WHEN** the user selects curve type "spot"
- **THEN** the rendered surface uses the bootstrapped zero-coupon curve (stage 2 output)

#### Scenario: Forward output

- **WHEN** the user selects curve type "forward"
- **THEN** the rendered surface uses the implied forward curve derived from the spot curve

### Requirement: Par-curve interpolation across maturities (stage 1)

The system SHALL interpolate the discrete maturity × date grid into a dense par curve on 6-month nodes using the user-selected method (linear, cubic spline, or Nelson-Siegel).

#### Scenario: Linear interpolation

- **WHEN** the user selects the linear method
- **THEN** par rates between known maturities are computed by linear interpolation on the maturity axis

#### Scenario: Cubic spline interpolation

- **WHEN** the user selects the cubic spline method
- **THEN** par rates across maturities form a smooth C1-continuous curve passing through the known points

#### Scenario: Nelson-Siegel fit

- **WHEN** the user selects the Nelson-Siegel method
- **THEN** each date's par curve is fit to the Nelson-Siegel functional form via least squares and sampled to the 6-month nodes

#### Scenario: Nelson-Siegel non-convergence fallback

- **WHEN** a date has too few valid points for Nelson-Siegel, or the least-squares fit fails to converge
- **THEN** the system falls back to cubic spline for that date and records the fallback

### Requirement: Bootstrap spot and forward curves (stage 2)

The system SHALL bootstrap the dense par curve into a spot (zero-coupon) curve by stripping coupons under standard Treasury conventions, and SHALL compute implied forward rates from adjacent spot rates.

#### Scenario: Bootstrap the spot curve

- **WHEN** stage 1 has produced a dense par curve on 6-month nodes for a date
- **THEN** the system derives the zero-coupon spot rate at each node by stripping coupons using semiannual compounding and 0.5-year periods

#### Scenario: Derive implied forwards

- **WHEN** the spot curve for a date is available
- **THEN** the system computes implied 6-month forward rates from adjacent spot rates

#### Scenario: Documented day-count simplification

- **WHEN** the bootstrap runs
- **THEN** it treats periods as exact 0.5-year steps (a documented simplification rather than full actual/actual day count)

### Requirement: Local slope for inversion signifier

The system SHALL compute the local maturity-axis slope at each (node, date) so the renderer can foreground inversion where the slope is negative (short-end rate above long-end rate).

#### Scenario: Inverted region flagged

- **WHEN** the local maturity slope at a node is negative
- **THEN** that node is flagged as inverted for the renderer's inversion signifier

### Requirement: Handle missing and sparse data

The system SHALL produce a continuous surface even when some cells are missing, by interpolating across gaps or omitting rows that cannot be fit, and SHALL never emit NaN vertices to the renderer.

#### Scenario: Interpolate across a missing maturity

- **WHEN** a date is missing an interior maturity value
- **THEN** the fitting fills that value from neighboring maturities so the row is continuous

#### Scenario: Skip an unfittable date

- **WHEN** a date has too few valid points to fit or bootstrap
- **THEN** that date's row is skipped and the omission is recorded, without producing NaN vertices

### Requirement: Configurable mesh density and smoothing

The derivation output SHALL respect the mesh-density and smoothing settings, producing a grid whose maturity-axis and time-axis resolution and smoothing match the selected values.

#### Scenario: Higher density increases resolution

- **WHEN** mesh density is increased
- **THEN** the produced surface grid has more sample points along the maturity axis

#### Scenario: Smoothing reduces noise

- **WHEN** smoothing is increased
- **THEN** high-frequency variation between adjacent time rows is visibly reduced in the output grid
