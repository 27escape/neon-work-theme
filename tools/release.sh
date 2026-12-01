#!/usr/bin/env bash
# Release the Neon Work theme: ./tools/release.sh 1.0.0   (--dry-run: the checks only, nothing changed)
#   1. checks: a clean working tree, release notes for the version, theme.css built from src/
#   2. the version in manifest.json (committed when it changes)
#   3. an annotated tag on this commit, then push the branch and the tag
# Pushing the tag starts GitHub Actions (.github/workflows/release.yml), which checks again and makes the GitHub
# release with theme.css and manifest.json attached: the files Obsidian installs.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
fail() { printf '\nStopped: %s\n' "$*" >&2; exit 1; }
VERSION=""
DRY=0
for a in "$@"; do
  case "$a" in
    --dry-run) DRY=1 ;;
    -*) fail "unknown option $a (only --dry-run)" ;;
    *) VERSION="$a" ;;
  esac
done
[[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || fail "give the version as x.y.z, e.g. ./tools/release.sh 1.0.0"
BRANCH="$(git rev-parse --abbrev-ref HEAD)"
echo "== Neon Work theme $VERSION (branch: $BRANCH)$([ "$DRY" = 1 ] && echo ', dry run')"
[ -z "$(git status --porcelain)" ] || { git status --short; fail "the working tree has changes: commit them first"; }
[ -f "docs/release-notes/$VERSION.md" ] || fail "no release notes: write docs/release-notes/$VERSION.md first"
node tools/build.mjs
git diff --quiet theme.css || fail "theme.css was out of date with src/: it is rebuilt now, commit it and run again"
CURRENT="$(node -p "require('./manifest.json').version")"
if [ "$DRY" = 1 ]; then
  echo "   checks passed: clean tree, release notes, theme.css up to date"
  echo "   would set manifest.json $CURRENT -> $VERSION, commit \"Release $VERSION\", tag $VERSION and push $BRANCH and the tag"
  exit 0
fi
if [ "$CURRENT" != "$VERSION" ]; then
  node -e "const f='manifest.json',fs=require('fs'),m=JSON.parse(fs.readFileSync(f,'utf8'));m.version='$VERSION';fs.writeFileSync(f,JSON.stringify(m,null,2)+'\n')"
  git add manifest.json
  git commit -q -m "Release $VERSION"
  echo "   manifest.json: $CURRENT -> $VERSION"
fi
if git rev-parse -q --verify "refs/tags/$VERSION" >/dev/null; then
  [ "$(git rev-list -n1 "$VERSION")" = "$(git rev-parse HEAD)" ] || fail "tag $VERSION already exists on another commit"
else
  git tag -a "$VERSION" -m "Neon Work theme $VERSION"
fi
git push origin "$BRANCH"
git push origin "$VERSION"
echo "== Done: GitHub Actions is making the release (https://github.com/27escape/neon-work-theme/actions)"
