"use strict";

window.dreamMusic = (() => {
  const media=document.createElement("audio");
  media.src="dream-recording.mp3";
  media.preload="auto";
  media.volume=.36;
  let failed=false;
  let wasPlaying=false;
  let lastTime=0, lastAdvance=0;

  return {
    position() {
      if(failed || media.error) return null;
      return media.ended ? media.duration : media.currentTime;
    },
    duration() { return !failed && !media.error ? media.duration : null; },
    pause() {
      media.pause();
      wasPlaying=false;
    },
    rewind() {
      media.pause();
      if(media.currentTime>0) media.currentTime=0;
      media.playbackRate=1;
      wasPlaying=failed=false;
    },
    update(playing,muted,inDream,volume=1) {
      media.muted = muted;
      media.volume=.36*volume;
      if(!inDream) {
        if(wasPlaying) media.pause();
        wasPlaying = false;
        if(media.currentTime>0) media.currentTime = 0;
        failed = false;
        return false;
      }
      // Fall back to the simulation clock if a broken stream never advances.
      if(playing && !failed && !media.ended) {
        if(!wasPlaying || media.currentTime!==lastTime) {
          lastTime=media.currentTime;
          lastAdvance=performance.now();
        } else if(performance.now()-lastAdvance>8000) {
          failed=true;
          media.pause();
        }
      }
      if(playing && !wasPlaying && !failed && !media.ended) {
        media.play().catch(() => {
          if(!wasPlaying) return;
          failed = true;
        });
      } else if(!playing && wasPlaying) {
        media.pause();
      }
      wasPlaying = playing;
      return !failed && !media.error;
    }
  };
})();
