// Samma materialprov används i lokalen och i kontorets butik.
import { ctex } from './engine.js';

export function flooringTexture(level) {
  const size=512;
  return ctex(size,size,(c,w,h)=>{
    const epoxy=level===2;
    // En sammanhängande matta av epoxi, eller varma terrazzo-plattor med tunna fogar.
    c.fillStyle=epoxy?'#53695d':'#b39676';c.fillRect(0,0,w,h);
    const tones=epoxy?['#647c6c','#435b53','#809485']:['#967b60','#c7aa8d','#d5ba95','#806d5d'];
    let seed=63871;
    const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    if(!epoxy){
      const step=w/4, t=['#b99b78','#ae9273','#b39676','#bca182','#aa9073'];
      for(let y=0;y<4;y++)for(let x=0;x<4;x++){
        c.fillStyle=t[(x*3+y*2)%t.length];c.fillRect(x*step,y*step,step,step);
      }
    }
    for(let i=0;i<2300;i++){
      const x=next()*w,y=next()*h,r=next()*(epoxy?1.7:3.2)+.32;
      c.globalAlpha=epoxy?.17:.38;
      c.fillStyle=tones[i%tones.length];
      c.fillRect(x,y,r,r*(.35+next()));
    }
    c.globalAlpha=1;
    if(!epoxy){
      for(let i=0;i<4;i++){
        c.fillStyle='#8c7561';c.fillRect(w*i/4,0,1.35,h);c.fillRect(0,h*i/4,w,1.35);
        c.fillStyle='rgba(236,209,171,.32)';c.fillRect(w*i/4+1.4,0,1,h);c.fillRect(0,h*i/4+1.4,w,1);
      }
    }
  });
}
