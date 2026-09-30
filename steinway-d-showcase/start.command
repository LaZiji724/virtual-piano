#!/bin/zsh
cd "${0:A:h}" || exit 1
if ! command -v node >/dev/null; then
  for candidate in /opt/homebrew/bin /usr/local/bin; do
    if [[ -x "$candidate/node" ]]; then export PATH="$candidate:$PATH"; break; fi
  done
fi
if ! command -v node >/dev/null; then
  print '需要 Node.js。也可以直接双击 index.html 打开展示。'
  read 'reply?按回车关闭…'
  exit 1
fi
node tools/serve.mjs --open
