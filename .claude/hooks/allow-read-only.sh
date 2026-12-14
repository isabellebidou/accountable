#!/bin/bash
# PreToolUse hook for the reviewer subagent: allow only one read-only git or grep command.
# Exit 2 blocks the call and shows stderr to the agent.
input=$(cat)

block() {
  echo "Blocked: only one of git diff, log, show, status, blame, ls-files, merge-base," \
    "branch --show-current or grep, with no pipes, redirects, chaining, variables or" \
    "parentheses. Use the Grep and Read tools to search and read files." >&2
  exit 2
}

# If the input cannot be read, block rather than let the call through.
command=$(jq -er '.tool_input.command' <<<"$input") || block

# Characters that could run a second command or write a file, even inside quotes.
unsafe='[;&|<>()`$]'
[[ $command =~ $unsafe || $command == *$'\n'* ]] && block

# Drop quotes and backslashes, as the shell would, so that they cannot hide an option.
plain=${command//[\"\'\\]/}

# git's --output writes a file (git also accepts it shortened), and braces can build options.
braces='\{[^}]*(,|\.\.)'
[[ $plain == *--ou* || $plain =~ $braces ]] && block

allowed='^(git (--no-pager )?(diff|log|show|status|blame|ls-files|merge-base)|git branch --show-current$|grep)( |$)'
[[ $command =~ $allowed ]] || block
exit 0
