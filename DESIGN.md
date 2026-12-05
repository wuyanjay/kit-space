---
name: Wuyan
colors:
  surface: '#121414'
  surface-dim: '#121414'
  surface-bright: '#37393a'
  surface-container-lowest: '#0c0f0f'
  surface-container-low: '#1a1c1c'
  surface-container: '#1e2020'
  surface-container-high: '#282a2b'
  surface-container-highest: '#333535'
  on-surface: '#e2e2e2'
  on-surface-variant: '#c4c7c8'
  inverse-surface: '#e2e2e2'
  inverse-on-surface: '#2f3131'
  outline: '#8e9192'
  outline-variant: '#444748'
  surface-tint: '#c6c6c7'
  primary: '#ffffff'
  on-primary: '#2f3131'
  primary-container: '#e2e2e2'
  on-primary-container: '#636565'
  inverse-primary: '#5d5f5f'
  secondary: '#c6c6c6'
  on-secondary: '#303030'
  secondary-container: '#474747'
  on-secondary-container: '#b5b5b5'
  tertiary: '#ffffff'
  on-tertiary: '#2f3131'
  tertiary-container: '#e2e2e2'
  on-tertiary-container: '#636565'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#e2e2e2'
  primary-fixed-dim: '#c6c6c7'
  on-primary-fixed: '#1a1c1c'
  on-primary-fixed-variant: '#454747'
  secondary-fixed: '#e2e2e2'
  secondary-fixed-dim: '#c6c6c6'
  on-secondary-fixed: '#1b1b1b'
  on-secondary-fixed-variant: '#474747'
  tertiary-fixed: '#e2e2e2'
  tertiary-fixed-dim: '#c6c6c7'
  on-tertiary-fixed: '#1a1c1c'
  on-tertiary-fixed-variant: '#454747'
  background: '#121414'
  on-background: '#e2e2e2'
  surface-variant: '#333535'
typography:
  headline-xl:
    fontFamily: Bricolage Grotesque
    fontSize: 80px
    fontWeight: '800'
    lineHeight: '1.1'
    letterSpacing: -0.02em
  headline-xl-mobile:
    fontFamily: Bricolage Grotesque
    fontSize: 48px
    fontWeight: '800'
    lineHeight: '1.1'
    letterSpacing: -0.01em
  headline-lg:
    fontFamily: Bricolage Grotesque
    fontSize: 48px
    fontWeight: '700'
    lineHeight: '1.2'
  headline-md:
    fontFamily: Bricolage Grotesque
    fontSize: 32px
    fontWeight: '700'
    lineHeight: '1.2'
  body-lg:
    fontFamily: Noto Sans SC
    fontSize: 20px
    fontWeight: '400'
    lineHeight: '1.8'
  body-md:
    fontFamily: Noto Sans SC
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.6'
  label-mono:
    fontFamily: JetBrains Mono
    fontSize: 14px
    fontWeight: '500'
    lineHeight: '1.2'
  label-bold:
    fontFamily: Bricolage Grotesque
    fontSize: 14px
    fontWeight: '700'
    lineHeight: '1.2'
spacing:
  grid-unit: 8px
  border-thick: 4px
  border-thin: 2px
  sidebar-width: 240px
  gutter: 0px
  container-padding: 32px
---

## Brand & Style

This design system is built on the principles of **Neo-Brutalism**, emphasizing raw structural integrity, extreme legibility, and a rejection of decorative artifice. The brand personality is authoritative, intellectual, and uncompromising. It treats content—specifically Simplified Chinese typography—as the primary architectural element.

The visual language is strictly high-contrast, stripping away all shadows, gradients, and organic curves to create a digital environment that feels like a printed broadsheet manifesto. By utilizing a completely flat, monochromatic aesthetic, the design system focuses the user's attention entirely on the editorial narrative and the rhythmic layout of the grid.

## Colors

The palette is a binary system of absolute values. There are no grays or middle tones.

- **Primary / Accent:** Pure White (#FFFFFF). Used for all foreground elements including text, borders, and icons.
- **Background:** Pure Black (#000000). Used for all surfaces and containers.
- **Inversion:** In specific interaction states (like hovering over a non-button list item), the background may flip to White with Black text, but the default state remains strictly Black-on-Black (with White strokes).

## Typography

Typography is the "voice" of the design system. We use a combination of a sharp, contemporary sans-serif for headlines and a highly legible, neutral sans-serif for body text.

- **Headlines:** Large, impactful, and tightly tracked. Use `headline-xl` for article titles and `headline-lg` for section headers.
- **Body:** Designed for long-form reading. The line height is generous (1.8x) to prevent "clumping" of Chinese characters against the black background.
- **Mono Labels:** Used for metadata, categories, and technical information to reinforce the brutalist, systematic feel.
- **Alignment:** All text should align to the left. Justified text is avoided to maintain a rugged, "ragged right" edge consistent with brutalist prints.

## Layout & Spacing

The layout is a **Fixed-Column Grid** system where every element is encased in a structural border. 

- **The Global Frame:** A 4px white border defines the edge of the viewport.
- **Vertical Navigation:** A permanent sidebar (240px) occupies the leftmost column. It is separated from the main content by a 4px vertical border.
- **Main Content:** The content area is subdivided into a 12-column grid. Unlike traditional grids, there are **no gutters**; elements are separated by their 2px or 4px borders, making them touch.
- **Alignment:** Every component must align its borders to the grid units. Internal padding for containers (Cards, Buttons) should be a consistent 24px or 32px to ensure text does not touch the borders.
- **Mobile Adaptivity:** On mobile, the vertical navigation collapses into a top-bar drawer or a full-screen list. The 4px frame remains mandatory.

## Elevation & Depth

This design system is strictly **2D**. It rejects the concept of the Z-axis.

- **Zero Depth:** No shadows, blurs, or gradients.
- **Hierarchy through Scale:** Visual hierarchy is achieved through text size and border weight rather than stacking.
- **Layering:** When a modal or overlay is required, it is represented as a solid black rectangle with a 4px white border that "cuts" into the content below it, with no transparency.
- **Borders as Dividers:** Use `border-thick` (4px) for primary layout divisions (Sidebar, Main Sections) and `border-thin` (2px) for internal component divisions (Card items, input fields).

## Shapes

The shape language is exclusively **Rectilinear**. 

- **Angles:** All corners are 90 degrees.
- **Radius:** The `roundedness` value is `0`. This applies to buttons, inputs, cards, avatars, and the global viewport frame.
- **Images:** Photography must also be cropped to square or rectangular ratios. Never use circular masks for avatars; use squares with a 2px white border.

## Components

### Buttons & Interaction
- **Style:** Rectangular, black background, 2px white border.
- **Text:** `label-bold`, center-aligned.
- **Active/Focus State:** No color change. Instead, the button gains a 4px white underline (offset inside or outside the border) or the text becomes underlined.
- **Hover State:** Invert colors—White background with Black text.

### Cards
- **Structure:** Solid black background, 2px white border.
- **Layout:** Content inside the card should have 32px padding. 
- **Grouping:** When cards are stacked, they should share borders (border-collapse) to create a cohesive grid.

### Lists & Navigation
- **Sidebar Links:** Vertical list of text in `headline-md`. 
- **Active State:** A thick 4px white border-left or a heavy underline on the text.
- **Separation:** Each list item is separated by a 2px horizontal border.

### Input Fields
- **Style:** Rectangular, 2px white border. 
- **Placeholder:** White text at 50% opacity (the only exception to the high-contrast rule for accessibility).
- **Focus:** Border weight increases to 4px.

### Chips/Tags
- **Style:** Small rectangles with 2px white borders.
- **Typography:** `label-bold` (`Bricolage Grotesque`). No rounded corners.

### Images & Media
- **Border:** Every image must have a 2px white border to separate it from the black background.
- **Captions:** Placed directly below the image, separated by a 2px border, using `label-mono`.