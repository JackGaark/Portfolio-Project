## ADDED Requirements

### Requirement: Scroll-driven narrative

The experience SHALL present a scroll-driven narrative whose sections are bound to the `scrollProgress` value: an intro, followed by a beat that pauses on each major yield-curve inversion in the ~25-year window (dot-com, 2006–07 → GFC, 2019, and the 2022–23 record inversion as the climax), each with a floating caption.

#### Scenario: Story starts at the intro

- **WHEN** the app loads in story mode at `scrollProgress` 0
- **THEN** the intro narrative section and its caption are shown over the surface

#### Scenario: Narrative beats track scroll

- **WHEN** the user scrolls forward
- **THEN** `scrollProgress` advances and the narrative caption for the corresponding beat is shown while the camera flies to that beat's framing

#### Scenario: Inversion beats are foregrounded

- **WHEN** the narrative reaches an inversion beat
- **THEN** the camera frames the inverted region and the caption calls out the inversion

### Requirement: Story-to-tool handoff

At the end of the narrative the experience SHALL offer a handoff that switches to tool mode and reveals the lean control panel.

#### Scenario: Handoff to the tool

- **WHEN** the user reaches the end of the story or activates the "Explore" affordance
- **THEN** the app switches to tool mode, reveals the control panel, and releases the camera to free orbit

### Requirement: Lean interactive tool controls

In tool mode the experience SHALL present exactly three controls — date range, curve type (par / spot / forward), and fitting method (linear / cubic spline / Nelson-Siegel) — with sensible defaults pre-selected, and SHALL re-derive and update the surface when any control changes.

#### Scenario: Defaults are pre-selected

- **WHEN** the tool is first revealed
- **THEN** each of the three controls has a sensible default selection so the user can explore without configuring anything

#### Scenario: Date range validation

- **WHEN** the user sets a start date later than the end date
- **THEN** the range is invalid, an inline message indicates the range is reversed, and no fetch/derivation is triggered

#### Scenario: Curve type re-derivation

- **WHEN** the user changes the curve type from par to spot or forward
- **THEN** the surface re-renders using the corresponding stage of the derivation pipeline for the current data

#### Scenario: Fitting method change

- **WHEN** the user changes the fitting method
- **THEN** the surface re-derives with the newly selected interpolation method and updates in the viewport
