#!/usr/bin/env bash
# Makes the repository that is published out of this one, in a new folder. It changes nothing here and
# pushes nothing. README.md beside it says when.
#
#   .opening/history.sh squash  --out <new folder> --author "Name <address>" [options]
#   .opening/history.sh rewrite --out <new folder> --author "Name <address>" [options]
#
# squash    one first commit with everything that is on the branch
# rewrite   every commit of the branch, made anew by git filter-repo, which has to be installed
#
#   --from <commit>    what is published. Left out: origin/main
#   --without <path>   leaves a path out, also of the history. As often as needed. .opening always is
#   --refuse <file>    words that may not be anywhere in the result, a line each, in any case
#   --replace <file>   for rewrite: what filter-repo replaces in files and messages, in its format
#   --message <text>   for squash: the message of the commit
set -euo pipefail

mode=${1:?squash or rewrite}
shift
root=$(git -C "$(dirname "$0")" rev-parse --show-toplevel)
from=origin/main out='' author='' refuse='' replace='' message='feat: Livery'
without=(.opening)
while [ $# -gt 0 ]; do
  case $1 in
    --out) out=$2 ;;
    --author) author=$2 ;;
    --from) from=$2 ;;
    --without) without+=("$2") ;;
    --refuse) refuse=$2 ;;
    --replace) replace=$2 ;;
    --message) message=$2 ;;
    *) echo "unknown: $1" >&2 && exit 2 ;;
  esac
  shift 2
done
[ -n "$out" ] && [ -n "$author" ] || { sed -n '2,18p' "$0" >&2; exit 2; }
[ ! -e "$out" ] || { echo "$out is there already" >&2; exit 2; }
name=${author%% <*}
address=${author##*<}
address=${address%>}
commit=$(git -C "$root" rev-parse --verify "$from^{commit}")
for path in "${without[@]:1}"; do
  git -C "$root" cat-file -e "$commit:$path" || { echo "there is no $path in $from" >&2; exit 2; }
done

git init --quiet --initial-branch=main "$out"
out=$(cd "$out" && pwd)
g() { git -C "$out" "$@"; }
# Only this commit and what is before it, no other branch and no tag.
g fetch --quiet --no-tags "$root" "$commit"

# The files as they are to be published, taken from Git and not from the folder.
g read-tree "$commit"
g rm --quiet -r --cached --ignore-unmatch -- "${without[@]}"
tree=$(g write-tree)

if [ "$mode" = squash ]; then
  first=$(GIT_AUTHOR_NAME=$name GIT_AUTHOR_EMAIL=$address GIT_COMMITTER_NAME=$name \
    GIT_COMMITTER_EMAIL=$address git -C "$out" commit-tree "$tree" -m "$message")
  g update-ref refs/heads/main "$first"
elif [ "$mode" = rewrite ]; then
  g update-ref refs/heads/main "$commit"
  options=(--force --quiet --refs refs/heads/main --invert-paths)
  for path in "${without[@]}"; do options+=(--path "$path"); done
  if [ -n "$replace" ]; then
    replace=$(cd "$(dirname "$replace")" && pwd)/$(basename "$replace")
    options+=(--replace-text "$replace" --replace-message "$replace")
  fi
  (cd "$out" && PUBLISHED_NAME=$name PUBLISHED_ADDRESS=$address git filter-repo "${options[@]}" \
    --name-callback 'import os; return os.environ["PUBLISHED_NAME"].encode()' \
    --email-callback 'import os; return os.environ["PUBLISHED_ADDRESS"].encode()' \
    --message-callback '
return re.sub(rb"(?im)^(co-authored-by|signed-off-by|generated with|claude-session):.*\n?", b"", message).rstrip() + b"\n"')
else
  echo "squash or rewrite, and not $mode" >&2 && exit 2
fi

# Nothing of the old history stays in the folder.
rm -f "$out/.git/FETCH_HEAD" "$out/.git/ORIG_HEAD"
g reflog expire --expire=now --all
g gc --quiet --prune=now
g reset --quiet --hard main

# What came out, looked at object by object, also those that no branch leads to.
failed=0
problem() { echo "PROBLEM: $*" >&2; failed=1; }
[ "$(g rev-parse 'main^{tree}')" = "$tree" ] ||
  problem "the files differ from those of $from: git diff $tree main"
[ "$(g for-each-ref --format='%(refname)')" = refs/heads/main ] || problem "there are other refs than main"
if g cat-file -e "$commit" 2>/dev/null; then problem "the old commit is still there"; fi
others=$(g log main --format='%an <%ae>%n%cn <%ce>' | sort -u | grep -Fxv "$name <$address>" || true)
[ -z "$others" ] || problem "other people: $others"
trailers=$(g log main --format='%B' | grep -ciE '^(co-authored-by|signed-off-by):' || true)
[ "$trailers" = 0 ] || problem "$trailers trailers in the messages"
if [ -n "$refuse" ]; then
  words=$(grep -v -e '^#' -e '^$' "$refuse")
  everything() {
    g log main --format='commit %H%n%an %ae %cn %ce%n%B'
    g cat-file --batch-all-objects --batch-check='%(objecttype) %(objectname)' |
      sed -n 's/^blob //p' | g cat-file --batch
    g log main --format= --name-only
  }
  while IFS= read -r word; do
    found=$(everything | grep -aciF -- "$word" || true)
    [ "$found" = 0 ] || problem "\"$word\" stands in $found lines"
  done <<< "$words"
fi

echo "$out: $(g rev-list --count main) commits, $(g ls-files | wc -l | tr -d ' ') files," \
  "$(du -sh "$out/.git" | cut -f1 | tr -d ' ')"
[ $failed = 0 ] || exit 1
echo "Nothing of what was looked for is in it."
