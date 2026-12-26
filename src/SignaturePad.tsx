import {useEffect,useRef} from 'react';
import {Eraser} from 'lucide-react';
// Finger or mouse signature; the result is a small PNG (at most 600 px wide) so it fits into one document.
export default function SignaturePad({value,onChange,disabled}:{value:string,onChange:(png:string)=>void,disabled?:boolean}){
 const canvas=useRef<HTMLCanvasElement>(null),drawing=useRef(false),drawn=useRef(false),last=useRef<{x:number,y:number}|null>(null);
 useEffect(()=>{
  const c=canvas.current!;const resize=()=>{const r=c.getBoundingClientRect(),ratio=window.devicePixelRatio||1;c.width=Math.round(r.width*ratio);c.height=Math.round(r.height*ratio);const ctx=c.getContext('2d')!;ctx.scale(ratio,ratio);ctx.lineWidth=2.4;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#1d2f2a';drawn.current=false;onChange('');};
  resize();const observer=new ResizeObserver(()=>{if(!drawn.current)resize();});observer.observe(c);return()=>observer.disconnect();
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[]);
 const point=(e:React.PointerEvent)=>{const r=canvas.current!.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};};
 function start(e:React.PointerEvent){if(disabled)return;e.preventDefault();canvas.current!.setPointerCapture(e.pointerId);drawing.current=true;last.current=point(e);const ctx=canvas.current!.getContext('2d')!;ctx.beginPath();ctx.arc(last.current.x,last.current.y,1.2,0,Math.PI*2);ctx.fillStyle='#1d2f2a';ctx.fill();drawn.current=true;}
 function move(e:React.PointerEvent){if(!drawing.current||!last.current)return;e.preventDefault();const p=point(e),ctx=canvas.current!.getContext('2d')!;ctx.beginPath();ctx.moveTo(last.current.x,last.current.y);ctx.lineTo(p.x,p.y);ctx.stroke();last.current=p;}
 function end(){if(!drawing.current)return;drawing.current=false;last.current=null;onChange(exportPng(canvas.current!));}
 function clear(){const c=canvas.current!,ctx=c.getContext('2d')!;ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,c.width,c.height);ctx.restore();drawn.current=false;onChange('');}
 return <div className="signature">
  <canvas ref={canvas} className={'signature-pad'+(value?' signed':'')} aria-label="Unterschriftsfeld: hier mit dem Finger unterschreiben" role="img" onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onPointerLeave={end}/>
  <div className="signature-foot"><span>{value?'Unterschrieben':'Hier mit dem Finger unterschreiben'}</span><button type="button" className="btn" disabled={disabled||!value} onClick={clear}><Eraser size={16}/>Löschen</button></div>
 </div>;
}
function exportPng(c:HTMLCanvasElement){
 const scale=Math.min(1,600/c.width),out=document.createElement('canvas');out.width=Math.max(1,Math.round(c.width*scale));out.height=Math.max(1,Math.round(c.height*scale));
 const ctx=out.getContext('2d')!;ctx.fillStyle='#fff';ctx.fillRect(0,0,out.width,out.height);ctx.drawImage(c,0,0,out.width,out.height);
 return out.toDataURL('image/png');
}
