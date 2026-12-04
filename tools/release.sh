#!/usr/bin/env bash
# Release the Neon Work theme: check, tag and publish a version. (The same commands as the Neon Work plugin's
# tools/release.sh.)
#
#   tools/release.sh patch | minor | major | X.Y.Z [--dry-run] [--yes] [--no-push]
#   tools/release.sh current
#   tools/release.sh retry [X.Y.Z] [--dry-run] [--yes]
#
#   patch       the next version after the latest release tag: 1.1.0 → 1.1.1 (minor → 1.2.0, major → 2.0.0)
#   X.Y.Z       that version. Default: the version in manifest.json. If it differs, manifest.json is set to it and
#               committed ("Release X.Y.Z").
#   current     show the manifest version, the latest release and its state, commits since, and the next versions
#   retry       for a release whose GitHub side went wrong (a failed or stuck workflow run): pushes the tag again
#               (deleting it on GitHub first), which starts the workflow afresh. Default: the latest release tag.
#               Nothing is rebuilt or retagged.
#   --dry-run   run the checks, then say what would happen; change nothing, push nothing
#   --yes       don't ask before changing the version, tagging or pushing
#   --no-push   stop after tagging (to push later, run it again without --no-push)
#
# Needs docs/release-notes/VERSION.md (its text becomes the GitHub release notes) and a GitHub remote "origin"
# (tools/setup-repo.sh sets that up).
#   1. checks: a clean working tree, the release notes, theme.css built from src/ (tools/build.mjs), tools/check.mjs
#      (palettes in step with the plugin's, Style Settings, icons, shared values) and the tests
#   2. the version in manifest.json (only when VERSION differs)
#   3. an annotated tag VERSION on this commit
#   4. push the branch and the tag to origin
#   5. the GitHub release: pushing the tag starts GitHub Actions (.github/workflows/release.yml), which checks again
#      and makes the release with theme.css and manifest.json attached, the files Obsidian installs; this script
#      waits for it when the GitHub CLI (gh) is installed and signed in
# Safe to run again with the same version: steps already done (version set, tag on this commit) are skipped.
# If GitHub's side fails after the tag is pushed, use retry: running it again doesn't restart the workflow.
set -euo pipefail

cd "$(dirname "$0")/.."

DRY=0
YES=0
PUSH=1
VERSION=''
MODE=''
for a in "$@"; do
  case "$a" in
    --dry-run) DRY=1 ;;
    --yes | -y) YES=1 ;;
    --no-push) PUSH=0 ;;
    -h | --help) awk 'NR > 1 && /^#/ { sub(/^# ?/, ""); print; next } NR > 1 { exit }' "$0"; exit 0 ;;
    -*) echo "Unknown option: $a (see --help)" >&2; exit 2 ;;
    current | retry) [ -z "$MODE" ] || { echo "Give one of current or retry (see --help)" >&2; exit 2; }; MODE="$a" ;;
    *) VERSION="$a" ;;
  esac
done

[ -d .git ] || { echo "Stopped: not a git repo yet: run tools/setup-repo.sh first" >&2; exit 1; }

say() { printf '\n== %s\n' "$*"; }
fail() { printf '\nStopped: %s\n' "$*" >&2; exit 1; }
# run a command that changes something (shown, or only described with --dry-run)
run() {
  if [ "$DRY" = 1 ]; then printf '   would run: %s\n' "$*"; else printf '   + %s\n' "$*"; "$@"; fi
}
ask() {
  [ "$YES" = 1 ] || [ "$DRY" = 1 ] && return 0
  local r
  read -r -p "   $1 [y/N] " r
  [[ "$r" =~ ^[Yy] ]] || fail "not confirmed"
}

NAME="Neon Work theme"
CURRENT=$(node -p "require('./manifest.json').version")
BRANCH=$(git rev-parse --abbrev-ref HEAD)
REPO=$(git remote get-url origin 2>/dev/null | sed -E 's#(git@github.com:|https://github.com/)##; s#\.git$##' || true)

# the latest release tag (X.Y.Z, highest version), or nothing
latest_tag() { git tag -l | grep -E '^[0-9]+\.[0-9]+\.[0-9]+$' | sort -V | tail -1 || true; }
# the commit a tag points to on GitHub, nothing if it isn't there, or "?" if GitHub can't be reached
remote_tag() {
  local out
  out=$(git ls-remote --tags origin "refs/tags/$1" "refs/tags/$1^{}" 2>/dev/null) || { echo '?'; return 0; }
  { printf '%s\n' "$out" | grep '\^{}$' || printf '%s\n' "$out"; } | head -1 | cut -f1
}
have_gh() { command -v gh >/dev/null 2>&1 && gh auth status >/dev/null 2>&1; }
# the GitHub release for a tag: published, draft, none, or unknown (without a signed-in gh)
release_state() {
  have_gh || { echo unknown; return; }
  gh release view "$1" --json isDraft --jq 'if .isDraft then "draft" else "published" end' 2>/dev/null || echo none
}
LAST=$(latest_tag)

# ---- current: where things stand, then stop
if [ "$MODE" = current ]; then
  say "$NAME"
  echo "   manifest:        $CURRENT (branch $BRANCH)"
  if [ -z "$LAST" ]; then
    echo "   latest release:  none tagged yet"
    exit 0
  fi
  echo "   latest release:  $LAST, tagged $(git log -1 --format=%cs "$LAST") on $(git log --oneline -1 "$LAST")"
  r=$(remote_tag "$LAST")
  if [ "$r" = '?' ]; then echo "   on GitHub:       can't tell: GitHub can't be reached"
  elif [ -z "$r" ]; then echo "   on GitHub:       the tag isn't there yet: finish with tools/release.sh retry"
  elif [ "$r" != "$(git rev-list -n 1 "$LAST")" ]; then echo "   on GitHub:       the tag is on a different commit there"
  else
    case "$(release_state "$LAST")" in
      published) echo "   on GitHub:       released" ;;
      draft) echo "   on GitHub:       a draft, not yet published: publish it on https://github.com/$REPO/releases" ;;
      none) echo "   on GitHub:       tagged, but no release: tools/release.sh retry" ;;
      *) echo "   on GitHub:       tagged (sign in with \"gh auth login\" to see the release itself)" ;;
    esac
  fi
  echo "   since then:      $(git rev-list --count "$LAST"..HEAD) commit(s) on $BRANCH"
  IFS=. read -r MA MI PA <<<"$LAST"
  echo "   next:            patch $MA.$MI.$((PA + 1)), minor $MA.$((MI + 1)).0, major $((MA + 1)).0.0"
  for v in "$MA.$MI.$((PA + 1))" "$MA.$((MI + 1)).0"; do [ -f "docs/release-notes/$v.md" ] && echo "   release notes for $v are written"; done
  exit 0
fi

# ---- patch, minor, major: the next version after the latest release tag
case "$VERSION" in
  patch | minor | major)
    [ -n "$LAST" ] || fail "no release tag yet: give the first version, e.g. tools/release.sh 1.0.0"
    r=$(remote_tag "$LAST")
    [ "$r" != '?' ] || fail "GitHub can't be reached, so the latest release can't be checked"
    [ -n "$r" ] || fail "$LAST is tagged here but not on GitHub: finish it first with tools/release.sh retry"
    IFS=. read -r MA MI PA <<<"$LAST"
    case "$VERSION" in
      patch) VERSION="$MA.$MI.$((PA + 1))" ;;
      minor) VERSION="$MA.$((MI + 1)).0" ;;
      major) VERSION="$((MA + 1)).0.0" ;;
    esac
    ;;
esac

# the GitHub release (step 5, and all that retry does after the tag): GitHub Actions makes it; wait for it
wait_release() {
  say "GitHub release"
  if [ "$DRY" = 1 ]; then
    echo "   GitHub Actions would make the release from the tag"
  elif have_gh; then
    echo "   waiting for GitHub Actions to make the release (a minute or two)…"
    local state=''
    for _ in $(seq 1 36); do
      state=$(gh release view "$VERSION" --json isDraft --jq 'if .isDraft then "draft" else "published" end' 2>/dev/null || true)
      [ -n "$state" ] && break
      sleep 10
    done
    case "$state" in
      published) echo "   released: https://github.com/$REPO/releases/tag/$VERSION" ;;
      draft) echo "   it is a draft: publish it on https://github.com/$REPO/releases" ;;
      *) echo "   not there yet: check https://github.com/$REPO/actions, then tools/release.sh retry $VERSION if it failed" ;;
    esac
  else
    echo "   GitHub Actions is making the release now: https://github.com/$REPO/actions"
    echo "   If the run fails or stays queued: tools/release.sh retry $VERSION"
  fi
  say "Done: $NAME $VERSION"
}

# ---- retry: the GitHub side of a release that is already tagged
if [ "$MODE" = retry ]; then
  VERSION=${VERSION:-$LAST}
  [ -n "$VERSION" ] || fail "no release tag to retry"
  git rev-parse -q --verify "refs/tags/$VERSION" >/dev/null || fail "$VERSION isn't tagged here: release it with tools/release.sh $VERSION"
  say "Retry $NAME $VERSION$([ "$DRY" = 1 ] && echo ', dry run')"
  git remote get-url origin >/dev/null 2>&1 || fail "no GitHub remote"
  LOCAL=$(git rev-list -n 1 "$VERSION")
  REMOTE=$(remote_tag "$VERSION")
  [ "$REMOTE" != '?' ] || [ "$DRY" = 1 ] || fail "GitHub can't be reached"
  case "$(release_state "$VERSION")" in
    published) echo "   $NAME $VERSION is already released: nothing to retry"; exit 0 ;;
    draft) echo "   the release is there as a draft: publish it on https://github.com/$REPO/releases"; exit 0 ;;
    unknown)
      echo "   Without a signed-in GitHub CLI this can't see the release. Check https://github.com/$REPO/releases first:"
      echo "   if $VERSION is there already, there is nothing to retry."
      ;;
  esac
  # make sure the branch is up there, then push the tag afresh, which starts the workflow again
  if [ -n "$REMOTE" ]; then
    [ "$REMOTE" = "$LOCAL" ] || echo "   note: GitHub's $VERSION is on another commit; it will move to $(git log --oneline -1 "$LOCAL")"
    ask "Delete tag $VERSION on GitHub and push it again, to start the Release workflow afresh?"
    run git push origin "$BRANCH"
    run git push origin ":refs/tags/$VERSION"
  else
    ask "Push $BRANCH and tag $VERSION to GitHub?"
    run git push origin "$BRANCH"
  fi
  run git push origin "refs/tags/$VERSION"
  wait_release
  exit 0
fi

VERSION=${VERSION:-$CURRENT}
NOTES="docs/release-notes/$VERSION.md"

say "$NAME $VERSION (manifest: $CURRENT, branch: $BRANCH)$([ "$DRY" = 1 ] && echo ', dry run')"

# ---- 1. checks
say "Checks"
[[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || fail "'$VERSION' isn't a release version (X.Y.Z)"
[ "$BRANCH" != HEAD ] || fail "not on a branch"
[ -z "$(git status --porcelain)" ] || { git status --short | sed 's/^/   /'; fail "the working tree has changes: commit or stash them first"; }
[ -f "$NOTES" ] || fail "no release notes for $VERSION: write $NOTES first"
git remote get-url origin >/dev/null 2>&1 || fail "no GitHub remote: run tools/setup-repo.sh first"
if git rev-parse -q --verify "refs/tags/$VERSION" >/dev/null; then
  # a run that stopped after tagging can carry on; a tag on another commit means this version is out already
  TAGGED=$(git rev-list -n 1 "$VERSION")
  [ "$TAGGED" = "$(git rev-parse HEAD)" ] || fail "$VERSION is already tagged, on $(git log --oneline -1 "$TAGGED"): release the next one (tools/release.sh patch), or tools/release.sh retry if its GitHub side went wrong"
fi
if [ "$PUSH" = 1 ]; then git fetch -q origin || fail "can't reach origin (git fetch)"; fi
if git rev-parse -q --verify "refs/remotes/origin/$BRANCH" >/dev/null; then
  git merge-base --is-ancestor "origin/$BRANCH" HEAD || fail "origin/$BRANCH has commits this branch lacks: pull them in first"
fi
echo "   release notes: $NOTES"
node tools/build.mjs | sed 's/^/   /'
git diff --quiet theme.css || fail "theme.css was out of date with src/: it is rebuilt now; commit it and run again"
echo "   theme.css is built from src/"
# the theme's checks (palettes in step with the plugin's, Style Settings, icons, shared values) and its tests
node tools/check.mjs >"${TMPDIR:-/tmp}/nwt-release-check.txt" 2>&1 || { sed 's/^/   /' "${TMPDIR:-/tmp}/nwt-release-check.txt"; fail "tools/check.mjs found problems"; }
grep -E '^note:' "${TMPDIR:-/tmp}/nwt-release-check.txt" | sed 's/^/   /' || true
echo "   check passed"
node --test --test-reporter=tap test/*.test.mjs >"${TMPDIR:-/tmp}/nwt-release-tests.txt" 2>&1 || { grep -E '^not ok|^# (pass|fail)' "${TMPDIR:-/tmp}/nwt-release-tests.txt" || true; fail "tests failed (all output: ${TMPDIR:-/tmp}/nwt-release-tests.txt)"; }
grep -E '^# (pass|fail)' "${TMPDIR:-/tmp}/nwt-release-tests.txt" | sed 's/^/   /' || true

# ---- 2. the version
if [ "$CURRENT" != "$VERSION" ]; then
  say "Version $CURRENT → $VERSION"
  ask "Set the version to $VERSION and commit?"
  if [ "$DRY" = 1 ]; then
    echo "   would set manifest.json to $VERSION and commit \"Release $VERSION\""
  else
    node -e "const f='manifest.json',fs=require('fs'),m=JSON.parse(fs.readFileSync(f,'utf8'));m.version='$VERSION';fs.writeFileSync(f,JSON.stringify(m,null,2)+'\n')"
    run git add manifest.json
    run git commit -q -m "Release $VERSION"
  fi
fi

# ---- 3. the tag
say "Tag $VERSION"
if git rev-parse -q --verify "refs/tags/$VERSION" >/dev/null && [ "$(git rev-list -n 1 "$VERSION")" = "$(git rev-parse HEAD)" ]; then
  echo "   already on this commit"
else
  ask "Tag $(git log --oneline -1 HEAD) as $VERSION?"
  run git tag -a "$VERSION" -m "$NAME $VERSION"
fi

# ---- 4. push
if [ "$PUSH" = 0 ]; then
  say "Not pushed (--no-push). To finish: tools/release.sh $VERSION"
  exit 0
fi
say "Push"
ask "Push $BRANCH and tag $VERSION to origin?"
run git push origin "$BRANCH"
run git push origin "refs/tags/$VERSION"

# ---- 5. the GitHub release (made by GitHub Actions from the tag)
wait_release
