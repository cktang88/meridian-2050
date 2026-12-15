---
name: night-walk-release
description: Build and verify the standalone Night Walk files or publish an authorized update under /night-street/ while preserving the Meridian GitHub Pages root.
---

# Package and publish Night Walk

From the repository root check `git status -sb`, the intended remote and the source revision. For workflow-only changes, push the selected source files on the project branch and verify the remote SHA. Only perform the Pages sequence when publishing the site is in scope.

For an interactive release, build and run the review checks from `night/`. Verify both root JPEGs and `night/review/` are present. The standalone builder embeds the JS and comparison references. Inspect `dist/Night-Walk.html`, `dist/Compare.html` and `dist/Angles.jpg`. The comparison page uses checked-in review images. Refresh them deliberately if they need to show the new build.

For the Meridian repository the source branch is `night-street`. The deployed path is `night-street/` on the separate `gh-pages` branch. The main application shares this branch. From the repository root, after committing and pushing the intended source revision, stage the deployment in an independent worktree.

```sh
set -eu
sha=$(git rev-parse --short HEAD)
git fetch origin refs/heads/gh-pages:refs/remotes/origin/gh-pages
deploy=$(mktemp -d)
git worktree add --detach "$deploy" origin/gh-pages
mkdir -p "$deploy/night-street"
cp -R night/dist/. "$deploy/night-street/"
git -C "$deploy" add -- night-street
git -C "$deploy" diff --cached --stat
git -C "$deploy" diff --cached --exit-code -- . ':!night-street'
```

Inspect the staged files. Retain earlier hashed JS bundles for clients with cached HTML. If there are changes to publish, continue in the same shell.

```sh
git -C "$deploy" commit -m "Publish Night Walk from $sha"
git -C "$deploy" push origin HEAD:refs/heads/gh-pages
git -C "$deploy" rev-parse HEAD
gh api repos/cktang88/meridian-2050/pages/builds/latest --jq '[.status,.commit,.error]'
```

If another publisher moved the branch, restage from the new tip. Avoid force pushes. Wait until the Pages build for the deployed commit has succeeded. Verify the live files and the unchanged root in that shell.

```sh
base=https://cktang88.github.io/meridian-2050
check=$(mktemp -d)
for path in night/dist/index.html night/dist/assets/index-*.js night/dist/Night-Walk.html; do
  file=${path#night/dist/}
  curl -fsSL "$base/night-street/$file?v=$sha" -o "$check/download"
  cmp "$check/download" "$path"
done
curl -fsSL "$base/?v=$sha" -o "$check/root"
cmp "$check/root" "$deploy/index.html"
git worktree remove "$deploy"
```

Report the source SHA, Pages SHA, checked URL and any discrepancy. The root check assumes no concurrent root update.
