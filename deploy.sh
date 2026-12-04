#!/usr/bin/env sh
# Build and publish dist/ to the gh-pages branch (GitHub Pages source).
set -e
npm run build
cd dist
touch .nojekyll
git init -q -b gh-pages
git config user.name "$(git -C .. config user.name)"
git config user.email "$(git -C .. config user.email)"
git add -A
git commit -q -m "Deploy $(date -u +%Y-%m-%dT%H:%MZ)"
git -c credential.helper= -c credential.helper="!gh auth git-credential" push -q -f "$(git -C .. remote get-url origin)" gh-pages
rm -rf .git
