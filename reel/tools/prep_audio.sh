#!/usr/bin/env bash
# Prepare the user's voiceover for a reel. Run from the project folder (the one with index.html):
#   bash tools/prep_audio.sh "/path/to/voice.wav"
# Writes:
#   work/voice48.wav  48 kHz stereo master (what the film uses)
#   work/v16.raw      16 kHz mono s16le (what tools/transcribe.py reads)
#   data/mix.wav      the soundtrack capture.mjs muxes into the MP4 (voice, loudness-normalised to -14 LUFS)
set -euo pipefail
IN="${1:?usage: bash tools/prep_audio.sh voice.wav}"
mkdir -p work data
ffmpeg -v error -y -i "$IN" -ar 48000 -ac 2 work/voice48.wav
ffmpeg -v error -y -i "$IN" -ar 16000 -ac 1 -f s16le work/v16.raw
ffmpeg -v error -y -i work/voice48.wav -af "loudnorm=I=-14:TP=-1.5:LRA=11" -ar 48000 -ac 2 data/mix.wav
ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 data/mix.wav | awk '{printf "duration %.2f s -> put this in work/segments.txt as DUR\n", $1}'
