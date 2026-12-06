#!/usr/bin/env bash
# 换装动作册 · 本地图形入口启动器
# 用法：./tools/start.sh [端口]   （默认 8123）
# 也可以直接用浏览器打开项目根目录的 index.html（数据已内嵌，支持 file://）。
set -euo pipefail
cd "$(dirname "$0")/.."
PORT="${1:-8123}"
echo "换装动作册已启动： http://127.0.0.1:${PORT}/index.html"
echo "按 Ctrl+C 停止。"
exec python3 -m http.server "${PORT}" --bind 127.0.0.1
