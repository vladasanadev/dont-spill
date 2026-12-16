#!/usr/bin/env bash
set -euo pipefail

project_dir="$(cd "$(dirname "$0")/.." && pwd)"
cd "$project_dir"
npm run build

# Stage only the static output, in an independent checkout. A normal push
# rejects concurrent changes to the publishing branch.
stage_dir="$(mktemp -d)"
trap 'rm -rf "$stage_dir"' EXIT
remote_url="$(git remote get-url origin)"
existing="$(git ls-remote --heads "$remote_url" refs/heads/gh-pages)"
git -C "$stage_dir" init --quiet --initial-branch=gh-pages
git -C "$stage_dir" remote add origin "$remote_url"
if [[ -n "$existing" ]]; then
  git -C "$stage_dir" fetch --quiet --depth=1 origin refs/heads/gh-pages
  git -C "$stage_dir" reset --quiet --hard FETCH_HEAD
fi
rsync -a --delete --exclude='/.git/' --exclude='/.DS_Store' "$project_dir/dist/" "$stage_dir/"
touch "$stage_dir/.nojekyll"
git -C "$stage_dir" add --all
if ! git -C "$stage_dir" diff --cached --quiet; then
  git -C "$stage_dir" -c user.name="$(git config user.name)" -c user.email="$(git config user.email)" \
    commit --quiet -m "Publish Spill the water"
  git -C "$stage_dir" push origin HEAD:refs/heads/gh-pages
fi
