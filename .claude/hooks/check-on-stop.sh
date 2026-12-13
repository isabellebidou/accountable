#!/bin/bash
# Stop hook: run the quick checks and send a failure back to the agent, once.
input=$(cat)

# True when the agent is already continuing because of this hook: let it stop.
[[ $(jq -r '.stop_hook_active' <<<"$input") == true ]] && exit 0

cd "$CLAUDE_PROJECT_DIR" || exit 0
if ! output=$(npm run check:quick 2>&1); then
  {
    echo "npm run check:quick failed. Fix the problems below."
    tail -n 80 <<<"$output"
  } >&2
  exit 2
fi
