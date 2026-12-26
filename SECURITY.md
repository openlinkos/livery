# Security

The source of a style runs in the applications that take it over, with the rights of whoever is signed in there. Please report a vulnerability privately.

## Report a vulnerability

Open the [Security page of this repository](https://github.com/openlinkos/livery/security/advisories/new) and choose "Report a vulnerability". Only the maintainers see what you write there. Do not open a public issue or pull request for it.

Please say:

- which style, component or command it is in, and its version or commit
- what an attacker gains
- the smallest page that shows it, and what is entered into it
- whether it is known or used already, as far as you know
- how you would like to be credited

You get an answer within three working days, and an assessment within a week. When it is corrected, you hear of it before it is published. Please keep the details private until then.

## Scope

- the styles, the `livery` command and the specification in this repository
- the site livery.openlinkos.com

Examples: text that a component shows and that runs as code, a link that follows `javascript:`, a component that does not work under `style-src 'self'` and `script-src 'self'`, a secret that a field shows or leaves in the page.

The newest version is corrected. Because a project owns its copy of a style, `CHANGES.md` of the style says which files to replace.
