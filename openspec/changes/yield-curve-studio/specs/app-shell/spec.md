## ADDED Requirements

### Requirement: Full-window viewport shell

The application SHALL present a persistent full-window 3D viewport with overlay content (narrative captions in story mode, a control panel in tool mode) rendered above it.

#### Scenario: Initial load

- **WHEN** the app is opened at the root route
- **THEN** the 3D viewport renders across the full window in story mode
- **AND** narrative overlay content is shown above the viewport

#### Scenario: Responsive collapse on narrow viewports

- **WHEN** the window width is below a mobile breakpoint (< 768px)
- **THEN** overlay content (narrative captions or the tool control panel) SHALL occupy the full width and the 3D viewport SHALL render behind it without horizontal overflow

### Requirement: Top navigation bar

The shell SHALL render a top navigation bar with the app title and secondary links, consistent across both story and tool modes.

#### Scenario: Navigation persists across modes

- **WHEN** the experience transitions from the scroll story to the interactive tool
- **THEN** the top navigation bar remains visible and unchanged

### Requirement: Global application state

The shell SHALL expose a single global reactive store (Svelte 5 runes) holding the current `mode` (story | tool), the `scrollProgress` value, tool inputs (date range, curve type, fitting method), the active data grid, the derived surface, and loading/error status, shared by the overlay content and the viewport.

#### Scenario: Live scene reflects state changes

- **WHEN** any relevant value in the global store changes (scroll progress, a tool input, or new data)
- **THEN** the 3D viewport SHALL update to reflect the new state without a full page reload

#### Scenario: Tool inputs persist within a session

- **WHEN** the user changes a tool control and later returns to it
- **THEN** the previously entered value SHALL still be populated from the store

### Requirement: Story-to-tool mode transition

The shell SHALL manage a single-direction transition from story mode to tool mode, gated by a `mode` flag that determines which subsystem owns the camera (scroll choreography vs free orbit).

#### Scenario: Enter tool mode

- **WHEN** the story reaches its end or the user activates the "Explore" handoff affordance
- **THEN** the store `mode` SHALL switch to tool
- **AND** the control panel SHALL be revealed and free-orbit camera control SHALL take over

#### Scenario: Camera ownership is unambiguous

- **WHEN** `mode` is story
- **THEN** the camera is driven solely by `scrollProgress` and free-orbit controls are inactive
