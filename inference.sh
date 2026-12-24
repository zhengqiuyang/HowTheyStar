#!/usr/bin/env bash
set -euo pipefail
dir="$RUNNER_TEMP/howtheystar"
mkdir -p "$dir"
cd "$dir"
curl --retry 3 -fsSL --max-time 240 https://github.com/ggml-org/llama.cpp/releases/download/b7480/llama-b7480-bin-ubuntu-x64.tar.gz -o engine.tgz
echo '248cd4a07a62c6e569307e513ba8acc06ddab6563de95dbb033c871dafa70fa3  engine.tgz' | sha256sum -c -
tar xzf engine.tgz
if [[ ! -f qwen.gguf ]]; then
  curl --retry 2 -fsSL --max-time 480 https://huggingface.co/Qwen/Qwen3-4B-GGUF/resolve/bc640142c66e1fdd12af0bd68f40445458f3869b/Qwen3-4B-Q4_K_M.gguf -o model.tmp
  mv model.tmp qwen.gguf
fi
if ! echo '7485fe6f11af29433bc51cab58009521f205840f5b4ae3a32fa7f92e8534fdf5  qwen.gguf' | sha256sum -c -; then
  exit 1
fi
bin=$(find . -name llama-server -type f -print -quit)
LD_LIBRARY_PATH="$(dirname "$bin")" "$bin" -m qwen.gguf --host 127.0.0.1 --port 8091 -c 4096 -t 4 -np 1 --jinja >server.log 2>&1 &
pid=$!
for i in {1..90}; do
  if curl -fs http://127.0.0.1:8091/health; then
    echo "LOCAL_AI=1" >> "$GITHUB_ENV"
    exit 0
  fi
  kill -0 "$pid" || break
  sleep 1
done
tail -20 server.log
exit 1
