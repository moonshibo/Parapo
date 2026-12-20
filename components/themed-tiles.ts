import L from 'leaflet'

// Recolor the base tiles only. Keep labels legible and keep transit overlays independent.
export function themedTiles(dark:boolean){
  const palette=new Map<number,number[]>()
  function color(r:number,g:number,b:number){
    const key=(r<<16)|(g<<8)|b
    let pixel=palette.get(key)
    if(pixel)return pixel
    const light=(.299*r+.587*g+.114*b)/255
    const water=b>r+8 && g>r+7 && b>=g-8
    const green=g>r+4 && g>b+9
    const artery=r>211 && g>=132 && b<206 && r-b>=34 && g<=r+10
    if(artery){pixel=dark?[179,151,88]:[255,227,153]}
    else if(dark){
      const shade=(1-light)**1.45
      pixel=water?[30,76,104]:green?[31,72,64]:[23+185*shade,40+178*shade,60+168*shade]
    }else if(water||green){pixel=[r,g,b]}
    else{const n=light*255;pixel=[n+1,n,n-2]}
    palette.set(key,pixel)
    return pixel
  }
  class BaseTiles extends L.GridLayer{
    createTile(coords:L.Coords,done:L.DoneCallback){
      const canvas=document.createElement('canvas')
      canvas.width=canvas.height=256
      const img=new Image()
      img.crossOrigin='anonymous'
      img.onload=()=>{
        const ctx=canvas.getContext('2d')
        if(ctx){
          ctx.drawImage(img,0,0,256,256)
          try{
            const frame=ctx.getImageData(0,0,256,256),p=frame.data
            for(let i=0;i<p.length;i+=4){
              const rgb=color(p[i],p[i+1],p[i+2])
              p[i]=rgb[0];p[i+1]=rgb[1];p[i+2]=rgb[2]
            }
            ctx.putImageData(frame,0,0)
          }catch{/* Keep the original tile if the browser restricts pixel access. */}
        }
        done(undefined,canvas)
      }
      img.onerror=()=>done(new Error('Tile unavailable'),canvas)
      img.src='https://tile.openstreetmap.org/'+coords.z+'/'+coords.x+'/'+coords.y+'.png'
      return canvas
    }
  }
  return new BaseTiles({maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'})
}
