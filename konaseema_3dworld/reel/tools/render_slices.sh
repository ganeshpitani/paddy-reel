#!/bin/bash
# render the film in fresh-Chrome slices (robust on a low-RAM machine), then concat + mux the full voice
cd "$(dirname "$0")/.."
B=(0 15 30 45 60 75 89.67)
for i in 0 1 2 3 4 5; do
  out="renders/slice_$i.mp4"
  [ -s "$out" ] && ffprobe -v error "$out" >/dev/null 2>&1 && { echo "slice $i exists"; continue; }
  echo "slice $i: ${B[$i]} -> ${B[$((i+1))]}"
  node tools/capture.mjs video "$out" "${B[$i]}" "${B[$((i+1))]}" | tr '\r' '\n' | tail -1
done
printf "file 'slice_%d.mp4'\n" 0 1 2 3 4 5 > renders/slices.txt
ffmpeg -v error -y -f concat -safe 0 -i renders/slices.txt -i data/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart renders/Tholakari_Dalwa_Konaseema_v5_3DWorld.mp4 && echo "FINAL OK"
