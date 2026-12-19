# ShareGrid visual system

A warm paper background, deep evergreen typography, saturated green actions and a single marigold accent frame real community photographs. Use the semantic properties in globals.css in both themes. Reserve red for errors. Never encode a status by color alone.

DM Sans at 400 for reading, 600 for controls and 700 for headings. DM Serif Display italic adds emphasis to one phrase in editorial headings. Hero 48–104px, section 32–48px, card 22px, reading 16–20px, metadata 14px. Use 1.5 line height for prose and 1.05 for display.

Use a 4px spacing grid with 8, 12, 16, 24, 32, 48, 64 and 96px steps. Center content at 1200px with 5% gutters. Public navigation groups the home link, section links and utilities. Collapse section links into a keyboard accessible menu below 768px. Pair hero copy with editorial photography, then use a three-column discovery grid collapsing to one. Future workspaces use persistent role navigation and denser rows. Maps share selection with a list.

Use 16px card corners, 28px feature panels, pill controls, thin dividers and shadows only for floating surfaces. Controls have 44px minimum targets, 20px icons and visible offset focus rings. Label inputs and associate errors with their fields. One primary action per group. Use Radix focus management and Escape dismissal. Use 200ms hover transitions and honor reduced motion. Preserve card geometry during loading, announce results and provide recovery on errors or empty filters.

## Phase 1 component contracts

Use the Tailwind theme in frontend/app/globals.css. The hero scales from 48 to 104px and section headings from 32 to 48px. Use text-hero, section-title, text-card, rounded-card, rounded-feature, shadow-float, gap-panel and min-h-control. Keep the paper, ink, muted, line, soft, primary and danger color pairs theme-aware. The muted token defines interactive field outlines. The line token separates regions.

- Button defaults to a non-submitting button. Use explicit submit buttons for forms. Field links the label, hint and validation alert using generated IDs. Supply validation from the owning form.
- SearchField, CategorySelect and LocationSelect are controlled. Native radios support arrow keys and native selects support type-ahead. Category choices form a two-column grid on phones. Location means a neighborhood from the supplied options.
- ImageUpload accepts a controlled File array and validates count, declared type, size and browser decoding before creating local previews. The owning form handles submission. Repeat validation on the server when uploads are introduced.
- Card and Badge reuse the request layout. Skeleton, EmptyState and ErrorState distinguish loading, empty results and recovery. Pagination uses one-based pages. Move focus to the result heading after a page change.
- Modal supplies a title, description and focus trap. Confirmation adds explicit cancel and confirm actions. Supply returnFocus if the trigger will disappear. Toast announces a transient status. Keep essential errors visible inline.
- Workspace accepts a role, current section, authorized destination map and content. Use the reading layout for donors and recipients, wide for managers, businesses and administrators, and compact for volunteers. Each role has its own ordered sections. The sidebar becomes an inline disclosure below 1024px. Omit unavailable links. Never use navigation visibility to authorize a request.

## Community map

Keep the keyboard-accessible neighborhood list functional without Google credentials. Synchronize list selection with Google Maps clusters and filters. Pair custom icons with labels for donations, surplus food, orphanages, old-age homes and verified NGOs. Let donors pin and confirm surplus pickup locations using address entry or map interaction. Use a desktop split view and mobile sheet with visible list toggle. Distinguish Places suggestions from verified records. Offer Open in Google Maps for authorized volunteer directions only when available. Never invent travel estimates.

## Account experiences

Use the local volunteer photograph and a compact mobile banner on the two-step join flow. Present the five public roles as named buttons with short descriptions. Restore heading focus between steps. The email link screens require explicit confirmation. Password visibility toggles must keep accessible names and keyboard focus.

The account page uses the role navigation and current API profile. Show only working destinations. Reviewers see pending submissions and confirmations. Managers see status and can correct a rejected reference. Show the actual account bookmark count and an editable display name across roles. Reserve delivery queues and donation metrics for their respective phases.

## Donation management

Keep discovery separate from the sample needs catalog. Pair a compact editorial hero with item and neighborhood search, an open-now filter and category buttons. Prefer actual donor photos. Show a category icon when no image exists. Public cards open a keyboard-accessible photo gallery and pickup window. Only owners see the private address, contact and external directions link.

The regular form proceeds through category, details, pickup and review. Quick surplus combines details and pickup before review. Move focus to each step heading, label dates in local time and respect reduced motion. Distinguish the private pickup group from public neighborhood data. Keep full-size targets and single-column controls on phones. Owner pages pair the gallery with a handover form and reverse chronological timeline. Statistics count listings without adding incompatible units.
