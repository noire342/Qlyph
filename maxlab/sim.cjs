// Canvas-free board renderer + synthetic camera degradations (pure JS, no PIL).
function renderBoard(api,grid,w,h,scale){
 const W=w*scale,H=h*scale,rgba=new Uint8ClampedArray(W*H*4);
 const RGB8=api.RGB8;
 for(let gy=0;gy<h;gy++)for(let gx=0;gx<w;gx++){
  const c=RGB8[grid[gy*w+gx]&15]||RGB8[9];
  for(let dy=0;dy<scale;dy++)for(let dx=0;dx<scale;dx++){
   const o=((gy*scale+dy)*W+(gx*scale+dx))*4;
   rgba[o]=c[0];rgba[o+1]=c[1];rgba[o+2]=c[2];rgba[o+3]=255;
  }
 }
 return {rgba,W,H,w,h,scale};
}
function tileQuad(api,tx,ty,scale){
 const P=api.TILE_PITCH,B=api.BOARD_BORDER;
 const x0=(B+tx*P)*scale,y0=(B+ty*P)*scale,s=P*scale;
 return [{x:x0,y:y0},{x:x0+s,y:y0},{x:x0+s,y:y0+s},{x:x0,y:y0+s}];
}
function toLuma(rgba,W,H){const Y=new Float32Array(W*H);for(let i=0;i<W*H;i++)Y[i]=0.299*rgba[i*4]+0.587*rgba[i*4+1]+0.114*rgba[i*4+2];return Y;}
function bil(rgba,W,H,x,y){const ix=Math.floor(x),iy=Math.floor(y);if(ix<0||iy<0||ix>=W-1||iy>=H-1)return null;const fx=x-ix,fy=y-iy,i=(iy*W+ix)*4;const o=[0,0,0];for(let c=0;c<3;c++)o[c]=(rgba[i+c]*(1-fx)+rgba[i+4+c]*fx)*(1-fy)+(rgba[i+W*4+c]*(1-fx)+rgba[i+W*4+4+c]*fx)*fy;return o;}
function motionBlur(rgba,W,H,len,angle){
 if(len<0.5)return rgba;
 const out=new Uint8ClampedArray(W*H*4),cs=Math.cos(angle),sn=Math.sin(angle);
 const steps=Math.max(2,Math.ceil(len*2));
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  let r=0,g=0,b=0,n=0;
  for(let k=0;k<=steps;k++){const t=(k/steps-0.5)*len;const o=bil(rgba,W,H,x+t*cs,y+t*sn);if(o){r+=o[0];g+=o[1];b+=o[2];n++;}}
  const di=(y*W+x)*4;if(n){out[di]=r/n;out[di+1]=g/n;out[di+2]=b/n;}out[di+3]=255;
 }
 return out;
}
function gaussianBlur(rgba,W,H,sigma){
 if(sigma<0.3)return rgba;
 const rad=Math.ceil(sigma*3),k=[];let s=0;
 for(let i=-rad;i<=rad;i++){const v=Math.exp(-i*i/(2*sigma*sigma));k.push(v);s+=v;}
 for(let i=0;i<k.length;i++)k[i]/=s;
 const tmp=new Float32Array(W*H*3),out=new Uint8ClampedArray(W*H*4);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let r=0,g=0,b=0;for(let i=-rad;i<=rad;i++){const xx=Math.min(W-1,Math.max(0,x+i)),o=(y*W+xx)*4,w=k[i+rad];r+=rgba[o]*w;g+=rgba[o+1]*w;b+=rgba[o+2]*w;}const di=(y*W+x)*3;tmp[di]=r;tmp[di+1]=g;tmp[di+2]=b;}
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let r=0,g=0,b=0;for(let i=-rad;i<=rad;i++){const yy=Math.min(H-1,Math.max(0,y+i)),o=(yy*W+x)*3,w=k[i+rad];r+=tmp[o]*w;g+=tmp[o+1]*w;b+=tmp[o+2]*w;}const di=(y*W+x)*4;out[di]=r;out[di+1]=g;out[di+2]=b;out[di+3]=255;}
 return out;
}
function addNoise(rgba,W,H,sigma,seed=1){
 let s=seed>>>0;const rnd=()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return ((s>>>0)/4294967296-0.5)*2;};
 const out=new Uint8ClampedArray(rgba.length);
 // Box-Muller-ish gaussian via sum of uniforms
 const g=()=> (rnd()+rnd()+rnd()+rnd())*0.7071*sigma;
 for(let i=0;i<W*H;i++){const o=i*4;out[o]=rgba[o]+g();out[o+1]=rgba[o+1]+g();out[o+2]=rgba[o+2]+g();out[o+3]=255;}
 return out;
}
function downscale(rgba,W,H,factor){
 const nW=Math.max(1,Math.round(W/factor)),nH=Math.max(1,Math.round(H/factor));
 const out=new Uint8ClampedArray(nW*nH*4);
 for(let y=0;y<nH;y++)for(let x=0;x<nW;x++){
  const sx=x*factor,sy=y*factor;let r=0,g=0,b=0,n=0;
  for(let dy=0;dy<factor;dy++)for(let dx=0;dx<factor;dx++){const o=bil(rgba,W,H,sx+dx+0.5,sy+dy+0.5);if(o){r+=o[0];g+=o[1];b+=o[2];n++;}}
  const di=(y*nW+x)*4;if(n){out[di]=r/n;out[di+1]=g/n;out[di+2]=b/n;}out[di+3]=255;
 }
 return {rgba:out,W:nW,H:nH};
}
// Forward cylinder warp (vertical axis): photo[x] = flat[cx + R·asin((x-cx)/R)]
// (a surface feature at s appears at x_img = cx + R·sin((s-cx)/R); invert to sample flat)
function cylinderWarp(rgba,W,H,R,cx){
 const out=new Uint8ClampedArray(W*H*4);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const u=(x-cx)/R;let sx=Math.abs(u)<0.999?cx+R*Math.asin(u):x;
  const o=bil(rgba,W,H,sx,y);const di=(y*W+x)*4;
  if(o){out[di]=o[0];out[di+1]=o[1];out[di+2]=o[2];}out[di+3]=255;
 }
 return out;
}
module.exports={renderBoard,tileQuad,toLuma,motionBlur,gaussianBlur,addNoise,downscale,cylinderWarp,bil};
