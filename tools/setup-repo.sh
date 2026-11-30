#!/usr/bin/env bash
# One-off: put this theme on GitHub. ./tools/setup-repo.sh
#   1. checks git and the GitHub CLI (gh, signed in: gh auth login)
#   2. creates the public repo 27escape/neon-work-theme with its description and topics (skipped if it exists)
#   3. adds it as origin and pushes main
# Then: ./tools/release.sh 1.0.0, and submit the theme at community.obsidian.md.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
fail() { printf '\nStopped: %s\n' "$*" >&2; exit 1; }
REPO="${1:-27escape/neon-work-theme}"
DESC="Obsidian theme with nine contrast-checked palettes in light and dark, Loose to Minimal layouts, alternative checkbox icons and speech bubbles. Matches the Neon Work plugin's dashboard, and works without it."
TOPICS="obsidian,obsidian-theme,obsidian-md,theme,css,style-settings"

command -v gh >/dev/null || fail "the GitHub CLI isn't installed: https://cli.github.com (on WSL: sudo apt install gh)"
gh auth status >/dev/null 2>&1 || fail "the GitHub CLI isn't signed in: gh auth login"
[ -z "$(git status --porcelain)" ] || { git status --short; fail "the working tree has changes: commit them first"; }
BRANCH="$(git rev-parse --abbrev-ref HEAD)"
[ "$BRANCH" = main ] || fail "on branch $BRANCH: the theme publishes from main"

echo "== GitHub repo $REPO"
if gh repo view "$REPO" >/dev/null 2>&1; then
  echo "   already there"
else
  gh repo create "$REPO" --public --description "$DESC" --disable-wiki
  echo "   created"
fi
gh repo edit "$REPO" --description "$DESC" --add-topic "$TOPICS" >/dev/null

echo "== origin"
URL="https://github.com/$REPO.git"
if git remote get-url origin >/dev/null 2>&1; then
  # https or ssh: either is fine, as long as it is this repo
  CUR="$(git remote get-url origin)"
  case "$CUR" in
    "https://github.com/$REPO" | "https://github.com/$REPO.git" | "git@github.com:$REPO" | "git@github.com:$REPO.git") echo "   already set: $CUR" ;;
    *) fail "origin is $CUR, not $REPO" ;;
  esac
else
  git remote add origin "$URL"
  echo "   $URL"
fi

echo "== push main"
# a repo made on github.com can start with its own commit (a LICENSE or README): merge it in, keeping our files
git fetch -q origin
if git rev-parse -q --verify origin/main >/dev/null && ! git merge-base --is-ancestor origin/main HEAD; then
  echo "   GitHub has commits we don't: merging them, keeping our versions of any file in both"
  git merge -q --allow-unrelated-histories -X ours origin/main -m "Merge GitHub's initial commit (our files are kept)"
fi
git push -u origin main
echo "== Done: https://github.com/$REPO"
echo "   Next: ./tools/release.sh 1.0.0, then submit at https://community.obsidian.md"
