ffmpeg -y -hide_banner -loglevel error -loop 1 -i 01_empty.png -t 19.92 -vf "scale=2112:1188,crop=1920:1080:x='(in_w-out_w)*t/19.92':y='0',fps=25,format=yuv420p,fade=t=in:st=0:d=0.5" -c:v libx264 -preset veryfast -crf 20 -threads 2 seg00.mp4
ffmpeg -y -hide_banner -loglevel error -loop 1 -i 02_series.png -t 17.43 -vf "scale=2112:1188,crop=1920:1080:x='(in_w-out_w)*(1-t/17.43)':y='0',fps=25,format=yuv420p" -c:v libx264 -preset veryfast -crf 20 -threads 2 seg01.mp4
ffmpeg -y -hide_banner -loglevel error -loop 1 -i 03_burned.png -t 11.13 -vf "scale=2112:1188,crop=1920:1080:x='(in_w-out_w)*t/11.13':y='0',fps=25,format=yuv420p" -c:v libx264 -preset veryfast -crf 20 -threads 2 seg02.mp4
ffmpeg -y -hide_banner -loglevel error -loop 1 -i 04_picks.png -t 15.07 -vf "scale=2112:1188,crop=1920:1080:x='(in_w-out_w)*(1-t/15.07)':y='0',fps=25,format=yuv420p" -c:v libx264 -preset veryfast -crf 20 -threads 2 seg03.mp4
ffmpeg -y -hide_banner -loglevel error -loop 1 -i 05_bans.png -t 9.83 -vf "scale=2112:1188,crop=1920:1080:x='(in_w-out_w)*t/9.83':y='0',fps=25,format=yuv420p" -c:v libx264 -preset veryfast -crf 20 -threads 2 seg04.mp4
ffmpeg -y -hide_banner -loglevel error -loop 1 -i 06_insights.png -t 9.81 -vf "scale=2112:1188,crop=1920:1080:x='(in_w-out_w)*(1-t/9.81)':y='0',fps=25,format=yuv420p" -c:v libx264 -preset veryfast -crf 20 -threads 2 seg05.mp4
ffmpeg -y -hide_banner -loglevel error -loop 1 -i 07_prep.png -t 13.55 -vf "scale=2112:1188,crop=1920:1080:x='(in_w-out_w)*t/13.55':y='0',fps=25,format=yuv420p" -c:v libx264 -preset veryfast -crf 20 -threads 2 seg06.mp4
ffmpeg -y -hide_banner -loglevel error -loop 1 -i 08_grid.png -t 12.04 -vf "scale=2112:1188,crop=1920:1080:x='(in_w-out_w)*(1-t/12.04)':y='0',fps=25,format=yuv420p" -c:v libx264 -preset veryfast -crf 20 -threads 2 seg07.mp4
ffmpeg -y -hide_banner -loglevel error -loop 1 -i 09_method.png -t 9.1 -vf "scale=2112:1188,crop=1920:1080:x='(in_w-out_w)*t/9.1':y='0',fps=25,format=yuv420p" -c:v libx264 -preset veryfast -crf 20 -threads 2 seg08.mp4
ffmpeg -y -hide_banner -loglevel error -loop 1 -i 10_end.png -t 4.5 -vf "fps=25,format=yuv420p,fade=t=in:st=0:d=0.4,fade=t=out:st=3.9:d=0.6" -c:v libx264 -preset veryfast -crf 20 -threads 2 seg09.mp4
for f in seg0*.mp4; do echo "file '$f'"; done > list.txt
ffmpeg -y -hide_banner -loglevel error -f concat -safe 0 -i list.txt -c copy body.mp4
ffmpeg -y -hide_banner -loglevel error -i body.mp4 -i vo.wav -af 'apad=pad_dur=4.6' -c:v copy -c:a aac -b:a 160k -movflags +faststart -shortest draft-war-room-demo.mp4
