const root=document.querySelector('#du-paper-kit');
const view=document.querySelector('#du-paper-view');
const fallback=document.querySelector('#du-paper-fallback');
const flip=document.querySelector('#du-paper-flip');
const hint=document.querySelector('#du-paper-hint');
const copy={
en:{
  front:["Yo bro, you free tonight?","Got an easy night shift for ya.","Six hours of chillin', free drinks,","150k in your pocket. You down?"],
  back:["Oh yeah, this gig's a lil' haunted.","Do your thing, but keep an eye","on those incense sticks, aight?","If they go out, your ass is in trouble!"],
  frontBtn:"Flip the note",
  backBtn:"See the front",
  hint:"Drag to rotate",
  label:"Tuan’s note. Drag or use the arrow keys to rotate."
},
vi:{
  front:["Ê cu tối nay rảnh ko?","Anh có kèo ngồi chơi xơi nước","ca đêm 6 tiếng 150k,","làm không em?"],
  back:["À cái kèo này hơi tâm linh chút","Dặn trước là làm gì làm nhớ","ngó mấy cái nhang nha em.","Mấy cái nhang mà tắt là mày mệt đó!"],
  frontBtn:"Lật mặt sau",
  backBtn:"Xem mặt trước",
  hint:"Kéo để xoay giấy",
  label:"Mẩu giấy của Tuấn. Kéo hoặc dùng phím mũi tên để xoay."
}
};
let lang=document.documentElement.lang==='vi'?'vi':'en', back=false, setSide=()=>{}, repaint=()=>{};
function paintUI(){
 const t=copy[lang], lines=back?t.back:t.front;
 fallback.replaceChildren(...lines.map(line=>Object.assign(document.createElement('span'),{textContent:line})));
 fallback.append(Object.assign(document.createElement('span'),{className:'paper-sign',textContent:lang==='vi'?'-Tuấn':'- Tuan'}));
 flip.textContent=back?t.backBtn:t.frontBtn;
 hint.textContent=t.hint;
 view.setAttribute('aria-label',t.label);
 document.querySelector('#du-paper-copy').textContent=lines.join(' ');
}
flip.addEventListener('click',()=>{back=!back;paintUI();setSide(back)});
new MutationObserver(()=>{
 const next=document.documentElement.lang==='vi'?'vi':'en';
 if(lang!==next){lang=next;paintUI();repaint();}
}).observe(document.documentElement,{attributeFilter:['lang']});
paintUI();

try{
 let engine='canvas';
 const viewHeight=(width,height)=>Math.max(1.28,2.13/(width/height));
 const deadline=(p,millis)=>new Promise((resolve,reject)=>{const id=setTimeout(()=>reject(new Error("Paper asset loading timed out")),millis);p.then(v=>{clearTimeout(id);resolve(v);},e=>{clearTimeout(id);reject(e);});});
 function makeWebGL(THREE,canvas,context){
 const renderer=new THREE.WebGLRenderer({canvas,context,alpha:true,antialias:false,powerPreference:'low-power'});
 renderer.setClearColor(0x000000,0);
 renderer.outputColorSpace=THREE.SRGBColorSpace;
 renderer.setPixelRatio(0.86);
 renderer.domElement.setAttribute('aria-hidden','true');
 view.append(renderer.domElement);

 const scene=new THREE.Scene();
 const group=new THREE.Group();
 scene.add(group);
 const camera=new THREE.OrthographicCamera(-2,2,1.25,-1.25,0.1,20);
 camera.position.z=7;
 scene.add(new THREE.HemisphereLight(0xfff0d2,0x8e7759,2.08));
 const key=new THREE.DirectionalLight(0xffe4ba,2.1);
 key.position.set(-4,4,5);scene.add(key);
 const fill=new THREE.DirectionalLight(0xe1eafa,1.15);
 fill.position.set(2,-1,-4);scene.add(fill);

 return {
   size(width,height){const ratio=width/height,half=viewHeight(width,height);camera.left=-half*ratio;camera.right=half*ratio;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();renderer.setSize(width,height,false);},
   draw(p,y,r){group.rotation.set(p,y,r);renderer.render(scene,camera);},
   texture(canvas,side){const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestMipmapNearestFilter;if(side==='back'){t.wrapS=THREE.RepeatWrapping;t.repeat.x=-1;t.offset.x=1;}return t;},
   build(pos,uv,indices,front,reverse){const geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geom.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geom.setIndex(indices);geom.computeVertexNormals();const mat=(texture,side)=>new THREE.MeshStandardMaterial({flatShading:true,map:texture,roughness:1,side});group.add(new THREE.Mesh(geom,mat(front.tx,THREE.FrontSide)),new THREE.Mesh(geom,mat(reverse.tx,THREE.BackSide)));},
   dispose(){renderer.domElement.remove();renderer.dispose();}
 };
 }
 const seed=(x,y)=>{const a=Math.sin(x*91.731+y*47.371)*12379.18757;return a-Math.floor(a);};
 const w=420,h=252;
 const sheet=Object.assign(document.createElement('canvas'),{width:210,height:126});
 const sc=sheet.getContext('2d'), data=sc.createImageData(210,126);
 for(let y=0;y<126;y++) for(let x=0;x<210;x++){
   const i=(y*210+x)*4, u=x/210,v=y/126;
   const grain=(seed(x,y)-.5)*12+(seed(x>>2,y>>2)-.5)*5;
   const fold=Math.exp(-Math.abs(v-(u*.68+.065))*95)*17-Math.exp(-Math.abs(v-(u*.68+.09))*135)*23;
   const edge=Math.pow(Math.max(Math.abs(u-.5),Math.abs(v-.5))*2,8)*14;
   const stain=Math.exp(-((u-.13)**2/.012+(v-.78)**2/.041))*19;
   const z=grain+fold-edge-stain;
   data.data.set([184+z,163+z,119+z,255],i);
 }
 sc.putImageData(data,0,0);
 function surface(side){
   const canvas=Object.assign(document.createElement('canvas'),{width:w,height:h});
   return {canvas,tx:null,side};
 }
 const front=surface('front'), reverse=surface('back');
 function bake(item){
   const g=item.canvas.getContext('2d'), lines=copy[lang][item.side];
   g.clearRect(0,0,w,h);g.imageSmoothingEnabled=false;g.drawImage(sheet,0,0,w,h);
   const decal=Object.assign(document.createElement('canvas'),{width:w,height:h});
   const ink=decal.getContext('2d');
   const xPos=[36,42,34,44,38], slopes=[-.032,.018,-.014,.028,-.020];
   const step=36;
   lines.forEach((line,i)=>{
     ink.save();ink.translate(xPos[i],54+i*step);ink.rotate(slopes[i]);
     ink.font=(i===1&&item.side==='front'?'31':'28')+'px "Patrick Hand", cursive';
     ink.fillStyle='#233845';ink.globalAlpha=.95;
     ink.fillText(line,0,0,342);
     if(item.side==='front'&&i===1){let len=Math.min(342,ink.measureText(line).width);ink.beginPath();ink.moveTo(len*.02,6);ink.quadraticCurveTo(len*.25,3,len*.45,6);ink.lineWidth=1.6;ink.strokeStyle='#294554';ink.stroke();}
     ink.restore();
   });
   ink.save();ink.translate(300,230);ink.rotate(-.14);ink.font='31px "Patrick Hand", cursive';ink.fillStyle='#304653';ink.fillText(lang==='vi'?'-Tuấn':'- Tuan',0,0);ink.restore();
   g.drawImage(decal,0,0);if(item.tx)item.tx.needsUpdate=true;
 }
 const pos=[],uv=[],indices=[],cols=17,rows=12;
 for(let y=0;y<=rows;y++) for(let x=0;x<=cols;x++){
   const u=x/cols,v=y/rows;
   let X=(u-.5)*3.84, Y=(v-.5)*2.1;
   const rand=seed(x+1,y+13)-.5;
   if(x===0||x===cols)X+=rand*.12;
   if(y===0||y===rows)Y+=(seed(x+32,y+40)-.5)*.12;
   if(v<.28&&u>.78){
     const tear=Math.max(0,(u-.78)/.22)*(1-v/.28);
     X-=.32*tear;Y+=.52*tear;
   }
   if(x===0&&v>.52&&v<.8)X+=.19*(1-Math.min(1,Math.abs(v-.66)*8));
   const diag=u*.67+.18;
   const z=.18*Math.abs(v-diag)+.17*Math.exp(-Math.abs(v-diag)*25)+.055*Math.sin(u*18+v*9)+rand*.060+Math.pow(Math.abs(u-.5)*2,5)*(.08+.12*Math.sin(v*6));
   pos.push(X,Y,z);uv.push(u,v);
 }
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
   const a=y*(cols+1)+x,b=a+1,c=a+cols+1,d=c+1;
   if((x+y)%2)indices.push(a,b,c,b,d,c);else indices.push(a,b,d,a,d,c);
 }
 function makeCanvas(){
   const canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');view.append(canvas);
   const ctx=canvas.getContext('2d',{alpha:true});
   let W=0,H=0,scale=1;
   function project(p,y,r){
     const result=[];
     const cp=Math.cos(p),sp=Math.sin(p),cy=Math.cos(y),sy=Math.sin(y),cr=Math.cos(r),sr=Math.sin(r);
     for(let i=0;i<pos.length;i+=3){
       const a=pos[i]*cr-pos[i+1]*sr,b=pos[i]*sr+pos[i+1]*cr;
       const x=a*cy+pos[i+2]*sy,z=-a*sy+pos[i+2]*cy;
       result.push([W*.5+x*scale,H*.5-(b*cp-z*sp)*scale,b*sp+z*cp]);
     }
     return result;
   }
   function triangle(A,B,C,sx,sy,tx,ty,ux,uy,image,shade){
     const det=(tx-sx)*(uy-sy)-(ux-sx)*(ty-sy);
     if(Math.abs(det)<.001)return;
     const a=((B[0]-A[0])*(uy-sy)-(C[0]-A[0])*(ty-sy))/det;
     const c=((C[0]-A[0])*(tx-sx)-(B[0]-A[0])*(ux-sx))/det;
     const b=((B[1]-A[1])*(uy-sy)-(C[1]-A[1])*(ty-sy))/det;
     const d=((C[1]-A[1])*(tx-sx)-(B[1]-A[1])*(ux-sx))/det;
     const cx=(A[0]+B[0]+C[0])/3, cy=(A[1]+B[1]+C[1])/3;
     ctx.save();ctx.beginPath();
     for(const [i,P] of [A,B,C].entries()){const l=Math.max(1,Math.hypot(P[0]-cx,P[1]-cy));const x=P[0]+(P[0]-cx)*.34/l,y=P[1]+(P[1]-cy)*.34/l;if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);}
     ctx.closePath();ctx.clip();
     ctx.setTransform(a,b,c,d,A[0]-a*sx-c*sy,A[1]-b*sx-d*sy);
     ctx.imageSmoothingEnabled=false;ctx.drawImage(image,0,0);
     ctx.resetTransform();if(shade>0.015){ctx.fillStyle='rgba(50,35,21,'+shade+')';ctx.fillRect(0,0,W,H);}
     ctx.restore();
   }
   return {
    size(width,height){W=canvas.width=Math.round(width*.87);H=canvas.height=Math.round(height*.87);scale=H/(2*viewHeight(W,H));},
    draw(p,y,r){
     const P=project(p,y,r), tris=[];
     for(let i=0;i<indices.length;i+=3){
       const [ia,ib,ic]=[indices[i],indices[i+1],indices[i+2]],A=P[ia],B=P[ib],C=P[ic],dx=B[0]-A[0],dy=B[1]-A[1],ex=C[0]-A[0],ey=C[1]-A[1],dz=(B[2]-A[2])*scale,ez=(C[2]-A[2])*scale;
       const normal=[dy*ez-dz*ey,dz*ex-dx*ez,dx*ey-dy*ex];if(Math.abs(normal[2])<.035)continue;
       const side=normal[2]>0, q=side?-1:1,L=Math.hypot(...normal);
       const shade=Math.max(0,.16-.14*q*(normal[0]*-.5+normal[1]*-.33+normal[2]*.75)/L);
       tris.push({ia,ib,ic,A,B,C,side,z:(A[2]+B[2]+C[2])/3,shade});
     }
     tris.sort((a,b)=>a.z-b.z);ctx.clearRect(0,0,W,H);
     for(const {ia,ib,ic,A,B,C,side,shade} of tris){
       const uvx=i=>w*(side?1-uv[i*2]:uv[i*2]),uvy=i=>h*(1-uv[i*2+1]);
       triangle(A,B,C,uvx(ia),uvy(ia),uvx(ib),uvy(ib),uvx(ic),uvy(ic),side?reverse.canvas:front.canvas,shade);
     }
    }
   };
 }
 let pipeline;
 try{
   const probe=document.createElement('canvas');
   const context=probe.getContext('webgl2',{powerPreference:'low-power',antialias:false,alpha:true});
   if(!context)throw new Error('WebGL2 unavailable');
   const THREE=await deadline(import('./vendor/three.module.js'),1700);
   pipeline=makeWebGL(THREE,probe,context);
   front.tx=pipeline.texture(front.canvas,'front');reverse.tx=pipeline.texture(reverse.canvas,'back');
   pipeline.build(pos,uv,indices,front,reverse);engine='three';
 }catch{pipeline=makeCanvas();}
 root.dataset.renderer=engine;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let pitch=.10,yaw=-.17,roll=-.055,targetX=pitch,targetY=yaw,targetZ=roll,frame=0,drag=null;
 const TAU=2*Math.PI;
 function render(){
   frame=0;
   if(!view.clientWidth||!view.clientHeight)return;
   const speed=reduce?1:.19;
   pitch+=(targetX-pitch)*speed;yaw+=(targetY-yaw)*speed;roll+=(targetZ-roll)*speed;
   try{pipeline.draw(pitch,yaw,roll);}catch(err){
     if(engine==='three'){pipeline.dispose();pipeline=makeCanvas();engine='canvas';root.dataset.renderer=engine;resize();return;}
     root.classList.remove('webgl');root.dataset.paperState='fallback';view.tabIndex=-1;return;
   }
   if(root.dataset.paperState==='loading')root.dataset.paperState='rendered';
   if(Math.abs(targetX-pitch)+Math.abs(targetY-yaw)+Math.abs(targetZ-roll)>.001)wake();
 }
 function wake(){if(!frame)frame=requestAnimationFrame(render);}
 function resize(){
   const width=view.clientWidth,height=view.clientHeight;if(!width||!height)return;
   pipeline.size(width,height);wake();
 }
 setSide=(showBack)=>{
   const base=showBack?Math.PI+.17:-.17;
   targetY=base+TAU*Math.round((targetY-base)/TAU);targetX=.10;targetZ=-.055;wake();
 };
 function syncSide(){const show=Math.cos(targetY)<0;if(show!==back){back=show;paintUI();}}
 view.addEventListener('pointerdown',e=>{
   if(e.pointerType==='mouse'&&e.button!==0)return;
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,px:targetX,py:targetY,touch:e.pointerType==='touch',active:true};
   try{view.setPointerCapture(e.pointerId);}catch{}
 });
 view.addEventListener('pointermove',e=>{
   if(!drag||drag.id!==e.pointerId)return;
   if(drag.touch)e.preventDefault();
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   const sensY=drag.touch?.024:.016, sensX=drag.touch?.015:.010;
   view.classList.add('dragging');
   targetY=drag.py+dx*sensY;targetX=Math.max(-.76,Math.min(.76,drag.px+dy*sensX));wake();
 });
 function stop(e){if(!drag||drag.id!==e.pointerId)return;drag=null;view.classList.remove('dragging');syncSide();}
 for(const event of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(event,stop);
 view.addEventListener('keydown',e=>{
   if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
   e.preventDefault();
   if(e.key==='ArrowLeft'||e.key==='ArrowRight')targetY+=(e.key==='ArrowLeft'?-1:1)*.25;
   else targetX=Math.max(-.76,Math.min(.76,targetX+(e.key==='ArrowUp'?-.17:.17)));
   syncSide();wake();
 });
 view.addEventListener('webglcontextlost',()=>{if(engine==='three'){pipeline.dispose();pipeline=makeCanvas();engine='canvas';root.dataset.renderer=engine;resize();}},{capture:true});
 repaint=()=>{bake(front);bake(reverse);wake();};
 const fontLoad=document.fonts?.load('28px "Patrick Hand"', 'Yo bro, easy night shift. Ê cu, anh có kèo. Tuấn');
 if(fontLoad)await deadline(fontLoad,700).catch(()=>{});
 repaint();
 root.classList.add('webgl');view.tabIndex=0;resize();
 new ResizeObserver(resize).observe(view);
 if(fontLoad)fontLoad.then(repaint).catch(()=>{});
}catch(err){
 root.classList.remove('webgl');root.dataset.paperState='fallback';view.tabIndex=-1;
 console.info('Paper fallback:',err?.message);
}
