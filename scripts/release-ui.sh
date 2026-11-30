#!/usr/bin/env bash
# Release @integrata/ui: build, test, split packages/ui onto its own commit and tag it ui-v<version>.
set -euo pipefail
cd "$(dirname "$0")/../packages/ui"
npm ci && npm run typecheck && npm test && npm run build
VERSION=$(node -p "require('./package.json').version")
cd ../..
git diff --quiet -- packages/ui/dist || { echo "dist changed after build — commit it first"; exit 1; }
SHA=$(git subtree split --prefix packages/ui)
git tag "ui-v$VERSION" "$SHA"
echo "Tagged ui-v$VERSION at $SHA — push with: git push origin ui-v$VERSION"
