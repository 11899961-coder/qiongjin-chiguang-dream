"use strict";

window.dreamMusic = (() => {
  const media=document.createElement("audio");
  media.src="dream-recording.mp3";
  media.preload="auto";
  media.volume=.36;
  let failed=false;
  let wasPlaying=false;

  return {
    position() { return !failed && !media.error ? media.currentTime : null; },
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
    update(playing,muted,inDream,rate=1,volume=1) {
      media.muted = muted;
      media.volume=.36*volume;
      const playbackRate=Math.max(.25,Math.min(4,rate));
      if(media.playbackRate!==playbackRate) media.playbackRate=playbackRate;
      if(!inDream) {
        if(wasPlaying) media.pause();
        wasPlaying = false;
        if(media.currentTime>0) media.currentTime = 0;
        failed = false;
        return false;
      }
      if(playing && !wasPlaying && !failed) {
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
