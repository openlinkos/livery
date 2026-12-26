# Security

Livery runs in the pages of other products, with the rights of whoever is signed in there. A hole in it is a hole in each of them. Please report one privately.

## Reporting a vulnerability

Write to **security@linkos.io**. Do not open a public issue or pull request for it.

Please include what you can of:

- the package and its version
- what an attacker gains: a script that runs, data that leaves the page, a check that is passed over
- how to reproduce it: the smallest page, and what is entered into it
- whether it is already public or being used, as far as you know
- how you would like to be credited

## What to expect

- An answer within three working days.
- An assessment within a week: whether it is a vulnerability, how serious, and a plan.
- A corrected version, with you informed before it is published, and credit in the changelog unless you prefer none. Please keep the details private until then.

## Supported versions

The latest version on npm. Before 1.0 there are no corrections for earlier ones.

## Scope

- the packages `@openlinkos/livery` and `@openlinkos/livery-*`
- the site livery.openlinkos.com
- the release: how the packages get from this repository to npm, and their provenance

Examples of what counts: text that a component shows and that runs as code, an address with `javascript:` that a link follows, a component that does not work under `style-src 'self'` and `script-src 'self'`, a secret that `SecretInput` shows or leaves in the page.

Mistakes in the libraries that Livery uses are best reported to them. If Livery can protect its users before they are corrected, we want to know too.
