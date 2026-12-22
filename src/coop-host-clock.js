// The worker is only a clock; the host page still owns and validates all factory state.
export function makeBackgroundHostClock(step) {
  let worker, timer, active=false, last=0;
  function fallback() {
    if (active) timer=setTimeout(run,50);
  }
  function run() {
    if (!active) return;
    const now=performance.now(), elapsed=(now-last)/1000;
    last=now;
    // Do not fast-forward many seconds or replay a backlog after Chrome suspended a tab.
    const dt=Math.max(0,Math.min(elapsed,elapsed>.35 ? .05 : .15));
    try { step(dt,now); }
    finally {
      if (active) {
        if (worker) worker.postMessage('next');
        else fallback();
      }
    }
  }
  return {
    get active(){ return active; },
    setActive(on) {
      if (on===active) return;
      active=on;
      if (!on) {
        worker?.terminate(); worker=null;
        clearTimeout(timer);
        return;
      }
      last=performance.now();
      if (typeof Worker==='function') try {
        const source=new Worker(new URL('./coop-host-clock.worker.js',import.meta.url),{type:'module',name:'potato-coop-host-clock'});
        worker=source;
        source.onmessage=({data})=>{ if (worker===source && data==='tick') run(); };
        source.onerror=()=>{
          if (worker!==source) return;
          source.terminate(); worker=null;fallback();
        };
        source.postMessage('next');
        return;
      } catch {
        worker?.terminate(); worker=null;
      }
      fallback();
    },
  };
}
