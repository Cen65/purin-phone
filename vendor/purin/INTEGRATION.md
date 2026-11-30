# Purin integration

Source: https://github.com/Cen65/purin-phone
Imported revision: 517ca70fcd06c9a7df16a1049cd622848ba81657

The Next.js phone serves the full experience at `/`. The Vite Purin phone is built
from this directory into `public/purin` and served at `/purin/`. Open it from the
Appearance design studio; the Purin desktop links back to the full phone.

Character JSON cards can be exported from either phone and imported into the other
(name, persona, image avatar and personality/tagline). Conversation history, memory,
examples and provider credentials are not migrated by this exchange.

Each phone retains its existing local storage and backup format. Chat records,
provider secrets and character databases are not automatically copied between them.
This integration preserves the original source and avoids destructive migrations.

Changes from the imported revision: scoped Vite assets, manifest and service worker;
cache cleanup restricted to Purin caches; shared iOS material direction and return link.

Build both apps with `npm run build` in the repository root. For Purin tests:
`npm test --prefix vendor/purin`. Its package lock is committed for reproducible builds.
