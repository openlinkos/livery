# Opening this repository

For the maintainer, on the day when `openlinkos/livery` becomes public. This folder is not published: [`history.sh`](history.sh) leaves it out. Until then nothing here is done by an agent or by a workflow.

## To decide before

1. **What becomes of the history.** The recommendation is one first commit in a new repository, as `openlinkos/design` began. What speaks for it:

   | | `squash`, one commit | `rewrite`, every commit made anew |
   | --- | --- | --- |
   | What the early commits hold that should not be public | Gone for certain | Gone where a rule names it. What no rule names stays |
   | Styles that were given up, with their fonts | Gone | Stay, unless each path is named |
   | `git blame`, messages, how something came to be | Only in the private archive. The reasons are in `docs/spec/decisions.md` | Stay |
   | Commit numbers in the images of the site | Lead to the private archive | Lead nowhere |
   | What somebody has to read before it is public | The files as they are | Every version of every file |

   A forced push into the repository as it is does not remove the old commits. GitHub keeps them, and gives them to whoever has the number. The runs of Actions and their logs become public with the repository as well. That is why the history goes into a new repository and the old one stays private, under another name.

2. **Under which name and address the commit stands.** That of the first commit of `openlinkos/design` is public already: `git log --reverse --format='%an <%ae>' | head -1` in a clone of it.
3. **Whether every document in `docs/inventory` is to be public.** `--without <path>` leaves one out. The links to it go first, in a normal commit.
4. **Whether all eight packages are published.** One that is not gets `"private": true`, and a line in `docs/contributing/releasing.md` less.

## Before the day

- [ ] `main` is green: CI and Site. `gh workflow run styles.yml` was read.
- [ ] No branch holds work that `main` does not have, or it is known what becomes of it. `git branch -a --no-merged origin/main`
- [ ] The script has run, and somebody has looked through what it made:

  ```sh
  .opening/history.sh squash --out ../livery-public --author "<name> <address>" \
    --refuse <file with words> --message "feat: Livery"
  cd ../livery-public
  pnpm install && pnpm build && pnpm typecheck && pnpm lint && pnpm test
  ```

  The file has a line for every word that may not be anywhere: names of machines and users, addresses, projects that are not public.
- [ ] Only with `rewrite`: `gitleaks git ../livery-public`.

## The day

**1. The old repository becomes the archive.**

- [ ] Nobody works on it. Everything that is to be kept is on `main`.
- [ ] `gh repo rename livery-history --repo openlinkos/livery`, then `gh repo archive openlinkos/livery-history`.
- [ ] In every clone and worktree on every machine: `git remote set-url origin <address of livery-history>`. **Otherwise a push of an old branch puts the whole history into the public repository.** Work goes on in new clones.

**2. The new one, still private.**

- [ ] `gh repo create openlinkos/livery --private --description "Livery by OpenLinkOS: design systems taken from real product screens, packaged for AI coding agents." --homepage https://livery.openlinkos.com`
- [ ] The image of the site: on the page of the package `livery-site` of the organisation, under "Manage Actions access", add the new repository with the role Write. Without that the Site workflow cannot publish.
- [ ] Run the script again with the last `main`, and push: `git -C ../livery-public remote add origin <address>`, then `git -C ../livery-public push origin main`.
- [ ] CI and Site pass, and [the site](https://livery.openlinkos.com) shows the new build.

**3. Public.**

- [ ] `gh repo edit openlinkos/livery --visibility public --accept-visibility-change-consequences`
- [ ] At once, because GitHub offers these without a paid plan only for a public repository:

  ```sh
  repo=openlinkos/livery
  gh repo edit $repo --enable-wiki=false --enable-projects=false \
    --enable-secret-scanning --enable-secret-scanning-push-protection \
    --add-topic design-system,react,css,design-tokens,accessibility,ai-agents
  gh api -X PUT repos/$repo/private-vulnerability-reporting
  gh api -X PUT repos/$repo/vulnerability-alerts

  # Nobody rewrites or deletes main, and only an administrator makes, moves or deletes a tag v*.
  gh api -X POST repos/$repo/rulesets --input - <<'JSON'
  { "name": "Protect main history", "target": "branch", "enforcement": "active",
    "conditions": { "ref_name": { "include": ["~DEFAULT_BRANCH"], "exclude": [] } },
    "rules": [{ "type": "non_fast_forward" }, { "type": "deletion" }] }
  JSON
  gh api -X POST repos/$repo/rulesets --input - <<'JSON'
  { "name": "Protect release tags", "target": "tag", "enforcement": "active",
    "conditions": { "ref_name": { "include": ["refs/tags/v*"], "exclude": [] } },
    "bypass_actors": [{ "actor_type": "OrganizationAdmin", "actor_id": 1, "bypass_mode": "always" }],
    "rules": [{ "type": "creation" }, { "type": "update" }, { "type": "deletion" }] }
  JSON

  # The approval of a release.
  reviewer=$(gh api user --jq .id)
  gh api -X PUT repos/$repo/environments/npm --input - <<JSON
  { "reviewers": [{ "type": "User", "id": $reviewer }],
    "deployment_branch_policy": { "protected_branches": false, "custom_branch_policies": true } }
  JSON
  gh api -X POST repos/$repo/environments/npm/deployment-branch-policies \
    -f name='v*' -f type=tag

  gh api repos/$repo/environments/npm --jq '.protection_rules[].type'   # required_reviewers has to be there
  ```

- [ ] In the settings, by hand: the social preview, from `brand/out/livery/github` in `openlinkos/design`. Under Actions, "Require approval for first-time contributors", and read-only permissions for workflows.
- [ ] Look at it signed out: files, commits, Actions, the forms for issues.

**4. The first release.** [Releasing](../docs/contributing/releasing.md), "Once for each package", and then a candidate.

- [ ] The names on npm, the workflow as their publisher.
- [ ] `pnpm changeset pre enter rc`, `pnpm changeset version`, commit, push, CI, tag `v0.1.0-rc.0`, push the tag, approve.
- [ ] In a product: `npm install @openlinkos/livery@next @openlinkos/livery-style-folio@next`.

**5. The words that are no longer true.** One commit.

- [ ] `README.md`, "Use it": the packages are on npm.
- [ ] `.github/dependabot.yml`: the three `open-pull-requests-limit: 0`, and the comment.
- [ ] The site: `site/src/content/agents.en.md` and `agents.zh-CN.md`, `published` and `wearAbout` in `site/src/pages/style.tsx`. Search for "not published", "not on npm" and "还没有发布" as well.
- [ ] A link to the repository on the site, and `repo` for `livery` in `brand/brands.json` of `openlinkos/design`, so that the family bar has it too.

**6. Announced.** When people are to find it, and not before:

- [ ] `$hidden` in `site/server/nginx.conf` from 1 to 0.

## If it has to be undone

Before the first release: make the repository private again. What was public for an hour may have been copied. After a version is on npm it stays there: `npm deprecate` is what is left.
