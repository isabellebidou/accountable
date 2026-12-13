#!/bin/bash
# PreToolUse hook: block edits to .env. Exit 2 blocks the call and shows stderr to the agent.
input=$(cat)

block() {
  echo "Blocked: .env holds secrets and must not be edited by the agent. Ask the user to change it." >&2
  exit 2
}

# If the input cannot be read, block rather than let the call through.
tool=$(jq -er '.tool_name' <<<"$input") || block
path=$(jq -r '.tool_input.file_path // .tool_input.notebook_path // ""' <<<"$input") || block
command=$(jq -r '.tool_input.command // ""' <<<"$input") || block

# Case-insensitive, because macOS treats .ENV and .env as the same file.
shopt -s nocasematch

if [[ $tool == Bash ]]; then
  # A shell command cannot be reliably classed as read or write, so any mention of .env is blocked.
  # .env.example and process.env do not match.
  pattern='(^|[^a-z0-9_-])\.env($|[^a-z0-9_.-])'
  [[ $command =~ $pattern ]] && block
else
  [[ ${path##*/} == .env ]] && block
fi
exit 0
