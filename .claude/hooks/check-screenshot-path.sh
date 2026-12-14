#!/bin/bash
# PreToolUse hook for the ui-check subagent: screenshots go in .playwright-mcp/ only.
# Exit 2 blocks the call and shows stderr to the agent.
input=$(cat)

block() {
  echo "Blocked: pass a filename such as .playwright-mcp/deals-dark.png. Screenshots go" \
    "directly in .playwright-mcp/, named with letters, numbers, - and _." >&2
  exit 2
}

# A missing filename, or input that cannot be read, is blocked too.
filename=$(jq -er '.tool_input.filename' <<<"$input") || block

allowed='^\.playwright-mcp/[A-Za-z0-9_-]+\.(png|jpeg|jpg)$'
[[ $filename =~ $allowed ]] || block
exit 0
