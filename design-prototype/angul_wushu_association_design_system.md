---
name: "Angul Wushu Association Design System"
description: "Bold, disciplined athletic design system for the Angul Wushu Association supporting both dark and light themes with vibrant Wushu orange accents."
---

## Overview

Angul Wushu Association's digital presence embodies martial discipline, athletic heritage, and grassroots community pride in Angul, Odisha, India. The aesthetic pairs high-contrast dark and light modes with an energetic Wushu orange accent, strong geometric display typography, and structured editorial grids that showcase athletes, events, and organizational leadership clearly.

## Colors

The palette anchors on deep charcoal surfaces for dark mode and crisp neutral surfaces for light mode, unified by a vibrant Wushu orange (`#D94E0A` for accessible interactive fills and `#F96822` for high-impact brand highlights).

```yaml
colors:
  brand-orange: "#F96822"
  accent: "#F3641D"
  light:
    primary: "#C44400"
    on-primary: "#FFFFFF"
    primary-container: "#FFDBCE"
    on-primary-container: "#370E00"
    secondary: "#1A1B21"
    on-secondary: "#FFFFFF"
    surface: "#FFFFFF"
    surface-container-low: "#FAF9F6"
    surface-container: "#F3F4F6"
    surface-container-high: "#E5E7EB"
    on-surface: "#111318"
    on-surface-variant: "#4B5563"
    outline: "#D1D5DB"
    outline-variant: "#E5E7EB"
  dark:
    primary: "#C44400"
    on-primary: "#FFFFFF"
    primary-container: "#591C00"
    on-primary-container: "#FFDBCE"
    secondary: "#1E2028"
    on-secondary: "#F5F5F7"
    surface: "#0F1014"
    surface-container-low: "#14161C"
    surface-container: "#181A20"
    surface-container-high: "#22252E"
    on-surface: "#F5F5F7"
    on-surface-variant: "#9CA3AF"
    outline: "#2E313B"
    outline-variant: "#22252E"
```

## Typography

A bold, rounded geometric pairing: **Poppins** (weights 700–800 for display and headlines, 400–600 for body and UI labels) delivers the wide, friendly, rounded character forms seen across the hero and navigation, while **Spline Sans Mono** is used for numeric indices and timeline markers.

```yaml
typography:
  display-lg:
    fontFamily: "Poppins"
    fontSize: 52px
    fontWeight: 800
    lineHeight: 60px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Poppins"
    fontSize: 32px
    fontWeight: 800
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Poppins"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Poppins"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: 0px
  headline-md:
    fontFamily: "Poppins"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Poppins"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Poppins"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Poppins"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  body-md:
    fontFamily: "Poppins"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Poppins"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Poppins"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.4px
  label-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.6px
```

## Layout & Spacing

Desktop layouts use a centered max-width container (`1280px`) with generous horizontal padding (`32px`) and an 8px base spacing rhythm. Sections breathe vertically (`64px`–`80px`) while card grids maintain `20px`–`24px` gutters.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 64px
  page-margin: 32px
```

## Elevation & Depth

Depth is achieved through **tonal layering** and **low-contrast hairline borders** (`outline` and `outline-variant`) rather than heavy drop shadows. In dark mode, cards step up from `#0F1014` surface to `#181A20` container with `1px` subtle borders and warm orange highlight borders on active/featured items. In light mode, crisp white cards sit over `#FAF9F6` or `#F3F4F6` with subtle `1px` borders.

## Shapes

Sharp, athletic precision with controlled corner radii: `6px`–`8px` for buttons, inputs, and small controls; `12px` for cards, dropdown menus, and media containers; `9999px` for status pills and circular navigation arrows.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp and decisive, reflecting martial arts precision. Interactive controls respond immediately (`120ms`), while dropdown menus and carousels transition smoothly (`200ms`). All animations respect `prefers-reduced-motion` and animate only `transform`, `opacity`, and color properties.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

Copy is proud, direct, and grounded in local Odisha sporting culture. Headings use bold uppercase or title case; body copy is clear and inspiring without corporate buzzwords. Button labels are concise action phrases (`Explore News`, `Explore Events`, `Explore Dojos`, `View Full Timeline`, `Subscribe`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Dropdown Menu** → `@components/dropdown-menu.html` — `dropdown-menu-standard`, `dropdown-menu-with-icon`, `dropdown-menu-with-submenu`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
