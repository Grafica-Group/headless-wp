# Design review: Luis's Design Reviewer Checklist, item by item

Checklist: Google Doc `158wVxkrpht5aUgXaBxFDq_5x-0y5FzN-XPTMNT5isEk`, read whole on 08/12/2026 (17 sections).
Reviewed on the deployed preview, version `e8e42487` (https://tallowmere-headless.luis-gallego.workers.dev), and in the
e2e suite (`tests/e2e`). Marks: **pass** (checked, with the evidence named), **partial** (checked, a limit named),
**n/a** (does not apply, with the reason). "e2e" names the Playwright test that holds the item; "seen" means read by
eye in a screenshot at the widths named.

## General
| Item | Mark | Evidence |
|---|---|---|
| Preview is set and on the correct navigation item | pass | the current page carries the arch mark in the desktop nav and an underline in the phone menu (`aria-current`); seen at 1440 and 390 |
| A favicon is uploaded | pass | `app/icon.svg`, a 48 px `icon1.png`, an Apple 180 px icon (gestion BU8) |
| All pages have a title (h1) | pass | e2e "every page": exactly one h1 on 12 routes |
| Time has been tracked | n/a | a delegated Claude Code session; its time is in the report's session line, not in Clockify |
| Images are not repeated on the same page | pass | assigned per page in `wordpress/seed/seed.php` (home: tavern, 4 dishes, oven; the location cards hold the interiors) |

## ADA compliance
| Item | Mark | Evidence |
|---|---|---|
| Colors are ADA compliant | pass | e2e "WCAG 2.2 AA": axe, 12 routes at 1440 and 390, 0 violations; its red lightens muted text and is caught |
| Social icons have a hover colour that passes ADA | n/a | a fictional client has no social accounts; none is shown |
| Navigable by Tab, focus state passes contrast | pass | e2e "DS12 every tab stop": ring 3:1 or more against its own ground on 7 pages; "skip link" test |
| Text over images or transparency passes ADA | pass | no text sits on a photograph: the hero text is on its own dark panel, the band's sentence on a solid panel |

## Design application
| Item | Mark | Evidence |
|---|---|---|
| Consistent across all pages | pass | one `PageHero`, one card, one button system; seen on 4 pages at 1440 and 390 |
| Several border or CTA styles make sense together | pass | two button styles only (filled, outlined), one radius, one border colour |
| Section colours work together | pass | paper, paper 2 and char alternate (DS22); accent ember on light, light ember on dark |
| Rules for fonts, colours, spacing, borders, illustrations applied consistently | pass | tokens in `app/globals.css` `:root`; the arch is the only drawn shape (eyebrow, nav hover, logo) |
| Against brand guide or reference sites | partial | no brand guide exists for a fictional client; the direction is stated in `app/globals.css` line 1 and README |
| In line with the ticket | pass | Commission 2254's list: 6 pages, a modelled content type, previews, images, search, structured data |
| Every design requirement of the ticket met | pass | same; Lighthouse and WCAG in `lighthouse/summary.json` and the e2e suite |
| Anything left out is in the designer notes | pass | README "Known limits" (form sends nothing, Workers revalidation not exercised, alt text webhook) |

## Spacing and consistency
| Item | Mark | Evidence |
|---|---|---|
| Spacing between flex content consistent | pass | `--section`, `--gap` tokens only; seen |
| Column spacing equals column to edge spacing | pass | `.wrap` gutter and `--gap` both clamp from the same scale; seen at 770 and 1440 |
| No large gap under the header or above the footer | pass | seen on 4 pages; the hero starts at the header's edge |
| Hero height consistent on every screen | pass | home 100svh less the header; interior heroes one shared height; phone layout its own (DS16) |

## Navigation
| Item | Mark | Evidence |
|---|---|---|
| Links evenly spaced | pass | one padding for every link; seen at 1440 |
| Nav hover graphic spaced from the text, on brand | pass | the arch, 0.05 rem under the link, drawn from the logo (DS10, DS11) |
| Dropdown arrow aligned with text | n/a | no dropdowns: five links |
| Hamburger and logo vertically centred | pass | one flex row, `align-items: center`; seen at 390 and 770 |
| No extra space above or below the logo | pass | seen |
| Logo legible at every size | pass | the wordmark is text at 23 px, never scaled down; design-check: 0 stretched pictures |
| Hamburger passes ADA on the bar and in the panel | pass | 2 px ink border on paper, 2 px light border on char; axe 0 violations with the menu closed (e2e) and open (a one-off axe read on the preview at 390, 08/12/2026) |

## CTAs
| Item | Mark | Evidence |
|---|---|---|
| Button text vertically centred | pass | inline-flex, `align-items: center`, line-height 1 (DS6) |
| CTA font legible | pass | 16 px bold, letter-spacing 0.02 em, never wraps (DS7) |
| Alternate CTA styles filled out | pass | outlined variant with its own hover (fills on hover), on light and dark grounds |

## Heroes
| Item | Mark | Evidence |
|---|---|---|
| Hero titles vertically aligned | pass | centred in the text column on every page |
| Slider dots or arrows visible | n/a | no slider |
| Play and pause buttons present | n/a | no video or moving hero |
| Shadows on text and buttons when needed, no darkened overlay | pass | no overlay at all: text never sits on a photo |
| Hero images not darkened | pass | shown as photographed |
| Hero images high quality | pass | e2e "DS17": each picture's file is at least twice its shown width, capped by the original |
| Page title and hero follow one structure on every page | pass | one `PageHero` component on every page |

## Assets
| Item | Mark | Evidence |
|---|---|---|
| Textures high quality and seamless | n/a | no textures |
| Animations seamless or long enough | pass | only hovers (160 to 400 ms) and the floating CTA's fade; all stop under reduced motion (e2e "BU5") |
| Pseudo elements on brand and consistent | pass | the arch only |
| Pseudo elements not covering content | pass | the card's link overlay sits under the phone link (`z-index`); measured on the preview at 390: the phone link is the topmost element at its own centre |
| Correct logo for the ticket | pass | the client's mark, drawn for this case study |
| Provided assets used, or why not | n/a | none provided: CC0 photographs chosen, credited at `/credits`; one rejected for a real brand's sign |

## Fonts
| Item | Mark | Evidence |
|---|---|---|
| Hierarchy H1 > H2 > H3 > H4 > p | pass | 76 / 48 / 26 / 18 / 18 px at 1440; axe "heading-order" clean |
| Fonts match the brand | pass | Fraunces and Source Sans 3, OFL, self-hosted (`docs/fonts.md`) |
| Correct fonts if provided | n/a | none provided |
| Consistent casing mobile to desktop | pass | the same CSS at every width; uppercase only in eyebrows and tags |

## Menus
| Item | Mark | Evidence |
|---|---|---|
| Reflects a print menu or assets provided | n/a | none provided; the menu page is set as a printed menu card (dotted rules, prices right) |
| Matches the home page's design | pass | same tokens, type and section rules |
| Menu dividers even at every size | pass | one dashed rule per item; seen at 390 and 1440 |
| Menu font hierarchy matches the site | pass | section h2, dish h3, price in the display face |

## Cards
| Item | Mark | Evidence |
|---|---|---|
| Hover dim on brand | pass | a warm dim (brightness 0.82, sepia 0.15), no grey overlay |
| Card spacing even at every size | pass | one grid gap; e2e layout at 10 widths |

## Forms
| Item | Mark | Evidence |
|---|---|---|
| Form control icons legible and ADA | pass | the error mark is ink on paper; selects use the system arrow at 4.5:1 or more (axe) |
| Fields and field text do not use red | pass | e2e "contact form": the error text is measured not red |
| Placeholder text not cut off | pass | no placeholders: every field has a visible label |

## Popup overlays
| Item | Mark | Evidence |
|---|---|---|
| Overlay colour matches the brand | pass | the phone menu is the site's char ground |
| Close button passes ADA, plain and hovered | pass | light border on char, inverts on hover; e2e hover contrast test |
| CTAs in popups pass ADA and stand out | pass | "Find a table": char text on the light ember button, 8.44:1 |

## Responsiveness (nav)
| Item | Mark | Evidence |
|---|---|---|
| Nav moves smoothly from desktop to phone | pass | the links give way to the hamburger at 991 px; seen at 770 and 1025 |
| Navbar and footer do not break | pass | e2e layout, 10 widths |
| Navbar over hero: phone spacer removed | n/a | the header never overlays the hero |
| Footer links centred when they stack | pass | centred under 768 px; seen at 390 |
| Address casing consistent desktop to phone | pass | same text, no transform |
| Hamburger keeps the desktop styles | pass | same type and colours; the phone menu is the dark variant of the same system |
| No extra space above content with the hamburger | pass | seen at 390 |
| CTAs that become nav links underline on hover or active | pass | phone menu links underline on hover and on the current page |
| Nav underlines further from the text than on desktop | pass | 0.35 em offset in the phone menu |
| At most two phone CTAs | pass | e2e "DS29": two, shown only after the hero, no bar behind them |

## Responsiveness (menus)
| Item | Mark | Evidence |
|---|---|---|
| Menu columns not too narrow at iPad width | pass | two columns from 769 px, one under; seen at 770 |
| Typography matches a brand guide or menu | n/a | none provided |

## Responsiveness (flex content)
| Item | Mark | Evidence |
|---|---|---|
| Split content not overflowing at tablet | pass | splits stack under 992 px; e2e layout |
| Splits not too narrow at iPad | pass | stacked under 992 |
| Space between sections consistent desktop and phone | pass | one `--section` clamp |
| White space even at every size | pass | seen at 390, 770, 1440 |
| Nothing breaks at any width, 769 in particular | pass | e2e layout at 769 and 770, with a red that a two word title once failed |
| Pseudo elements translate across sizes | pass | the arch scales with the type (em units) |
| No graphic asset cut off on phones | partial | the menu page's section bar scrolls sideways on a phone, so its last label is cut at the edge as a scroll strip is; no picture is cut |
| Split overlays alternate on phones, interior pages | n/a | no split overlays on interior pages |
| Tables responsive and stacked on phones | pass | two-column tables (hours, rooms) fit at 375; e2e layout |

## Responsiveness general
| Item | Mark | Evidence |
|---|---|---|
| Checked above and below every breakpoint (1025, 992 to 1024, 769 to 991, 768) | pass | e2e at 375, 390, 768, 769, 770, 991, 992, 1024, 1025, 1440 on 12 routes |
| Flex content and fonts at 770 | pass | e2e at 770; seen at 770 |

## Buildout only
| Item | Mark | Evidence |
|---|---|---|
| Cart button at the far right of the nav | n/a | no ordering or cart |
| No unnecessary dimmed overlays on heroes | pass | none |
| Social icons ADA contrast and hover | n/a | no social icons |
| Form calendar ADA contrast | n/a | no date picker |
| Popup team container legible | n/a | no team popup |
| PPB link hover noticeable | n/a | no PPB link on this site |
| H&L map: brand colours, custom pin, directions button at the bottom | pass | drawn map in the brand's colours, ember pin, "Directions" in the card's foot; no tile service (a key is a credential) |
| All hover states legible and ADA | pass | e2e "DS12 hover": 4.5:1 or more on 3 pages, every header, footer, card and button link |
| All pages begin with an h1 | pass | e2e "every page" |
| Phone nav social icons styled as desktop | n/a | no social icons |
| Hero heights adjusted for phones | pass | the picture above the text at 4:3 under 768 px (DS16) |

**Count** (by script over this table): 94 items, 74 pass, 2 partial, 18 n/a, 0 fail.
