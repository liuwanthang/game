#!/bin/bash
# Sinh lại toàn bộ màn, chạy song song 2 tiến trình: ./tools/runall.sh  (FROM=19 để bắt đầu từ màn 19)
# Màn đã có trong tools/out sẽ được bỏ qua; xoá file L<n>.json để sinh lại màn đó.
cd "$(dirname "$0")/.."
mkdir -p tools/logs
(for n in $(seq ${FROM:-1} 2 60); do TMS=${TMS:-150000} node tools/gen.mjs $n; done > tools/logs/w1.log 2>&1) &
(for n in $(seq $((${FROM:-1}+1)) 2 60); do TMS=${TMS:-150000} node tools/gen.mjs $n; done > tools/logs/w2.log 2>&1) &
wait
