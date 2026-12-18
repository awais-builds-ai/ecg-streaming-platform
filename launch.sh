#!/bin/sh
set -eu
cd "$(dirname "$0")"
if [ -x .runtime/bin/crossbar ]; then
    PATH="$PWD/.runtime/bin:$PATH"
fi
export PATH PYTHONUNBUFFERED=1 MPLCONFIGDIR="$PWD/.crossbar/matplotlib"
mkdir -p .crossbar
cp router.json .crossbar/config.json
if [ ! -d data/ecg ]; then
    python3 generate_demo.py
fi
exec crossbar start --cbdir .crossbar
