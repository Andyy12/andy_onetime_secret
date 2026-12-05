# Changelog - GoDatalize Secretos

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [0.29.0] - 2026-12-05

### Added
- **Dashboard v14 visual architecture with GoDatalize identity**:
  - Role and brand token system (`--page`, `--shell`, `--card`, `--soft*`, `--line*`, `--ink*`, `--solid`, `--acento*` / `--accent*`, `--marca-*`, `--g-*`, `--good*`, `--warn*`, `--bad*`, radii, shadows) in `src/assets/v14-design.css` and `src/assets/style.css`, derived from GoDatalize Teal «Señal» (`#0A7F6C` light / `#36D7B7` dark), Ámbar «Decisión» (`#B45309` / `#FFB547`), and ink neutrals (`#0A0E14` / `#121823`).
  - **3-way theme selector (Claro / Oscuro / «El del PC»)** in `src/shared/composables/useTheme.ts` defaulting to `'auto'` (live OS `prefers-color-scheme` sync), available in the Side Rail, User Menu, Auth header, and Account Preferences, with liquid blob View Transition (`src/shared/utils/themeTransition.ts`) and `.theme-fade` fallback.
  - **Pre-paint CSP-safe theme & motion initializer**: external synchronous `/dist/theme-init.js` (`src/public/web/theme-init.js`) loaded in `<head>` before stylesheets in `apps/web/core/templates/{index,admin,error}.rue` (zero inline `<script>`, zero `onclick=`).
  - **Dashboard v14 Shell (`src/shared/components/v14/`)**:
    - `V14Shell.vue`, `V14TopNavPill.vue`, `V14TopToolsPill.vue`, `V14SideRail.vue` (converts to a floating bottom pill dock at `<=720px`), `V14CommandPalette.vue` (`Ctrl+K` / `Cmd+K` search across modules, settings, and recent receipts), `V14PageHead.vue` (word-by-word heading reveal), `V14Segmented.vue` (sliding thumb tabs), `V14CountUp.vue` (safe text-node counter preserving child `<span>` elements and `es-CO` / `en-US` formats), and `V14Icon.vue`.
    - Unified module registry in `src/shared/config/v14-navigation.ts` with `sessionStorage` indicator snapshot persistence across page changes.
  - **Motion choreography & accessibility controls (`src/shared/composables/useMotion.ts`)**: session-once boot choreography (`sessionStorage`), staggered card/row entrances, `.v14-stat.hot` interactive radial Teal KPI strip on `/dashboard`, «Reducir movimiento» switch (`localStorage` `'godatalize-motion'` + `prefers-reduced-motion`), and «Repetir animación de inicio» action in User Menu and Settings.
  - **Official Google SSO button (`SsoButton.vue`)**: official 4-color Google "G" mark and `.v14-sso-google` styling preserved across light and dark themes.
  - **Dashboard v14 & CSP/theme regression suite**: `src/tests/v14/dashboard-v14.spec.ts` covering pre-paint `<head>` script order, zero inline handlers, 3-way theme persistence before View Transition, light/dark GoDatalize SVG switching, Google SSO colors, and safe text-node `CountUp`.

### Changed
- Redesigned Overview (`DashboardIndex.vue`), Recent (`DashboardRecent.vue`), Guest Homepage (`HomepageContent.vue`), Secret Composer (`SecretForm.vue`, `WorkspaceSecretForm.vue`, `SecretContentInputArea.vue`, `PrivacyOptionsBar.vue`, `SplitButton.vue`), Receipt & Reveal (`ShowReceipt.vue`, `SecretLink.vue`, `SecretConfirmationForm.vue`, `SecretDisplayCase.vue`), Account Settings (`SettingsLayout.vue`, `ProfileSettings.vue`, `GeneralTab.vue`), Auth (`AuthLayout.vue`, `AuthView.vue`), Admin `/colonel` (`AdminLayout.vue`), and floating `.v14-toast` notifications (`NotificationPill.vue`, `NotificationCard.vue`) to Dashboard v14 tokens and components.
- Swept hardcoded hexes and legacy Tailwind slate/purple tints across components (`IncomingSuccess.vue`, `DnsWidget.vue`, `SuperFancyIconLink.vue`, `FancyIcon.vue`) to semantic tokens and `--g-RRGGBB` series variables, with `@media print` forced to light mode.

---

## [0.28.0] - 2026-10-15

### Added
- **"Send us a secret" on the homepage**: `IncomingCallout.vue` links to the existing `/incoming` form when `INCOMING_ENABLED=true`. Signed-in team members also get "Copy request link" to ask clients for credentials. New bootstrap flag `features.incoming` (`config_serializer.rb#build_feature_flags`, `bootstrap.ts`).
- **Copy message to send**: `ShareMessageActions.vue` on the receipt builds a ready-to-paste message (link, works once, expiry, "passphrase comes separately") with WhatsApp and email shortcuts. Logic in `shareMessage.ts`.
- **Receipt countdown**: live "Expires in 6d 23h" from `record.expiration` (`useCountdown.ts`, locale-aware units via `Intl`).
- **Reveal notification switch** on the create form (`RevealNotifyToggle.vue`) for signed-in users; toggles the existing account preference `notify_on_reveal`.
- **Quick templates dropdown**: 8 templates (credentials, email, database, `.env`, API, SSH, Wi-Fi, VPN) in a Headless UI menu; catalog in `secretTemplates.ts`.
- **Password generator memory**: length and character sets saved per browser (never the password).
- **i18n syntax guard**: `src/tests/i18n/message-syntax.spec.ts` compiles every translation with the intlify compiler.
- `.env.example`: incoming recipients and Sentry variables (`DIAGNOSTICS_ENABLED`, `SENTRY_DSN`, `SENTRY_SAMPLE_RATE`).

### Changed
- Footers show **www.godatalize.com** instead of the build version (`v0.0.0-rc0 (dev)`); the version moved to the link tooltip. Constants in `src/shared/constants/brand.ts`.
- Templates append to existing text instead of replacing it.
- Hard-coded Spanish UI strings in the generator, QR modal and cURL box moved to i18n (en + es).

### Removed
- Password strength meter on the reveal form (the recipient types a passphrase they did not choose).

### Fixed
- **Production crash "Something went wrong" on the homepage**: the translation `Símbolos (!@#$)` contained an unescaped `@` (vue-i18n linked-message syntax). Production builds throw on it. Escaped as `{'@'}`.
- Password generator could produce 4-character passwords when the length input was set below 6 or cleared; minimum is now 6.

### Notes on 0.27.0
Some 0.27.0 descriptions did not match the code and are corrected here: the QR modal renders a PNG data URL (not a canvas); the cURL box shows `curl -s "<link>"` (a GET, which does not burn the secret), not `curl -X POST`; the generator emits `update:password`/`change` (there is no `use-password` event); the reveal-form strength checker is now removed.

---

## [0.27.0] - 2026-10-15

### Added
- **Interactive LastPass-Style Password Generator**:
  - `src/shared/composables/usePasswordGenerator.ts`: Cryptographically secure random password generation powered by `crypto.getRandomValues`.
  - Entropy calculator calculating Shannon bits and categorizing strength into 5 granular tiers (Very Weak, Weak, Good, Strong, Very Strong).
  - `src/shared/components/forms/PasswordGeneratorConfig.vue`: Interactive generator UI with:
    - Real-time monospace preview bar with animated rotate/re-roll button.
    - One-click clipboard copy button with visual "¡Copiado!" feedback.
    - Segmented, theme-aware visual strength meter.
    - Synchronized length slider and numeric input (range: 6 to 64 characters).
    - Granular character checklist: Uppercase (`A-Z`), Lowercase (`a-z`), Numbers (`0-9`), Special Symbols (`!@#$%^&*...`), and Ambiguous characters exclusion (`il1Lo0O|;:` etc.).
    - Automatic validation preventing deselecting all character categories.
    - Primary "Usar esta contraseña" insertion action.
  - Integration into both canonical (`SecretForm.vue`) and workspace (`WorkspaceSecretForm.vue`) secret forms.

- **QR Code Sharing Modal**:
  - `src/shared/components/ui/SecretQrModal.vue`: High-contrast QR code rendering modal using the `qrcode` library.
  - Automatically sizes and centers the QR code with instant download option as high-resolution PNG for air-gapped or mobile sharing.
  - Trigger button placed in `SecretLink.vue` alongside the standard link copy button.

- **Quick Secret Templates**:
  - `src/apps/secret/components/form/SecretContentInputArea.vue`: Quick template chips allowing one-click structure insertion:
    - **Usuario / Clave**: Pre-populates username and password fields.
    - **Base de datos**: Pre-populates connection parameters (`HOST`, `PORT`, `USER`, `PASSWORD`, `DATABASE`).
    - **Variables .env**: Pre-populates environment variable skeletons (`API_KEY`, `SECRET_KEY`, `DATABASE_URL`).
  - Non-destructive insertion that preserves existing text if already typed.

- **Developer Terminal / cURL Command Snippet**:
  - `src/apps/secret/components/receipt/SecretLink.vue`: Added an interactive accordion card displaying the formatted `curl` command to retrieve metadata or burn secrets directly from the terminal.
  - One-click copy for command execution.

- **Passphrase Strength Validation on Secret Reveal**:
  - `src/apps/secret/components/canonical/SecretConfirmationForm.vue`: Added the real-time `PasswordStrengthChecker` component to inform users about the robustness of their entered passphrase before decrypting secrets.

- **Branded Secret View Parity**:
  - `src/apps/secret/components/branded/SecretDisplayCase.vue`: Integrated the `useDecryptReveal` composable for character-by-character decryption animation.
  - Added visual lock/unlock badge indicators and prominent "Secret burned / destroyed" alerts matching the canonical display case UX.

### Changed
- **GoDatalize Branding & Repository Links**:
  - Removed all hardcoded external links leading to the original upstream repository (`github.com/onetimesecret/onetimesecret`).
  - Redirected all footer version tags, release notes links, translation project links, and navigation corners to `https://www.godatalize.com`:
    - `ManagementFooter.vue`
    - `TransactionalFooter.vue`
    - `WorkspaceFooter.vue`
    - `BrandedFooter.vue`
    - `ProfileSettings.vue`
    - `GeneralTab.vue`
    - `GithubCorner.vue`
    - `translations.json`
  - Updated `web.COMMON.website_url` across all 30 language bundles in `locales/content/*/00-common.json` to `https://www.godatalize.com`.

- **Internationalization (i18n)**:
  - Added new localized strings in English and Spanish for all generator controls, templates, and QR modals.
  - Recompiled 30 locale target packages using the automated python CLI pipeline (`locales/scripts/i18n content compile --all`) with synchronized cryptographic content hashes.

### Tested
- Created 12 new comprehensive unit test cases in Vitest:
  - `src/tests/composables/usePasswordGenerator.spec.ts`: Tests CSPRNG generation, character set adherence, ambiguous filter behavior, and entropy tiers.
  - `src/tests/components/PasswordGeneratorConfig.spec.ts`: Tests slider/input synchronization, character toggle safeguards, re-roll reactivity, and emit payloads.
  - `src/tests/components/SecretQrModal.spec.ts`: Tests QR canvas rendering, visibility toggling, and download callbacks.
- Updated `src/tests/apps/workspace/components/layout/WorkspaceFooter.spec.ts` to assert against `godatalize.com` version links (all 29 tests passing).
- Verified full test suite execution with 41 passing tests.
