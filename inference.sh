#!/usr/bin/env bash
set -euo pipefail
dir="$RUNNER_TEMP/howtheystar"
mkdir -p "$dir"
cd "$dir"
curl --retry 3 -fsSL --max-time 240 https://github.com/ggml-org/llama.cpp/releases/download/b7480/llama-b7480-bin-ubuntu-x64.tar.gz -o engine.tgz
echo '248cd4a07a62c6e569307e513ba8acc06ddab6563de95dbb033c871dafa70fa3  engine.tgz' | sha256sum -c -
tar xzf engine.tgz
if [[ ! -f qwen.gguf ]]; then
  curl --retry 2 -fsSL --max-time 480 https://huggingface.co/Qwen/Qwen3-1.7B-GGUF/resolve/90862c4b9d2787eaed51d12237eafdfe7c5f6077/Qwen3-1.7B-Q8_0.gguf -o model.tmp
  mv model.tmp qwen.gguf
fi
if ! echo '061b54daade076b5d3362dac252678d17da8c68f07560be70818cace6590cb1a  qwen.gguf' | sha256sum -c -; then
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
