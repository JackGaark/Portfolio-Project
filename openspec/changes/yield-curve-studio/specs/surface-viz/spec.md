## ADDED Requirements

### Requirement: 3D yield-curve surface

The renderer SHALL display the derived surface as a 3D mesh where the maturity axis and time (date) axis form the base plane and the rate determines vertex height.

#### Scenario: Surface reflects data

- **WHEN** a surface grid is derived
- **THEN** a mesh is rendered whose vertex heights correspond to the rate at each (maturity, date) sample

#### Scenario: Regenerate on new data

- **WHEN** the tool derives a new surface with different inputs
- **THEN** the previous mesh is disposed and replaced with the new one without leaking GPU resources

### Requirement: Monochrome blue level ramp

The mesh SHALL be colored by a monochrome blue ramp mapped from rate *level* via vertex colors, matching the reference aesthetic.

#### Scenario: Blue ramp by level

- **WHEN** the surface is rendered
- **THEN** lower rates render toward the light end and higher rates toward the dark/saturated end of the blue ramp

#### Scenario: Recolor without rebuilding geometry

- **WHEN** the ramp mapping changes
- **THEN** the mesh recolors without rebuilding geometry

### Requirement: Inversion signifier

The renderer SHALL foreground inversion with a restrained signifier — a highlighted contour/"waterline" tracing where the local maturity slope is negative — present in both story and tool modes, layered over the monochrome base without recoloring the whole surface by slope.

#### Scenario: Inverted regions are highlighted

- **WHEN** a region of the surface is inverted (local maturity slope < 0)
- **THEN** the inversion signifier highlights that region distinctly from non-inverted regions

#### Scenario: Signifier present in both modes

- **WHEN** the app is in either story or tool mode
- **THEN** the inversion signifier is rendered wherever the surface is inverted

### Requirement: Scroll-choreographed camera (story mode)

In story mode the renderer SHALL drive the camera imperatively from the `scrollProgress` value, interpolating camera position and look-at target along hand-placed eased keyframes so the camera flies through the surface and frames each narrative beat.

#### Scenario: Camera tracks scroll progress

- **WHEN** `scrollProgress` changes in story mode
- **THEN** the camera position and target update to the interpolated keyframe for that progress value

#### Scenario: Reduced-motion fallback

- **WHEN** the user has requested reduced motion
- **THEN** the camera advances through beats without the full continuous fly-through easing

### Requirement: Free-orbit camera (tool mode)

In tool mode the renderer SHALL provide orbit/pan/zoom camera controls around the surface, with a default 3/4 perspective framing that shows the full surface.

#### Scenario: Orbit interaction

- **WHEN** the user drags on the viewport in tool mode
- **THEN** the camera orbits around the surface

#### Scenario: Camera handoff on mode switch

- **WHEN** the app transitions from story mode to tool mode
- **THEN** the choreographed camera is released and free-orbit controls take over from the story's final framing

### Requirement: Axes and labels

The renderer SHALL draw labeled axes for maturity (e.g., 3M … 30Y), time (dates), and rate (%), so the surface is readable as a yield curve over time.

#### Scenario: Axis labels present

- **WHEN** the surface is displayed
- **THEN** maturity ticks, date/time ticks, and rate (%) ticks are labeled along their respective axes
