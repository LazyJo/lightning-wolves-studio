#!/bin/bash
# Vercel "Ignored Build Step" (vercel.json ignoreCommand): exit 0 skips the build,
# exit 1 builds it. On the Hobby plan every deployment counts against 10 GB, so
# only build what changes the site.

# 1. The old duplicate project lightning-wolves-studio-jc1w is wired to this repo
#    too, but nothing uses it: never build it.
case "$VERCEL_URL" in
  lightning-wolves-studio-jc1w-*) echo "Skip: old duplicate project (jc1w)"; exit 0 ;;
esac

# 2. Production always builds: a promote rebuilds the commit that is already
#    deployed, so "nothing changed since the last deploy" is exactly its case.
if [ "$VERCEL_ENV" = "production" ]; then echo "Build: production"; exit 1; fi

# 2b. Previews only for the one branch prod is promoted from. Other branches
#     (Claude session branches, old v1) used to build too and doubled the
#     storage. Their work reaches this branch before Jo tests it anyway.
if [ -n "$VERCEL_GIT_COMMIT_REF" ] && [ "$VERCEL_GIT_COMMIT_REF" != "claude/amazing-mccarthy-pvr6xv" ]; then
  echo "Skip: preview builds only run for claude/amazing-mccarthy-pvr6xv (this is $VERCEL_GIT_COMMIT_REF)"
  exit 0
fi

# 3. Commits that only touch notes, the database schema, or agent/design-tool
#    files (.claude/, .impeccable/) change nothing on the site. Compare with the last deployed commit; if that isn't known or not in
#    the clone, git fails and we build (the safe side).
BASE="${VERCEL_GIT_PREVIOUS_SHA:-HEAD^}"
# a redeploy of the same commit is asked for on purpose: build it
if [ "$(git rev-parse "$BASE" 2>/dev/null)" = "$(git rev-parse HEAD)" ]; then echo "Build: same commit, redeploy"; exit 1; fi
if git diff --quiet "$BASE" HEAD -- . ':(exclude)*.md' ':(exclude)*.sql' ':(exclude).claude/**' ':(exclude).impeccable/**' ':(exclude)media-uploads/**' ':(exclude)docs/**' ':(exclude)games/**' 2>/dev/null; then
  echo "Skip: only notes, schema or agent/design-tool files changed since $BASE"
  exit 0
fi

echo "Build"
exit 1
