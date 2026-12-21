import * as THREE from 'three';
import {OrbitControls} from './vendor/OrbitControls.js';

const assetUrl=p=>new URL(p,document.baseURI).href;
const rawCache=new Map();
async function jsonResource(path){const response=await fetch(assetUrl(path));if(!response.ok)throw Error('모델 파일을 불러오지 못했어요.');const bytes=new Uint8Array(await response.arrayBuffer());if(bytes[0]===31&&bytes[1]===139){if(!globalThis.DecompressionStream)throw Error('최신 브라우저에서 열어 주세요.');return JSON.parse(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text());}return JSON.parse(new TextDecoder().decode(bytes));}
async function geometryData(path){
  if(!rawCache.has(path)){
    const request=jsonResource(path);rawCache.set(path,request);request.catch(()=>rawCache.delete(path));
    if(rawCache.size>96)rawCache.delete(rawCache.keys().next().value);
  }return rawCache.get(path);
}
function disposeGroup(group){group.traverse(o=>{o.geometry?.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose();});}
function mannequin(full,skinTexture,slim=false){
  if(skinTexture){
    const root=new THREE.Group();
    function cube(w,h,d,u,v,x,y,z,inflate=0){
      const geometry=new THREE.BoxGeometry(w+inflate*2,h+inflate*2,d+inflate*2),uv=geometry.attributes.uv;
      const rects=[[u+d+w,v+d,u+d+w+d,v+d+h],[u,v+d,u+d,v+d+h],[u+d,v,u+d+w,v+d],[u+d+w,v,u+2*w+d,v+d],[u+d+w+d,v+d,u+2*d+2*w,v+d+h],[u+d,v+d,u+d+w,v+d+h]];
      rects.forEach((r,side)=>{for(let k=0;k<4;k++){const i=side*4+k;uv.setXY(i,(r[0]+(r[2]-r[0])*uv.getX(i))/64,1-(r[1]+(r[3]-r[1])*(1-uv.getY(i)))/64);}});
      const mesh=new THREE.Mesh(geometry,new THREE.MeshLambertMaterial({map:skinTexture,alphaTest:.1,side:THREE.FrontSide}));mesh.position.set(x,y,z);root.add(mesh);
    }
    cube(8,8,8,0,0,0,28,0);cube(8,8,8,32,0,0,28,0,.5);
    cube(8,full?12:5,4,16,16,0,full?18:21.5,0);cube(8,full?12:5,4,16,32,0,full?18:21.5,0,.25);
    if(full){const arm=slim?3:4;cube(arm,12,4,40,16,4+arm/2,18,0);cube(arm,12,4,40,32,4+arm/2,18,0,.25);cube(arm,12,4,32,48,-4-arm/2,18,0);cube(arm,12,4,48,48,-4-arm/2,18,0,.25);cube(4,12,4,0,16,2,6,0);cube(4,12,4,0,32,2,6,0,.25);cube(4,12,4,16,48,-2,6,0);cube(4,12,4,0,48,-2,6,0,.25);}
    return root;
  }
  const root=new THREE.Group(),skin=new THREE.MeshLambertMaterial({color:'#f1d3b4'}),shirt=new THREE.MeshLambertMaterial({color:'#bdaccb'}),hair=new THREE.MeshLambertMaterial({color:'#68534a'});
  const cube=(w,h,d,x,y,z,mat)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat.clone());m.position.set(x,y,z);root.add(m);return m;};
  cube(8,8,8,0,28,0,skin);cube(8.2,1.6,8.2,0,31.5,0,hair);cube(1.2,3.6,8.1,3.7,29.4,0,hair);cube(1.2,3.6,8.1,-3.7,29.4,0,hair);
  cube(8,full?12:5,4,0,full?18:21.5,0,shirt);
  if(full){cube(3,12,4,-5.5,18,0,shirt);cube(3,12,4,5.5,18,0,shirt);cube(3.8,12,4,-2,6,0,hair);cube(3.8,12,4,2,6,0,hair);}
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;const ctx=canvas.getContext('2d');ctx.fillStyle='#493e36';ctx.fillRect(15,28,7,8);ctx.fillRect(42,28,7,8);ctx.fillRect(28,43,8,3);ctx.fillStyle='#eab4b0';ctx.fillRect(9,39,11,5);ctx.fillRect(44,39,11,5);const tex=new THREE.CanvasTexture(canvas);tex.magFilter=THREE.NearestFilter;tex.colorSpace=THREE.SRGBColorSpace;
  const face=new THREE.Mesh(new THREE.PlaneGeometry(8,8),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));face.position.set(0,28,-4.02);face.rotation.y=Math.PI;root.add(face);skin.dispose();shirt.dispose();hair.dispose();return root;
}
const sides=['east','west','up','down','south','north'];
export class GalleryViewer{
  constructor(container,catalog,{capture=false}={}){
    this.container=container;this.catalog=catalog;this.captureMode=capture;this.scene=new THREE.Scene();this.root=new THREE.Group();this.scene.add(this.root);
    this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'low-power'});this.renderer.setPixelRatio(capture?1:Math.min(devicePixelRatio,1.5));this.renderer.outputColorSpace=THREE.SRGBColorSpace;container.append(this.renderer.domElement);
    this.camera=new THREE.PerspectiveCamera(34,1,.1,3000);this.controls=new OrbitControls(this.camera,this.renderer.domElement);this.controls.enableDamping=false;this.controls.addEventListener('change',()=>this.draw());this.controls.maxPolarAngle=Math.PI*.9;
    this.scene.add(new THREE.AmbientLight(0xffffff,1.8));const sun=new THREE.DirectionalLight(0xfff2df,1.4);sun.position.set(-35,60,-40);this.scene.add(sun);
    this.frameCache=new Map();this.textureCache=new Map();this.animTextures=[];this.version=0;this.playing=true;this.rotating=false;this.visible=true;this.time=0;this.raf=0;this.avatarVisible=true;
    this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(container);this.onVisibility=()=>{if(document.hidden)this.pause();else if(this.visible)this.resume();};document.addEventListener('visibilitychange',this.onVisibility);this.resize();
  }
  resize(){const width=this.container.clientWidth||400,height=this.container.clientHeight||400;this.renderer.setSize(width,height,false);this.camera.aspect=width/height;this.camera.updateProjectionMatrix();if(this.entry)this.fit();}
  async texture(id,version){
    if(!this.textureCache.has(id))this.textureCache.set(id,(async()=>{
      const record=this.catalog.textures[id];if(!record)throw Error('텍스처 정보가 없어요.');const source=await new THREE.TextureLoader().loadAsync(assetUrl(record.url));source.colorSpace=THREE.SRGBColorSpace;source.magFilter=THREE.NearestFilter;source.minFilter=THREE.NearestFilter;
      if(version!==this.version){source.dispose();throw Error('cancelled');}
      const a=record.animation;if(!a)return source;
      const w=a.width||source.image.width,h=a.height||w,count=Math.floor(source.image.width/w)*Math.floor(source.image.height/h);const frames=(a.frames||Array.from({length:count},(_,i)=>i)).map(f=>typeof f==='number'?{index:f,ticks:a.frametime||1}:{index:f.index,ticks:f.time||a.frametime||1});
      const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const context=canvas.getContext('2d');context.imageSmoothingEnabled=false;const texture=new THREE.CanvasTexture(canvas);texture.magFilter=THREE.NearestFilter;texture.minFilter=THREE.NearestFilter;texture.colorSpace=THREE.SRGBColorSpace;
      this.animTextures.push({source,texture,context,w,h,frames,last:-1,duration:frames.reduce((n,f)=>n+f.ticks,0)});return texture;
    })());return this.textureCache.get(id);
  }
  async buildMesh(description,version){
    const elements=this.asset.geometry?.[description.geometry]||await geometryData(description.geometry);if(version!==this.version)throw Error('cancelled');
    const maps={};await Promise.all(Object.entries(description.textures).map(async([key,id])=>{maps[key]=await this.texture(id,version);}));
    if(version!==this.version)throw Error('cancelled');const buckets=new Map();
    for(const cube of elements){
      const from=new THREE.Vector3(...cube.from),to=new THREE.Vector3(...cube.to),size=to.clone().sub(from),middle=from.clone().add(to).multiplyScalar(.5);
      const box=new THREE.BoxGeometry(size.x,size.y,size.z).toNonIndexed(),uv=box.attributes.uv,positions=box.attributes.position,normals=box.attributes.normal;
      let matrix=new THREE.Matrix4().makeTranslation(...middle.toArray()),normalMatrix=new THREE.Matrix3();
      if(cube.rotation){const r=cube.rotation,pivot=new THREE.Vector3(...(r.origin||[8,8,8])),rotation=new THREE.Matrix4();if(r.axis)rotation.makeRotationAxis(new THREE.Vector3(r.axis==='x'?1:0,r.axis==='y'?1:0,r.axis==='z'?1:0),THREE.MathUtils.degToRad(r.angle));else rotation.makeRotationFromEuler(new THREE.Euler(...['x','y','z'].map(a=>THREE.MathUtils.degToRad(r[a]||0))));
        const scale=new THREE.Vector3(1,1,1);if(r.rescale&&r.axis){const factor=1/Math.cos(THREE.MathUtils.degToRad(r.angle));for(const axis of ['x','y','z'])if(axis!==r.axis)scale[axis]=factor;}
        matrix=new THREE.Matrix4().makeTranslation(...pivot.toArray()).multiply(rotation).multiply(new THREE.Matrix4().makeScale(...scale.toArray())).multiply(new THREE.Matrix4().makeTranslation(...middle.clone().sub(pivot).toArray()));
      }normalMatrix.getNormalMatrix(matrix);
      for(let side=0;side<6;side++){
        const face=cube.faces?.[sides[side]];if(!face)continue;const key=face.texture?.replace(/^#/,'');if(!maps[key])throw Error('텍스처 연결을 확인할 수 없어요.');if(!buckets.has(key))buckets.set(key,{p:[],n:[],uv:[]});const output=buckets.get(key),rect=face.uv||[0,0,16,16];
        for(let vertex=0;vertex<6;vertex++){const index=side*6+vertex,p=new THREE.Vector3().fromBufferAttribute(positions,index).applyMatrix4(matrix),normal=new THREE.Vector3().fromBufferAttribute(normals,index).applyMatrix3(normalMatrix).normalize();let u=uv.getX(index),v=1-uv.getY(index);for(let rotation=0;rotation<(face.rotation||0)/90;rotation++){const old=u;u=v;v=1-old;}output.p.push(p.x,p.y,p.z);output.n.push(normal.x,normal.y,normal.z);output.uv.push((rect[0]+(rect[2]-rect[0])*u)/16,1-(rect[1]+(rect[3]-rect[1])*v)/16);}
      }box.dispose();
    }
    const group=new THREE.Group();for(const [key,data]of buckets){const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(data.p,3));geometry.setAttribute('normal',new THREE.Float32BufferAttribute(data.n,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(data.uv,2));const material=new THREE.MeshLambertMaterial({map:maps[key],side:THREE.DoubleSide,alphaTest:.1});group.add(new THREE.Mesh(geometry,material));}
    const wrapper=new THREE.Group();group.position.set(-8,-8,-8);wrapper.add(group);
    if(this.entry.kind==='cosmetic'){
      const t=description.head||{};wrapper.scale.set(...(t.scale||[1,1,1]).map(v=>v*.625));wrapper.rotation.set(...(t.rotation||[0,0,0]).map(THREE.MathUtils.degToRad));const offset=(t.translation||[0,0,0]).map(v=>v*.625);wrapper.position.set(offset[0],28+offset[1],offset[2]);
    }else{wrapper.scale.set(...this.entry.dimensions);const offset=this.entry.offset||[0,0,0];wrapper.position.set(offset[0]*16,(offset[1]+this.entry.dimensions[1]/2)*16,offset[2]*16);}
    return wrapper;
  }
  async frame(index,version){
    const refs=this.asset.timeline[index]||[],key=refs.join('|');
    if(!this.frameCache.has(key))this.frameCache.set(key,(async()=>{const group=new THREE.Group();try{for(const ref of refs)group.add(await this.buildMesh(this.asset.meshes[ref],version));return group;}catch(error){disposeGroup(group);throw error;}})());
    const group=await this.frameCache.get(key);if(version!==this.version)throw Error('cancelled');
    if(this.frameCache.size>18){for(const [old,promise]of this.frameCache){if(old===key)continue;this.frameCache.delete(old);promise.then(g=>{if(g!==this.current){g.removeFromParent();disposeGroup(g);}}).catch(()=>{});break;}}
    return group;
  }
  async load(entry,variant=null){
    this.pause();const version=++this.version;this.clear();this.entry=entry;this.time=0;this.lastFrame=-1;this.playing=true;
    const asset=await jsonResource(variant?.scene||entry.scene);if(version!==this.version)return;this.asset=asset;
    const first=asset.previewFrame||0;this.time=first*asset.step;
    this.current=await this.frame(first,version);if(version!==this.version)return;this.root.add(this.current);this.lastFrame=first;
    if(!this.playerPromise)this.playerPromise=(async()=>{const response=await fetch(assetUrl('assets/player.json'));if(!response.ok)throw Error('BlissingWu 스킨 정보를 불러오지 못했어요.');this.profile=await response.json();this.playerTexture=await new THREE.TextureLoader().loadAsync(assetUrl(this.profile.skin));this.playerTexture.colorSpace=THREE.SRGBColorSpace;this.playerTexture.magFilter=THREE.NearestFilter;this.playerTexture.minFilter=THREE.NearestFilter;})();
    await this.playerPromise;if(version!==this.version)return;
    this.avatar=mannequin(entry.kind==='furniture',this.playerTexture,this.profile.model==='slim');this.avatar.visible=entry.kind==='cosmetic';if(entry.kind==='furniture'){this.avatar.position.x=-entry.dimensions[0]*8-9;this.avatar.scale.setScalar(.9);}this.root.add(this.avatar);this.avatarVisible=this.avatar.visible;
    if(!this.captureMode){const grid=new THREE.GridHelper(160,10,0xdccbc0,0xe9ddd1);grid.material.transparent=true;grid.material.opacity=.45;grid.position.y=-.03;this.grid=grid;this.scene.add(grid);}
    this.fit();this.draw();if(!this.captureMode)this.resume();
  }
  clear(){
    this.current?.removeFromParent();for(const promise of this.frameCache.values())promise.then(group=>{group.removeFromParent();disposeGroup(group);}).catch(()=>{});this.frameCache.clear();this.current=null;
    if(this.avatar){this.avatar.traverse(o=>{if(o.material?.map&&o.material.map!==this.playerTexture)o.material.map.dispose();});this.avatar.removeFromParent();disposeGroup(this.avatar);this.avatar=null;}
    if(this.grid){this.grid.removeFromParent();disposeGroup(this.grid);this.grid=null;}
    for(const promise of this.textureCache.values())promise.then(t=>t.dispose()).catch(()=>{});this.textureCache.clear();for(const a of this.animTextures){a.source.dispose();a.texture.dispose();}this.animTextures=[];
  }
  fit(){
    if(!this.current)return;const bounds=new THREE.Box3().setFromObject(this.current);if(this.avatar?.visible)bounds.union(new THREE.Box3().setFromObject(this.avatar));if(bounds.isEmpty())bounds.setFromCenterAndSize(new THREE.Vector3(0,28,0),new THREE.Vector3(16,16,16));
    this.center=bounds.getCenter(new THREE.Vector3());const size=bounds.getSize(new THREE.Vector3());const largest=Math.max(size.y,size.x/Math.max(.5,this.camera.aspect),size.z,8);this.distance=largest/(2*Math.tan(THREE.MathUtils.degToRad(17)))*1.25;this.view('angle');
  }
  view(name){if(!this.center)return;const vector=name==='front'?[0,.05,-1]:name==='back'?[0,.1,1]:[.8,.45,-1];this.camera.position.copy(this.center).add(new THREE.Vector3(...vector).normalize().multiplyScalar(this.distance));this.controls.target.copy(this.center);this.controls.update();this.draw();}
  toggleAvatar(){if(!this.avatar)return false;this.avatar.visible=!this.avatar.visible;this.fit();return this.avatar.visible;}
  draw(){for(const a of this.animTextures){let ticks=(this.time*20)%a.duration,index=0;while(index<a.frames.length-1&&ticks>=a.frames[index].ticks){ticks-=a.frames[index].ticks;index++;}if(a.last===index)continue;a.last=index;const number=a.frames[index].index,columns=a.source.image.width/a.w;a.context.clearRect(0,0,a.w,a.h);a.context.drawImage(a.source.image,(number%columns)*a.w,Math.floor(number/columns)*a.h,a.w,a.h,0,0,a.w,a.h);a.texture.needsUpdate=true;}this.renderer.render(this.scene,this.camera);}
  resume(){this.visible=true;if(this.raf||this.captureMode)return;let last=performance.now();const update=async now=>{this.raf=0;if(!this.visible||document.hidden)return;const dt=Math.min(.1,(now-last)/1000);last=now;if(this.playing)this.time+=dt;
      if(this.rotating&&this.center){const delta=this.camera.position.clone().sub(this.center).applyAxisAngle(new THREE.Vector3(0,1,0),dt*.3);this.camera.position.copy(this.center).add(delta);this.controls.update();}
      if(this.asset&&this.playing){const frame=Math.floor(this.time/this.asset.step)%this.asset.timeline.length;if(frame!==this.lastFrame&&!this.loadingFrame){this.loadingFrame=true;const version=this.version;this.frame(frame,version).then(group=>{if(version!==this.version)return;this.current?.removeFromParent();this.current=group;this.root.add(group);this.lastFrame=frame;}).catch(error=>{if(version===this.version&&error.message!=='cancelled')this.onError?.(error);}).finally(()=>{this.loadingFrame=false;});}}
      this.draw();this.raf=requestAnimationFrame(update);};this.raf=requestAnimationFrame(update);}
  pause(){this.visible=false;cancelAnimationFrame(this.raf);this.raf=0;}
  dispose(){this.pause();this.version++;this.clear();this.playerTexture?.dispose();this.resizeObserver.disconnect();this.controls.dispose();document.removeEventListener('visibilitychange',this.onVisibility);this.renderer.dispose();this.renderer.forceContextLoss();this.container.replaceChildren();}
  screenshot(){this.draw();return this.renderer.domElement.toDataURL('image/webp',.88);}
}
