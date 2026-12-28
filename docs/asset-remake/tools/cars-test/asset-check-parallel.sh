#!/bin/zsh
# the asset check for several types, one process each, at most 3 at a time, short output
printf '%s\n' "$@" | xargs -P 3 -I{} sh -c 'node tools/asset-check/run.mjs --jobs 1 --type {} 2>&1 | grep "^FAIL\|^ok" | cut -c1-210'
