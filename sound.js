// Optional synthesized soundscape. The first click creates the audio graph.
const ambience = (() => {
  let ctx, master, timer, index = 0, enabled = false;
  const notes = [0,7,12,9,4,2,7,14,16,9,7,4,2,0,7,9];
  function pluck(key,level) {
    const autumn = document.documentElement.dataset.season==='autumn';
    const hz=(autumn?146.832:174.614)*Math.pow(2,key/12);
    const now=ctx.currentTime;
    [1,2.001,3.004,4.003].forEach((ratio,k)=>{
      const oscillator=ctx.createOscillator();
      const volume=ctx.createGain();
      oscillator.frequency.value=hz*ratio;
      const length=4/(k+1);
      volume.gain.setValueAtTime(.00001,now);
      volume.gain.exponentialRampToValueAtTime(level/(k+1)**2,now+.025);
      volume.gain.exponentialRampToValueAtTime(.00001,now+length);
      oscillator.connect(volume).connect(master);
      oscillator.start(now);
      oscillator.stop(now+length+.1);
    });
  }
  function phrase() {
    if (!enabled || document.hidden) return;
    pluck(notes[index++ % notes.length],.15);
    timer=setTimeout(phrase,[1850,1250,2500,3600,1160,2370][index%6]);
  }
  function sync() {
    clearTimeout(timer);
    if (enabled && !document.hidden) {
      ctx.resume().then(()=>{if (enabled && !document.hidden) phrase();});
    } else ctx?.suspend();
  }
  document.addEventListener('visibilitychange',sync);
  return {
    async toggle() {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        master = ctx.createGain();
        master.gain.value=.65;
        master.connect(ctx.destination);
        const echo=ctx.createDelay();
        echo.delayTime.value=.38;
        const decay=ctx.createGain();
        decay.gain.value=.21;
        master.connect(echo).connect(decay).connect(echo);
        decay.connect(ctx.destination);
      }
      if (enabled) {
        enabled=false;
        clearTimeout(timer);
        await ctx.suspend();
      } else {
        await ctx.resume();
        enabled=true;
        phrase();
      }
      return enabled;
    },
    accent(position=.35) {
      if (enabled && !document.hidden) pluck([7,9,12,14,16,19,21][Math.min(6,Math.floor(position*7))],.12);
    }
  };
})();
