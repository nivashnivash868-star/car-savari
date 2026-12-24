// Canvas fallback for devices without WebGL 2. Uses the same camera and articulated
// meshes. A small depth buffer and a single shaded pass keep the main thread free
// between interactions. The final stationary view renders at higher resolution.
import * as T from 'three'
const clamp=(x:number)=>x>1?1:x<0?0:x
const strip=(v:number,w:number)=>{const s=clamp(1-Math.abs(v)/w);return s*s*(3-2*s)}
const srgbToLin=Float32Array.from({length:256},(_,i)=>{const c=i/255;return c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4)})
const display=Uint8Array.from({length:4096},(_,i)=>{const x=i/1024,m=x*(2.51*x+.03)/(x*(2.43*x+.59)+.14);return Math.round(255*clamp(m<=.0031308?12.92*m:1.055*Math.pow(m,1/2.4)-.055))})
const toDisplay=(v:number)=>display[Math.max(0,Math.min(4095,v*1024|0))]
type Texels={pixels:Uint8ClampedArray;width:number;height:number}
const textures=new WeakMap<T.Texture,Texels>()
function texels(t:T.Texture|null){
 if(!t||!t.image)return
 const cached=textures.get(t);if(cached)return cached
 const img=t.image as HTMLImageElement
 const c=document.createElement('canvas')
 c.width=Math.min(img.width,1024);c.height=Math.min(img.height,1024)
 const cx=c.getContext('2d')!;cx.drawImage(img,0,0,c.width,c.height)
 const data={pixels:cx.getImageData(0,0,c.width,c.height).data,width:c.width,height:c.height}
 textures.set(t,data);return data
}
export function software(canvas:HTMLCanvasElement){
 const ctx=canvas.getContext('2d')!
 let image:ImageData,depth:Float32Array,projected=new Float32Array(0)
 const mv=new T.Matrix4()
 const normal=new T.Matrix3()
 const corners=[[-.92,-2.28],[.92,-2.28],[.92,2.28],[-.92,2.28]].map(([x,z])=>new T.Vector3(x,.012,z))
 function draw(model:T.Group,camera:T.PerspectiveCamera,fast:boolean){
  const aspect=camera.aspect
  const limit=fast?940:1900
  const w=Math.round(Math.min(limit,limit*aspect)),h=Math.max(1,Math.round(w/aspect))
  if(!image||canvas.width!==w||canvas.height!==h){
   canvas.width=w;canvas.height=h;image=ctx.createImageData(w,h);depth=new Float32Array(w*h)
  }
  const data=image.data;data.fill(0);depth.fill(0)
  camera.updateMatrixWorld();model.updateMatrixWorld()
  const focal=camera.projectionMatrix.elements[5]*h/2
  const camWorld=camera.matrixWorld.elements
  function mesh(o:T.Mesh){
   const geo=o.geometry as T.BufferGeometry
   const pos=geo.attributes.position.array,nor=geo.attributes.normal.array
   if(projected.length<pos.length*3)projected=new Float32Array(pos.length*3)
   const uvs=geo.attributes.uv?.array,ind=geo.index?.array,pt=projected
   mv.multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld)
   normal.getNormalMatrix(mv)
   const m=mv.elements,n=normal.elements
   for(let k=0,r=0;k<pos.length;k+=3,r+=8){
    const x=pos[k],y=pos[k+1],z=pos[k+2]
    const d=-1/(x*m[2]+y*m[6]+z*m[10]+m[14])
    pt[r]=(x*m[0]+y*m[4]+z*m[8]+m[12])*focal*d+w*.5
    pt[r+1]=h*.5-(x*m[1]+y*m[5]+z*m[9]+m[13])*focal*d
    pt[r+2]=d
    const X=nor[k],Y=nor[k+1],Z=nor[k+2]
    pt[r+3]=X*n[0]+Y*n[3]+Z*n[6]
    pt[r+4]=X*n[1]+Y*n[4]+Z*n[7]
    pt[r+5]=X*n[2]+Y*n[5]+Z*n[8]
    if(uvs){pt[r+6]=uvs[(r>>2)];pt[r+7]=uvs[(r>>2)+1]}
   }
   const mat=o.material as T.MeshPhysicalMaterial
   const name=mat.name.toLowerCase(), glass=mat.transparent&&mat.opacity<.62&&!name.includes('red')
   const color=mat.color
   let R=color.r,G=color.g,B=color.b
   const paint=mat.clearcoat===1,texture=texels(mat.map)
   
   
   const metal=mat.metalness,led=name.includes('turn_signal')
   const gloss=paint?1:glass?.62:name.includes('rim')||name.includes('metal')?.73:.07+.53*metal
   if(glass){R=.018;G=.025;B=.035}
   if(led){R=.9;G=.94;B=1}
   const count=ind?ind.length:pos.length/3
   for(let k=0;k<count;k+=3){
    const a=(ind?ind[k]:k)*8,b=(ind?ind[k+1]:k+1)*8,c=(ind?ind[k+2]:k+2)*8
    const x0=pt[a],y0=pt[a+1],x1=pt[b],y1=pt[b+1],x2=pt[c],y2=pt[c+1]
    const det=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0)
    if((model.name==="458"?det>-.025:Math.abs(det)<.025)||pt[a+2]<=0||pt[b+2]<=0||pt[c+2]<=0)continue
    const left=Math.max(0,Math.ceil(Math.min(x0,x1,x2))),right=Math.min(w-1,Math.max(x0,x1,x2)|0)
    const top=Math.max(0,Math.ceil(Math.min(y0,y1,y2))),bottom=Math.min(h-1,Math.max(y0,y1,y2)|0)
    if(left>right||top>bottom)continue
    const dx1=(y2-y0)/det,dx2=(y0-y1)/det,dy1=(x0-x2)/det,dy2=(x1-x0)/det
    for(let j=top;j<=bottom;j++){
     let t=(left-x0)*dx1+(j-y0)*dy1,u=(left-x0)*dx2+(j-y0)*dy2
     for(let i=left;i<=right;i++,t+=dx1,u+=dx2){
      const q=1-t-u
      if(t<-.00001||u<-.00001||q<-.00001)continue
      const d=q*pt[a+2]+t*pt[b+2]+u*pt[c+2],ix=j*w+i
      if(d<=depth[ix])continue
      depth[ix]=d
      let nx=q*pt[a+3]+t*pt[b+3]+u*pt[c+3],ny=q*pt[a+4]+t*pt[b+4]+u*pt[c+4],nz=q*pt[a+5]+t*pt[b+5]+u*pt[c+5]
      const len=1/Math.sqrt(nx*nx+ny*ny+nz*nz+.00001)
      nx*=len;ny*=len;nz*=len
      const vx=(i-w*.5)/focal,vy=(h*.5-j)/focal
      if(nz-vx*nx-vy*ny<0){nx=-nx;ny=-ny;nz=-nz}
      const dot=clamp((nz-vx*nx-vy*ny)/Math.sqrt(1+vx*vx+vy*vy))
      // World-space studio illumination: highlights no longer follow the view camera.
      const invView=1/Math.sqrt(1+vx*vx+vy*vy)
      const rx=2*dot*nx+vx*invView,ry=2*dot*ny+vy*invView,rz=2*dot*nz-invView
      const wx=rx*camWorld[0]+ry*camWorld[4]+rz*camWorld[8]
      const wy=rx*camWorld[1]+ry*camWorld[5]+rz*camWorld[9]
      const wz=rx*camWorld[2]+ry*camWorld[6]+rz*camWorld[10]
      const nwx=nx*camWorld[0]+ny*camWorld[4]+nz*camWorld[8]
      const nwy=nx*camWorld[1]+ny*camWorld[5]+nz*camWorld[9]
      const nwz=nx*camWorld[2]+ny*camWorld[6]+nz*camWorld[10]
      const smooth=paint?.17:glass?.13:.18+mat.roughness*.23
      const ceiling=strip(wy-.94,.17+smooth)*clamp((.93-Math.abs(wx))/.36)
      const sides=strip(Math.abs(wx)-.88,smooth)*clamp((wy+.18)*2.5)*clamp((1.02-Math.abs(wz))/.3)
      const ends=strip(Math.abs(wz)-.9,.20+smooth)*clamp((wy+.08)*2.6)
      const light=.09+ceiling*2.6+sides*1.65+ends*.91
      const fresnel=.04+.96*Math.pow(1-dot,5)
      const diffuse=.17+.51*Math.max(0,nwy)+.61*Math.max(0,-nwx*.50+nwy*.72-nwz*.48)
      const diff=led?1.3:diffuse*(1-metal*.55)
      const spec=gloss*light*(paint?.105+fresnel*.46:glass?.26+fresnel*.43:.09+fresnel*.35)
      let r=R,g=G,bcol=B
      if(texture&&uvs){
       const s=pt[a+6]*q+pt[b+6]*t+pt[c+6]*u,v=pt[a+7]*q+pt[b+7]*t+pt[c+7]*u
       const ii=((Math.floor((v-Math.floor(v))*texture.height)*texture.width+Math.floor((s-Math.floor(s))*texture.width))<<2)
       r*=srgbToLin[texture.pixels[ii]];g*=srgbToLin[texture.pixels[ii+1]];bcol*=srgbToLin[texture.pixels[ii+2]]
      }
      const target=ix*4,blend=glass&&data[target+3]?.37:0
      const energy=(component:number)=>diff*component+spec*(1-metal*.45+component*metal*.8)+light*component*(paint?.31:metal*.2)
      data[target]=toDisplay(energy(r))*(1-blend)+blend*data[target]
      data[target+1]=toDisplay(energy(g))*(1-blend)+blend*data[target+1]
      data[target+2]=toDisplay(energy(bcol))*(1-blend)+blend*data[target+2]
      data[target+3]=255
     }
    }
   }
  }
  const glass:T.Mesh[]=[]
  model.traverse(o=>{if(o instanceof T.Mesh&&o.visible){if(o.material.transparent)glass.push(o);else mesh(o)}})
  glass.forEach(mesh)
  ctx.putImageData(image,0,0)
  ctx.save();ctx.globalCompositeOperation='destination-over'
  for(const [blur,opacity,scale] of [[.009,.84,.93],[.034,.8,1.1]]){
   ctx.filter='blur('+Math.ceil(w*blur)+'px)';ctx.fillStyle='rgba(0,0,0,'+opacity+')'
   ctx.beginPath()
   for(const corner of corners){const v=corner.clone().multiplyScalar(scale).project(camera);ctx.lineTo(w*(1+v.x)/2,h*(1-v.y)/2)}
   ctx.closePath();ctx.fill()
  }
  ctx.restore()
 }
 return draw
}
