#!/bin/zsh
set -eu
cd -- "${0:A:h}"
page="$PWD/index.html"
print '正在启动《穹尽驰光》…'
if /usr/bin/open "$page" 2>/dev/null; then
  exit 0
fi
for browser in "Safari" "Google Chrome" "Microsoft Edge" "Firefox"; do
  if /usr/bin/open -a "$browser" "$page" 2>/dev/null; then
    exit 0
  fi
done
print -u2 "无法自动打开浏览器。请在浏览器中打开：$page"
exit 1
