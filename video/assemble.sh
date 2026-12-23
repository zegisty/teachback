#!/bin/bash
# Assemble TeachBack demo: real screenshots, slow zoom (video-shotcraft
# approach: real page captures, one idea per shot, hold to breathe),
# narration + burned-in captions. Output 1920x1080, ~63s (< 3 min limit).
set -euo pipefail
cd "$(dirname "$0")/.."
FONT=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf
mkdir -p video/segments

shot() { # file seconds caption out
  local frames=$(( $2 * 30 ))
  ffmpeg -y -v error -loop 1 -i "$1" -vf \
    "scale=2880:2000,zoompan=z='min(1+0.0006*on,1.10)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=1920x1080:fps=30,drawbox=x=0:y=ih-92:w=iw:h=92:color=black@0.72:t=fill,drawtext=fontfile=${FONT}:text='$3':fontsize=40:fontcolor=white:x=(w-text_w)/2:y=h-68" \
    -t "$2" -c:v libx264 -pix_fmt yuv420p -r 30 "$4"
}

shot screenshots/1-home.png        10 "You don't know it until you can teach it"        video/segments/1.mp4
shot screenshots/0-workspace.png   14 "Paste your notes. Teach it back in your own words" video/segments/2.mp4
shot screenshots/2-gap-report.png  18 "Your gaps scored — covered vs skipped" video/segments/3.mp4
shot screenshots/3-questions.png   12 "Socratic questions built from your gaps"          video/segments/4.mp4
shot screenshots/4-scaffold.png     9 "Rewrite scaffold + attempts history. Offline first" video/segments/5.mp4

printf "file 'segments/1.mp4'\nfile 'segments/2.mp4'\nfile 'segments/3.mp4'\nfile 'segments/4.mp4'\nfile 'segments/5.mp4'\n" > video/concat.txt
ffmpeg -y -v error -f concat -safe 0 -i video/concat.txt -i video/narration.mp3 \
  -c:v copy -c:a aac -b:a 160k -shortest -movflags +faststart video/teachback-demo.mp4
ffprobe -v error -show_entries format=duration,size -of default=noprint_wrappers=1 video/teachback-demo.mp4
