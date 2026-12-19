/* レースシミュレーション(公開版): 各馬の勝率(w)と脚質の位置(sp)から、走るたびに着順を抽選して絵で見せる。結果や配当の予想ではない */
(function(){
'use strict';
const ATLAS={fw:82,fh:79,bib:[{x:32,y:44,w:13,h:12},{x:28,y:41,w:12,h:12},{x:25,y:42,w:13,h:12},{x:31,y:44,w:13,h:13},{x:26,y:40,w:13,h:12},{x:26,y:42,w:12,h:12},{x:32,y:43,w:12,h:12},{x:29,y:41,w:14,h:12},{x:28,y:44,w:13,h:12}]};
const HEL=[[8, 18, 35, 58], [7, 16, 32, 54], [8, 18, 32, 54], [7, 18, 37, 59], [6, 16, 31, 53], [7, 17, 31, 53], [8, 17, 39, 58], [6, 16, 35, 56], [7, 17, 35, 54]];
const WAKU=['#ffffff','#2a2a2a','#e0343c','#2f7be0','#f5d21f','#2fae55','#f5902a','#f58cb8'];
const WINK=['#111','#fff','#fff','#fff','#111','#fff','#111','#111'];
const COAT={'鹿毛':[0,1],'黒鹿毛':[0,.62],'青鹿毛':[0,.46],'青毛':[0,.36],'栗毛':[2,1],'栃栗毛':[2,.78],'芦毛':[1,1],'白毛':[1,1.35]};
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
function hsv(r,g,b){r/=255;g/=255;b/=255;const M=Math.max(r,g,b),m=Math.min(r,g,b),d=M-m;let h=0;if(d){h=M===r?((g-b)/d)%6:M===g?(b-r)/d+2:(r-g)/d+4;h*=60;if(h<0)h+=360}return[h,M?d/M:0,M]}

let H=[],N=0,L=1600,DIRX=1,GOAL=1600,LANE=10,cv=null,g=null,ov=null,IMG=null,imgOk=false,imgLoading=false,gateO=0,DIRT=false;
const INSIDE_BOTTOM=false,W=640,HH=360,PPM=5.2,VIEW=W/PPM,TOP=122,BOT=312;
const RIGHT=['中山','阪神','京都','札幌','函館','福島','小倉'];
const PRE=[];
function prep(){
  H.forEach((h,i)=>{
    const cs=COAT[h.coat]||COAT['鹿毛'],set=cs[0],fac=cs[1],tg=hex(WAKU[h.waku-1]||'#cccccc'),fr=[];
    for(let f=0;f<3;f++){
      const k=set*3+f,c=document.createElement('canvas');c.width=ATLAS.fw;c.height=ATLAS.fh;const x=c.getContext('2d');
      x.drawImage(IMG,k*ATLAS.fw,0,ATLAS.fw,ATLAS.fh,0,0,ATLAS.fw,ATLAS.fh);
      let d;try{d=x.getImageData(0,0,ATLAS.fw,ATLAS.fh)}catch(e){fr.push(c);continue}
      const px=d.data,hb=HEL[k];
      for(let y=0;y<ATLAS.fh;y++)for(let xx=0;xx<ATLAS.fw;xx++){
        const o=(y*ATLAS.fw+xx)*4;if(px[o+3]<200)continue;
        const r=px[o],g=px[o+1],b=px[o+2],[hu,sa,va]=hsv(r,g,b);
        const inHel=y>=hb[0]-1&&y<=hb[1]+1&&xx>=hb[2]-1&&xx<=hb[3]+1;
        const helCol=set===0?(sa>.45&&(hu<18||hu>345)):set===1?(sa>.4&&hu>195&&hu<235):(sa>.55&&hu>38&&hu<58);
        if(inHel&&helCol){const sh=Math.min(1.25,Math.max(.45,va/(set===1?.88:.95)));px[o]=Math.min(255,tg[0]*sh);px[o+1]=Math.min(255,tg[1]*sh);px[o+2]=Math.min(255,tg[2]*sh);continue}
        if(fac!==1){
          if(set===1){if(sa<.14&&va>.35&&va<.82){const m=Math.min(1.5,fac);px[o]=Math.min(255,r*m);px[o+1]=Math.min(255,g*m);px[o+2]=Math.min(255,b*m)}}
          else if(sa>.35&&hu>8&&hu<42&&va<.86){px[o]=r*fac;px[o+1]=g*fac;px[o+2]=b*fac}
        }
      }
      x.putImageData(d,0,0);fr.push(c);
    }
    PRE[i]=fr;
  });
}
const hash=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};

function rr(x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function bg(cam){
  const S=m=>DIRX>0?(m-cam)*PPM:W-(m-cam)*PPM;
  const bx=(m,w)=>DIRX>0?S(m):S(m)-w;
  // 空
  let gr=g.createLinearGradient(0,0,0,96);gr.addColorStop(0,'#5fb0ee');gr.addColorStop(1,'#d2eaff');g.fillStyle=gr;g.fillRect(0,0,W,110);
  g.fillStyle='rgba(255,255,255,.92)';for(let i=0;i<5;i++){const x=((i*190-DIRX*cam*PPM*.08)%760+760)%760-60,y=12+hash(i)*24;g.beginPath();g.arc(x,y,12,0,7);g.arc(x+15,y+3,10,0,7);g.arc(x-14,y+4,8,0,7);g.arc(x+4,y-5,9,0,7);g.fill()}
  // 遠くの山
  const mp=DIRX*cam*PPM*.12;g.fillStyle='#7fb0a0';g.beginPath();g.moveTo(0,84);for(let x=0;x<=W+40;x+=40){const k=Math.floor((x+mp)/40);g.lineTo(x,64+hash(k)*16)}g.lineTo(W+40,84);g.closePath();g.fill();
  // 木
  const px=DIRX*cam*PPM*.3;
  for(let i=-1;i<22;i++){const x=i*38-(((px%38)+38)%38),h=22+hash(Math.floor((px+i*38)/38))*12;g.fillStyle='#3d9a48';g.beginPath();g.arc(x,78-h*.2,h*.5,0,7);g.fill();g.fillStyle='#2f7d3b';g.beginPath();g.arc(x+4,80-h*.15,h*.34,0,7);g.fill()}
  // スタンド(ゴール付近。近代的な段々の建物)
  const sxx0=(GOAL*PPM-cam*PPM)*.5+360,sw=250,sxx=DIRX>0?sxx0:W-sxx0-sw;
  if(sxx>-sw-20&&sxx<W+20){
    g.fillStyle='#eef1f5';g.fillRect(sxx,26,sw,7);g.fillStyle='#c9d0da';g.fillRect(sxx,33,sw,3);
    g.fillStyle='#2f4560';g.fillRect(sxx+4,36,sw-8,14);for(let c=0;c<sw-8;c+=18){g.fillStyle='rgba(255,255,255,.25)';g.fillRect(sxx+4+c,36,2,14)}
    g.fillStyle='#e3e8ee';g.fillRect(sxx-6,50,sw+12,5);
    g.fillStyle='#35506f';g.fillRect(sxx+8,55,sw-16,14);for(let c=0;c<sw-16;c+=18){g.fillStyle='rgba(255,255,255,.22)';g.fillRect(sxx+8+c,55,2,14)}
    for(let c=0;c<sw-20;c+=5){g.fillStyle=['#d85a5a','#e8c34a','#5a8ad8','#eee','#7bb86a'][Math.floor(hash(c)*5)];g.fillRect(sxx+10+c,70+hash(c+3)*3,3,3)}
    g.fillStyle='#cfd6df';g.fillRect(sxx-10,76,sw+20,6);
  }
  // 生け垣
  g.fillStyle='#3a9c35';g.fillRect(0,82,W,18);
  for(let m=Math.floor(cam/5)*5-5;m<cam+VIEW+10;m+=5){const x=S(m);g.fillStyle=Math.round(m/5)%2?'#47ad3d':'#349230';g.fillRect(DIRX>0?x:x-5*PPM,82,5*PPM+1,18)}
  g.fillStyle='#5cbf4a';g.fillRect(0,82,W,3);
  // 上の白いラチ(内ラチ側)と土の道
  g.fillStyle='#d6b98e';g.fillRect(0,106,W,16);g.fillStyle='rgba(120,90,50,.12)';for(let m=Math.floor(cam/4)*4;m<cam+VIEW+4;m+=4){g.fillRect(S(m),110+hash(m)*8,2,1)}
  for(let m=Math.floor(cam/8)*8;m<cam+VIEW+8;m+=8){const x=S(m);g.fillStyle='#fff';g.fillRect(x-2,98,4,22);g.fillStyle='#c5ccd6';g.fillRect(x+1,98,1.5,22)}
  g.fillStyle='#fff';g.fillRect(0,100,W,5);g.fillRect(0,109,W,4);g.fillStyle='#c5ccd6';g.fillRect(0,105,W,1);g.fillRect(0,113,W,1);
  // 芝(縞)/ダート(砂色)
  for(let m=Math.floor(cam/8)*8-8;m<cam+VIEW+8;m+=8){const x=bx(m,8*PPM),k=Math.round(m/8)%2;g.fillStyle=DIRT?(k?'#bf9763':'#cba876'):(k?'#3f9a2f':'#52b03e');g.fillRect(x,122,8*PPM+1,HH-122)}
  if(DIRT){g.fillStyle='rgba(90,60,30,.16)';for(let m=Math.floor(cam/3)*3-3;m<cam+VIEW+3;m+=3){const x=bx(m,2);for(let j=0;j<7;j++){g.fillRect(x+hash(m*7+j)*8,124+hash(m*13+j*5)*(HH-126),2,1.5)}}g.fillStyle='rgba(255,240,210,.14)';for(let m=Math.floor(cam/4)*4-4;m<cam+VIEW+4;m+=4){const x=bx(m,2);for(let j=0;j<4;j++){g.fillRect(x+hash(m*5+j)*10,124+hash(m*11+j*3)*(HH-126),2,1.5)}}}
  g.fillStyle='rgba(0,0,0,.05)';for(let i=0;i<N;i+=2)g.fillRect(0,TOP+i*LANE,W,LANE);
  // 手前の柵・花壇・芝
  g.fillStyle='#2e8a3a';g.fillRect(0,BOT+22,W,HH-BOT-22);
  for(let m=Math.floor(cam/6)*6-6;m<cam+VIEW+12;m+=6){const x=S(m),h=hash(m);
    for(let j=0;j<3;j++){const fx=x+(j-1)*8*DIRX+hash(m+j)*6,fy=BOT+27+hash(m*3+j)*9;g.fillStyle=h<.3?'#e63b3b':h<.55?'#f08cb8':h<.8?'#f6cf2a':'#fff';g.beginPath();g.arc(fx,fy,3.6,0,7);g.fill();g.fillStyle='#ffe27a';g.beginPath();g.arc(fx,fy,1.2,0,7);g.fill()}}
  g.fillStyle='#1f7a3a';g.fillRect(0,BOT+36,W,5);
  for(let m=Math.floor(cam/12)*12-12;m<cam+VIEW+12;m+=12){const x=S(m);g.fillStyle='#0f7a3e';g.fillRect(x-2,BOT+12,4,30);g.fillStyle='#7fe0a0';g.fillRect(x-2,BOT+12,1.2,30)}
  g.fillStyle='#fff';g.fillRect(0,BOT+14,W,5);g.fillStyle='#c5ccd6';g.fillRect(0,BOT+19,W,1);
  g.fillStyle='#56b83e';g.fillRect(0,BOT+42,W,HH-BOT-42);
  // 距離の看板(200mごと。緑の板に白い字)
  g.font='700 12px sans-serif';g.textAlign='center';
  for(let m=200;m<L;m+=200){const x=S(m);if(x<-40||x>W+40)continue;g.fillStyle='#0f6e3a';rr(x-32,84,64,18,5);g.fill();g.strokeStyle='#e0b84a';g.lineWidth=1.5;g.stroke();g.fillStyle='#fff';g.fillText('残り'+(L-m)+'m',x,97)}
  // スタートゲート
  {const gx0=S(-14),gx1=S(0);if(Math.max(gx0,gx1)>-10&&Math.min(gx0,gx1)<W+10){
    const xL=Math.min(gx0,gx1),wG=Math.abs(gx1-gx0),yT=TOP-1,yB=TOP+N*LANE+1,tabW=3.2*PPM;
    const mx=(m0,m1)=>{const a=S(m0),b=S(m1);return [Math.min(a,b),Math.abs(b-a)]};
    g.fillStyle='rgba(0,0,0,.2)';g.fillRect(xL+4,yT+5,wG,yB-yT+2);
    g.fillStyle='#0f6a38';g.fillRect(xL,yT-11,wG,11);g.fillRect(xL,yT,wG,yB-yT+3);                 // 緑の枠と看板
    g.fillStyle='#fff';g.font='700 8px sans-serif';g.textAlign='center';g.fillText('STARTING GATE',xL+wG/2,yT-3);
    {const [a,w]=mx(-10.6,0);g.fillStyle='#8a5a3b';g.fillRect(a,yT+1,w,yB-yT-1);g.fillStyle='rgba(0,0,0,.12)';for(let k=0;k<w;k+=4)g.fillRect(a+k,yT+1,1,yB-yT-1)} // 枠の中(土)
    for(let i=0;i<=N;i++){const y=yT+1+i*LANE-.5;const [a,w]=mx(-10.6,0);g.fillStyle='#d4dae2';g.fillRect(a,y,w,1.6)}   // 仕切りの棒
    for(let i=0;i<N;i++){const h=H[i],[a,w]=mx(-13.8,-10.8),y=yT+1+i*LANE+.8;g.fillStyle=WAKU[h.waku-1]||'#ccc';rr(a,y,w,LANE-1.6,2);g.fill();g.strokeStyle='#111';g.lineWidth=.8;g.stroke();
      g.fillStyle=WINK[h.waku-1]||'#000';g.font='700 '+Math.max(6,Math.min(9,LANE-2))+'px sans-serif';g.textBaseline='middle';g.fillText(h.no,a+w/2,y+(LANE-1.6)/2+.4);g.textBaseline='alphabetic'}     // 番号札
    {const [a,w]=mx(-1.2,0);g.globalAlpha=Math.max(0,1-gateO*1.3);g.fillStyle='#c9d1db';for(let i=0;i<N;i++)g.fillRect(a,yT+1+i*LANE+1,w,LANE-2);g.globalAlpha=1}  // 前の扉(開くと消える)
  }}
  // ゴール線とゴール門(蹄鉄の形)
  const gx=S(GOAL);
  if(gx>-130&&gx<W+130){
    g.fillStyle='rgba(255,240,120,.35)';g.fillRect(gx-5,122,10,HH-122);g.fillStyle='#ffe96a';g.fillRect(gx-1.5,122,3,HH-122);
    // 緑の板(柵のところ)
    for(const sd of [-1,1]){const x0=sd<0?gx-86:gx+14;g.fillStyle='#0f6e3a';rr(x0,102,72,13,4);g.fill();g.strokeStyle='#e0b84a';g.lineWidth=1;g.stroke();g.fillStyle='#fff';g.font='700 9px sans-serif';g.textAlign='center';g.fillText('GOAL',x0+36,112)}
    // ゴール板(細い柱)
    g.fillStyle='#aeb6c2';g.fillRect(gx-1.5,44,3,70);g.fillStyle='#e8edf2';g.fillRect(gx-6,46,12,48);g.strokeStyle='#8892a0';g.lineWidth=1;g.strokeRect(gx-6,46,12,48);g.fillStyle='#35506f';g.fillRect(gx-3,50,6,40);
    // 蹄鉄
    g.beginPath();g.moveTo(gx-44,108);g.lineTo(gx-44,52);g.arc(gx,52,44,Math.PI,0);g.lineTo(gx+44,108);g.lineTo(gx+26,108);g.lineTo(gx+26,54);g.arc(gx,54,26,0,Math.PI,true);g.lineTo(gx-26,108);g.closePath();
    g.fillStyle='#14703c';g.fill();g.strokeStyle='#e0b84a';g.lineWidth=2.5;g.stroke();
    g.strokeStyle='#e0b84a';g.lineWidth=1.6;for(const sd of [-1,1])for(let j=0;j<4;j++){const ly=62+j*10,lx=gx+sd*35;g.beginPath();g.ellipse(lx,ly,2.6,6,sd*.5,0,7);g.stroke()}
    g.fillStyle='#fff';g.font='900 15px sans-serif';g.textAlign='center';g.fillText('GOAL',gx,26);
  }
}
let SC=0.72;
function horse(cx,by,h,fr,i){
  const fl=DIRX<0;
  const set=(COAT[h.coat]||COAT['鹿毛'])[0],k=set*3+fr,dw=ATLAS.fw*SC,dh=ATLAS.fh*SC,x=cx-dw/2,y=by-dh;
  if(!imgOk){g.fillStyle=WAKU[h.waku-1]||'#ccc';g.fillRect(cx-14,by-24,28,20);return}
  g.save();if(fl){g.translate(cx,0);g.scale(-1,1);g.translate(-cx,0)}
  if(PRE[i]&&PRE[i][fr])g.drawImage(PRE[i][fr],0,0,ATLAS.fw,ATLAS.fh,x,y,dw,dh);else g.drawImage(IMG,k*ATLAS.fw,0,ATLAS.fw,ATLAS.fh,x,y,dw,dh);
  g.restore();
  const b=ATLAS.bib[k],bw=b.w*SC*1.25,bh=b.h*SC*1.15,bx=(fl?x+dw-(b.x+b.w/2)*SC:x+(b.x+b.w/2)*SC)-bw/2,byy=y+(b.y+b.h/2)*SC-bh/2;
  g.fillStyle=WAKU[h.waku-1]||'#ccc';rr(bx,byy,bw,bh,2.5);g.fill();g.strokeStyle='#111';g.lineWidth=1;g.stroke();
  g.fillStyle=WINK[h.waku-1]||'#000';g.font='700 '+(h.no>9?8:10)+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(h.no,bx+bw/2,byy+bh/2+.5);g.textBaseline='alphabetic';
}
function draw(run,t,cam,moving){
  bg(cam);
  const ord=H.map((h,i)=>i).sort((a,b)=>posAt(run,b,t)-posAt(run,a,t));
  H.forEach((h,i)=>{const p0=posAt(run,i,t),p=p0-5*(1-Math.min(1,t/2.5)),x=DIRX>0?(p-cam)*PPM:W-(p-cam)*PPM,by=TOP+(INSIDE_BOTTOM?N-1-i:i)*LANE+LANE/2+26;if(x<-60||x>W+60)return;
    const fr=moving&&t<run.T[i]+4?Math.floor(p0/1.7)%3:0;horse(x,by,h,fr,i)});
  g.fillStyle='#16284a';rr(8,8,104,44,6);g.fill();g.strokeStyle='#e2b948';g.lineWidth=2;g.stroke();
  g.font='700 12px monospace';g.textAlign='left';ord.slice(0,3).forEach((i,r)=>{g.fillStyle=['#ffd54a','#d8dde8','#e6a46a'][r];g.fillText((r+1)+'位',14,24+r*12);g.fillStyle='#fff';g.fillText(String(H[i].no).padStart(2,' ')+' '+H[i].name.slice(0,4),42,24+r*12)});
  miniMap(run,t);
  return ord;
}
/* 上から見たコース図(右上)。周長は共通の2000mとして、ゴール(下の中央)からの距離で点を置く。右回り=時計回り、左回り=反時計回り */
function miniMap(run,t){
  const bx0=W-122,by0=8,bw=114,bh=54,cx=bx0+bw/2,cy=by0+bh/2,R=17,Ls=bw-2*R-16,Lh=Ls/2,P=2*Ls+2*Math.PI*R,K=P/2000,mir=DIRX>0?-1:1;
  const pos=a=>{a=((a%P)+P)%P;let x,y;
    if(a<Lh){x=cx-a;y=cy+R}
    else if((a-=Lh)<Math.PI*R){const th=a/R;x=cx-Lh-R*Math.sin(th);y=cy+R*Math.cos(th)}
    else if((a-=Math.PI*R)<Ls){x=cx-Lh+a;y=cy-R}
    else if((a-=Ls)<Math.PI*R){const th=a/R;x=cx+Lh+R*Math.sin(th);y=cy-R*Math.cos(th)}
    else{a-=Math.PI*R;x=cx+Lh-a;y=cy+R}
    return [cx+(x-cx)*mir,y]};
  g.save();g.fillStyle='rgba(22,40,74,.78)';rr(bx0,by0,bw,bh,6);g.fill();g.strokeStyle='#e2b948';g.lineWidth=1.5;g.stroke();
  g.beginPath();for(let a=0;a<=P;a+=3){const [x,y]=pos(a);a?g.lineTo(x,y):g.moveTo(x,y)}g.closePath();
  g.strokeStyle='#d6b98e';g.lineWidth=8;g.stroke();g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=.8;g.stroke();
  {const [x,y]=pos(0);g.fillStyle='#fff';g.fillRect(x-1,y-5,2,10)}
  const arr=H.map((h,i)=>[i,posAt(run,i,t)]).sort((a,b)=>a[1]-b[1]);
  for(const [i,p] of arr){const [x,y]=pos((p-GOAL)*K);g.beginPath();g.arc(x,y,2.6,0,7);g.fillStyle=WAKU[H[i].waku-1]||'#ccc';g.fill();g.strokeStyle='#111';g.lineWidth=.8;g.stroke()}
  g.restore()
}

const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function wakuOf(n,no){let c=Array(8).fill(1);if(n>8){let e=n-8;if(n<=16){for(let k=7;k>=0&&e>0;k--,e--)c[k]=2}else{c=Array(8).fill(2);let x=n-16;for(let k=7;k>=0&&x>0;k--,x--)c[k]=3}}
  let s=0;for(let k=0;k<8;k++){s+=c[k];if(no<=s)return k+1}return 8}
const gauss=()=>{let u=0;while(!u)u=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*Math.random())};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
let run=null,t=0,playing=false,speed=4,last=0,fin=false,camMode=0,cam=-24,drag=false,raf=0,honI=0,cur=null;
function trial(){
  const x=H.map(h=>clamp(h.ctr+.1*gauss(),0,1)),perf=H.map(h=>Math.log(Math.max(.05,h.w))-Math.log(-Math.log(Math.max(1e-12,Math.random()))));
  return {x,perf};
}
function makeRun(){const q=trial(),mx=Math.max(...q.perf),T0=L/16.8;q.T=q.perf.map(p=>T0+(mx-p)*.28);q.c=q.x.map(v=>(.5-v)*.07);return q}
const f=(u,c)=>{u=clamp(u,0,1);return u+c*Math.sin(Math.PI*u)*Math.sqrt(1-u)};
const posAt=(run,i,t)=>t<=run.T[i]?L*f(t/run.T[i],run.c[i]):L+Math.min(40,(t-run.T[i])*9);
const $=id=>ov.querySelector('#'+id);
function fmt(s){const m=Math.floor(s/60);return m+':'+(s-m*60).toFixed(1).padStart(4,'0')}
const maxTOf=()=>Math.max(...run.T)+2;
function camTarget(tt){let m=0;if(camMode===0)for(let i=0;i<N;i++)m=Math.max(m,posAt(run,i,tt));else m=posAt(run,honI,tt);return Math.max(-24,Math.min(m-VIEW*.55,GOAL-VIEW*.42))}
function frame(ts){
  if(!ov)return;
  const dt=Math.min(.1,(ts-last)/1000);last=ts;
  if(playing&&!drag)t+=dt*speed;
  const maxT=maxTOf(),tt=Math.min(t,maxT);gateO=Math.max(0,Math.min(1,(tt-.2)/.8));const ct=camTarget(tt);cam+=(ct-cam)*Math.min(1,dt*6);if(Math.abs(ct-cam)>40)cam=ct;
  const ord=draw(run,tt,cam,playing||(tt>0&&tt<maxT));
  const lead=posAt(run,ord[0],tt);
  $('sm-dist').textContent=tt<=0?'スタート前':lead>=L?'ゴール':'残り'+Math.max(0,Math.round(L-lead))+'m';$('sm-clock').textContent=fmt(Math.min(tt,Math.min(...run.T)));
  $('sm-rank').textContent=ord.slice(0,5).map((i,r)=>(r+1)+'.'+H[i].no+' '+H[i].name).join('  ');
  if(!drag)$('sm-seek').value=Math.round(Math.min(1,tt/maxT)*1000);
  $('sm-pp').textContent=playing?'⏸':'▶';
  if(!fin&&t>=maxT-.2){fin=true;playing=false;result()}
  raf=requestAnimationFrame(frame);
}
function result(){
  const o=H.map((h,i)=>i).sort((a,b)=>run.T[a]-run.T[b]);
  $('sm-res').innerHTML='<h3>今回の着順</h3><table><tr><th class="l">着</th><th class="l">番</th><th class="l">馬名</th><th>勝率</th></tr>'+o.map((i,r)=>{const h=H[i];return `<tr><td class="l">${r+1}</td><td class="l"><span class="smw" style="background:${WAKU[h.waku-1]};color:${WINK[h.waku-1]}">${+h.no}</span></td><td class="l">${esc(h.name)}</td><td>${h.w.toFixed(1)}%</td></tr>`}).join('')+'</table>';
}
function reset(n){if(n)run=makeRun();t=0;fin=false;playing=false;$('sm-res').innerHTML='';cam=-24}
function prepAll(){if(imgOk)prep()}
function build(){
  const st=document.createElement('style');st.textContent=`
#simov{position:fixed;inset:0;z-index:60;overflow:auto;background:var(--bg,#f4f1ea);color:var(--ink,#222);padding:10px 12px 30px;font:15px/1.5 -apple-system,"Hiragino Sans",sans-serif}
#simov .in{max-width:780px;margin:0 auto}
#simov h2{font-size:16px;margin:2px 0 2px}#simov h3{font-size:14px;margin:14px 0 4px}#simov .sub{color:var(--sub,#6b665c);font-size:12px;margin:0 0 6px}
#simov .top{display:flex;justify-content:space-between;align-items:center;gap:8px}#simov .top button.sb{border-color:#fff;color:#fff;background:#ffffff1f}
#simov button.sb{font:inherit;font-weight:700;padding:8px 12px;border-radius:10px;border:2px solid #2f5d3a;background:none;color:#2f5d3a;min-height:44px}
#sm-stage{margin-top:6px;border:3px solid #e2b948;border-radius:14px;overflow:hidden;background:#16284a}
#sm-cv{display:block;width:100%;aspect-ratio:16/9;background:#8fd0f0}
#sm-bar{display:flex;align-items:center;gap:8px;padding:8px 10px;background:#1a2f58}
#sm-bar button{white-space:nowrap;font:700 15px/1 inherit;color:#fff;background:#1d3a6b;border:2px solid #e2b948;border-radius:10px;min-width:44px;height:40px;padding:0 8px}
#sm-bar .seg{display:flex;border:2px solid #4b6aa0;border-radius:10px;overflow:hidden}
#sm-bar .seg button{border:0;border-radius:0;min-width:38px;background:none;color:#cdd8ee}
#sm-bar .seg button[aria-pressed=true]{background:#e2b948;color:#2a2008}
#sm-seek{flex:1;min-width:40px;accent-color:#46c3ff;height:30px}
#sm-hud{display:flex;justify-content:space-between;font:700 13px monospace;margin-top:6px}
#sm-rank{font-size:13px;margin-top:2px;color:var(--sub,#6b665c);min-height:20px}
#simov table{border-collapse:collapse;width:100%;background:var(--card,#fff);font-size:14px}
#simov table{table-layout:auto;border-collapse:collapse;min-width:0}#simov th,#simov td{position:static;height:auto;white-space:nowrap;background:none;box-shadow:none;border-right:0;padding:6px 5px;border-bottom:1px solid var(--line,#d9d3c4);text-align:right}#simov tr:nth-child(even) td,#simov tr:hover td{background:none}#simov th{color:var(--sub,#6b665c);font-weight:600;font-size:12px}
#simov td.l,#simov th.l{text-align:left}
.smw{display:inline-block;min-width:20px;height:20px;border-radius:5px;border:1px solid #000;text-align:center;font:700 12px/18px sans-serif}
@media (prefers-reduced-motion:reduce){#simov *{animation:none!important;transition:none!important}}`;
  document.head.appendChild(st);
  ov=document.createElement('div');ov.id='simov';ov.hidden=true;ov.setAttribute('role','dialog');ov.setAttribute('aria-label','レースシミュレーション');
  ov.innerHTML=`<div class="in"><div class="top"><h2 id="sm-ttl"></h2><button class="sb" id="sm-close" style="min-height:40px;padding:4px 12px;white-space:nowrap;flex:none">閉じる</button></div>
<div class="sub" id="sm-meta"></div>
<div id="sm-stage"><canvas id="sm-cv" width="640" height="360"></canvas>
<div id="sm-bar"><button id="sm-pp" aria-label="再生・一時停止">▶</button>
<div class="seg" id="sm-spd"><button data-sp="2" aria-pressed="false">×2</button><button data-sp="4" aria-pressed="true">×4</button><button data-sp="8" aria-pressed="false">×8</button></div>
<input type="range" id="sm-seek" min="0" max="1000" value="0" aria-label="進み具合">
<button id="sm-cam" aria-label="カメラ切替">先頭</button></div></div>
<div id="sm-hud"><span id="sm-dist"></span><span id="sm-clock"></span></div><div id="sm-rank"></div>
<div style="margin:10px 0"><button class="sb" id="sm-again">もう一度シミュレーション</button></div>
<div id="sm-res"></div>
<h3>出走表(勝率は予想の指数から)</h3><div style="overflow-x:auto"><table id="sm-card"></table></div>
<p class="sub">各馬の勝率と、過去の位置取り(脚質)の傾向から、走るたびに着順を抽選して見せる絵です。実際の結果、配当、的中を保証するものではありません。馬の毛色と帽子の色(枠色)は出馬表に合わせています。</p></div>`;
  document.body.appendChild(ov);
  cv=$('sm-cv');g=cv.getContext('2d');
  $('sm-close').onclick=close;
  $('sm-pp').onclick=()=>{if(fin){reset(false)}playing=!playing};
  $('sm-again').onclick=()=>{reset(true);playing=true};
  ov.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>{speed=+b.dataset.sp;ov.querySelectorAll('[data-sp]').forEach(x=>x.setAttribute('aria-pressed',x===b))});
  const sk=$('sm-seek');sk.addEventListener('input',()=>{drag=true;t=sk.value/1000*maxTOf();fin=false;cam=camTarget(t)});sk.addEventListener('change',()=>{drag=false});
  $('sm-cam').onclick=()=>{camMode=(camMode+1)%2;$('sm-cam').textContent=camMode?'◎':'先頭'};
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&ov&&!ov.hidden)close()});
}
function loadImg(){
  if(IMG||imgLoading)return;imgLoading=true;IMG=new Image();IMG.onload=()=>{imgOk=true;prepAll()};IMG.onerror=()=>{imgOk=false};IMG.src='sim_atlas.png?v=1';
}
function close(){if(!ov)return;ov.hidden=true;playing=false;cancelAnimationFrame(raf);raf=0;document.body.style.overflow=''}
function open(r){
  const hs=(r.horses||[]).filter(h=>Number.isFinite(+h.w));
  if(hs.length<2||hs.length!==r.horses.length)return false;
  if(!ov)build();loadImg();
  cur=r;DIRT=r.surf!=='芝';N=hs.length;L=+r.dist||1600;GOAL=L;DIRX=RIGHT.includes(r.venue)?-1:1;LANE=(BOT-TOP)/N;SC=N>14?0.54:N>10?0.64:0.72;
  H=hs.map(h=>({no:+h.no,name:String(h.name),mk:h.mark||'',w:+h.w,ctr:Number.isFinite(+h.sp)?clamp(+h.sp/100,0,1):.45,coat:h.c||'鹿毛',waku:wakuOf(r.horses.length,+h.no)})).sort((a,b)=>a.no-b.no);
  honI=Math.max(0,H.findIndex(h=>h.mk==='◎'));
  $('sm-ttl').textContent=r.venue+(+r.no)+'R '+(r.name||'');
  $('sm-meta').textContent=r.venue+' '+(r.surf||'')+L+'m '+(DIRX<0?'右回り':'左回り')+' '+N+'頭'+(r.pace?' / 展開予想: '+r.pace:'');
  $('sm-card').innerHTML='<tr><th class="l">番</th><th class="l">馬名</th><th>印</th><th>毛色</th><th>勝率</th></tr>'+H.map(h=>`<tr><td class="l"><span class="smw" style="background:${WAKU[h.waku-1]};color:${WINK[h.waku-1]}">${h.no}</span></td><td class="l">${esc(h.name)}</td><td>${esc(h.mk)}</td><td>${esc(h.coat)}</td><td>${h.w.toFixed(1)}%</td></tr>`).join('');
  prepAll();
  run=makeRun();t=0;fin=false;playing=false;cam=-24;camMode=0;gateO=0;$('sm-cam').textContent='先頭';$('sm-res').innerHTML='';
  ov.hidden=false;document.body.style.overflow='hidden';ov.scrollTop=0;last=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(frame);
  return true;
}
window.RaceSim={open,close};
})();
