# Releasing

All packages are released together with one version. A release is a tag: `v0.2.0` for everybody, `v0.2.0-rc.0` for a candidate, which npm gives only to those who ask for `next`. [`release.yml`](../../.github/workflows/release.yml) does the rest, after a maintainer has approved it.

## What happens by itself

1. The workflow refuses a tag whose commit is not on `main` or has not passed CI.
2. It builds, and packs every package with [`scripts/pack.ts`](../../scripts/pack.ts). That stops when a version is not the one of the tag, a manifest still names the workspace, the licence or the changelog is missing, or a readme has a link that leads nowhere on npm.
3. It installs these files into an empty project, checks the types, renders a page on a server and takes it over in a browser, with every style.
4. It waits for the approval that the environment `npm` asks for.
5. It publishes the same files, a package after those that it needs, and leaves out what is there already.
6. It installs them from npm and looks at the signatures and the provenance.

For a pull request only the steps 2 and 3 run.

The conformance suite runs on the base in CI. On the styles it takes long and is started by hand: `gh workflow run styles.yml`. Do that before a release, and read the result.

## Every release

`main` has to be green, and `.changeset` has to say what changed.

```sh
git switch main && git pull
pnpm changeset version          # writes the versions and the changelogs, and takes the changesets away
pnpm install --lockfile-only
git diff                        # read the changelogs: they are what people see
git add . && git commit -m "chore: release 0.2.0"
git push
```

When CI has passed for this commit:

```sh
git tag v0.2.0
git push origin v0.2.0
```

Then approve the run, on its page under Actions, and look at it until it has ended.

### What has another name

A project comes to a new version with `livery upgrade`, which writes the new names into its code. It knows them from the changeset, where they stand as data below the sentences for people:

````md
---
"@openlinkos/livery-spec": minor
"@openlinkos/livery": minor
---

`Notice` is called `Callout`. `size` of `Button` is gone.

```json livery
[
  { "rename": "component", "from": "Notice", "to": "Callout" },
  { "decide": "prop", "in": "Button", "name": "size", "what": "Take it away." }
]
```
````

`rename` is for what means the same as before. The command replaces it, or lists the place when the name comes from elsewhere. `decide` is for what is gone or means something else: `what` says what to do, and the command lists every place. `{ "decide": "note", "what": … }` is shown to everybody.

| Kind | What it is | `in` |
| --- | --- | --- |
| `component` | A component | |
| `function` | A function or a type that a project imports | |
| `prop` | A prop, or a field of its entries | `Button`, `Table.columns` |
| `value` | A word that a prop takes | `Button.intent`, `Table.columns.kind` |
| `part` | A part, as in `data-livery`: `button.label` | |
| `state` | A state: `busy` | The component, when only that one has another name for it |
| `token` | A token role: `color.accent.fill` | |
| `icon` | An icon | |

- `in` has the names from before the release. In one release everything happens at once, so two props can change places.
- The root part of a component has the name of the component. `Notice` needs an entry for the part `notice` as well.
- A name that was new since the last release needs no entry. When it is renamed before anybody had it, there is nothing to declare.
- An entry can stand in the changeset of several packages. It counts once.
- A style declares what its own changelog has to say in the same way.

`pnpm exec vitest run upgrade` compares the entries in `.changeset` with the specification: the new names have to be there, and the old ones gone. What is gone and in no entry, `livery upgrade` finds by comparing the two specifications. It can then only say that it is gone.

### A candidate first

`pnpm changeset pre enter rc` before the first `pnpm changeset version`. The versions are then `0.2.0-rc.0`, `0.2.0-rc.1` and so on, one for each time that you go through the steps above. `pnpm changeset pre exit` before the last one makes `0.2.0` of them, with one changelog for all. Commit what this leaves in `.changeset` as it is.

Between `enter` and `exit`, everything that is released from `main` is a candidate.

### When something goes wrong

- **The run stopped half way through publishing.** Start the failed job again. It goes on with what is missing.
- **A published version is wrong.** Correct it and release the next one. If nobody should use the wrong one, `npm deprecate '@openlinkos/livery@0.2.0' '<what is wrong, and which version to take>'` for every package. npm never takes the same version twice, also after it was withdrawn.
- **npm answers `ENEEDAUTH` or 404.** npm does not know this workflow as the publisher of that package. See below: the names of the repository, the workflow and the environment are compared letter for letter.

## Once for each package

A new package needs a person who may publish in the organisation `openlinkos` on npm, with two-factor authentication, and npm 11.15 or later. npm lets a workflow publish a package only when it knows the workflow, and it can only be told about a package that exists.

**1. Create the names.** `npm stage publish` hands a version in for approval. When there is no package of that name, npm creates it, with a public placeholder `0.0.0-stage` that contains nothing. What was handed in is empty as well, is never approved, and can be rejected afterwards.

```sh
npm login
for name in livery livery-spec livery-conformance livery-cli livery-tokens-build livery-pages \
  livery-style-folio livery-style-nacre; do
  folder=$(mktemp -d)
  printf '{ "name": "@openlinkos/%s", "version": "0.0.0", "license": "MIT" }' "$name" \
    > "$folder/package.json"
  (cd "$folder" && npm stage publish --access public)
done
```

Until the first version that is no candidate, `npm install @openlinkos/livery` gives the placeholder.

**2. Tell npm which workflow publishes them.** Do this on the day of the release: npm forgets it when nothing was published that way within two days. The repository has to be public by then, and has to have its final name.

```sh
for name in livery livery-spec livery-conformance livery-cli livery-tokens-build livery-pages \
  livery-style-folio livery-style-nacre; do
  npm trust github "@openlinkos/$name" --repo openlinkos/livery --file release.yml --env npm \
    --allow-publish --yes
  sleep 2
done
```

The first call asks for the second factor. The page that opens can leave it out for the next five minutes. `npm trust list @openlinkos/livery` shows what npm knows.

**3. Release.** Every package has to be published within the two days.

**4. Close the other way.** In the settings of each package on npmjs.com, under "Publishing access", choose "Require two-factor authentication and disallow tokens". From then on a version comes from the workflow, or from a person with a second factor.

This was written in December 2026 from npm's documents on [trusted publishing](https://docs.npmjs.com/trusted-publishers) and [staged publishing](https://docs.npmjs.com/staged-publishing), its [note on new packages](https://github.blog/changelog/2026-10-02-npm-staged-publishing-now-supports-creating-new-packages/) and `npm help trust`. Look whether they still say so.

## The environment on GitHub

In the settings of the repository, under Environments, `npm` has a required reviewer and allows only tags `v*`. That approval is the only thing between a tag and npm. GitHub offers required reviewers without a paid plan only for public repositories, and the workflow publishes nothing from a private one.
