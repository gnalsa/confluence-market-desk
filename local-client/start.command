#!/bin/zsh
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null; then
 echo 'Install Node.js 22 or later from https://nodejs.org/ first.'
 exit 1
fi
exec node app.mjs
