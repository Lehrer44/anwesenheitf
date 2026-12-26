import {useEffect,useRef,useState} from 'react';
import {MapPin} from 'lucide-react';
// Suggestions for Berlin addresses from Photon (OpenStreetMap, komoot). Only the typed text is sent, never names.
export type AddressPick={street:string,zip:string,city:string,complete:boolean};
type Suggestion=AddressPick&{key:string,label:string,detail:string};
const berlin='13.0883,52.3383,13.7612,52.6755';
export async function berlinAddresses(text:string,signal?:AbortSignal):Promise<Suggestion[]>{
 const url=`https://photon.komoot.io/api/?q=${encodeURIComponent(text)}&lang=de&limit=8&bbox=${berlin}&layer=house&layer=street`;
 const res=await fetch(url,{signal});if(!res.ok)throw Error('Adressvorschläge nicht verfügbar.');
 const data=await res.json(),seen=new Set<string>(),out:Suggestion[]=[];
 for(const f of Array.isArray(data?.features)?data.features:[]){
  const p=f?.properties||{},road=String(p.street||(p.type==='street'?p.name:'')||'').trim(),number=String(p.housenumber||'').trim();
  if(!road||(p.city!=='Berlin'&&p.state!=='Berlin'))continue;
  const street=number?road+' '+number:road,zip=/^\d{5}$/.test(String(p.postcode||''))?String(p.postcode):'',key=street+'|'+zip;
  if(seen.has(key))continue;seen.add(key);
  out.push({key,street,zip,city:'Berlin',complete:!!number,label:street,detail:[zip,'Berlin',p.district].filter(Boolean).join(' · ')});
 }
 return out.slice(0,6);
}
export default function AddressInput({value,onChange,onPick,disabled}:{value:string,onChange:(v:string)=>void,onPick:(a:AddressPick)=>void,disabled?:boolean}){
 const [list,setList]=useState<Suggestion[]>([]),[open,setOpen]=useState(false),[active,setActive]=useState(-1),typed=useRef(false),input=useRef<HTMLInputElement>(null);
 useEffect(()=>{
  const q=value.trim();if(!typed.current||q.length<3){setList([]);return;}
  const ctl=new AbortController(),timer=setTimeout(()=>{berlinAddresses(q,ctl.signal).then(l=>{setList(l);setActive(-1);setOpen(true);}).catch(()=>setList([]));},300);
  return ()=>{clearTimeout(timer);ctl.abort();};
 },[value]);
 function pick(s:Suggestion){
  typed.current=false;setOpen(false);setList([]);
  // A street without house number keeps the cursor in the field for the number.
  onPick({street:s.complete?s.street:s.street+' ',zip:s.zip,city:s.city,complete:s.complete});
  if(!s.complete)setTimeout(()=>{input.current?.focus();},0);
 }
 const shown=open&&list.length>0;
 return <div className="address-input">
  <label>Straße und Hausnummer<input ref={input} maxLength={150} dir="auto" autoComplete="off" disabled={disabled} role="combobox" aria-expanded={shown} aria-controls="address-list" aria-autocomplete="list"
   value={value} onChange={e=>{typed.current=true;onChange(e.target.value);}} onBlur={()=>setTimeout(()=>setOpen(false),200)} onFocus={()=>list.length&&setOpen(true)}
   onKeyDown={e=>{if(!shown)return;if(e.key==='ArrowDown'){e.preventDefault();setActive(i=>Math.min(list.length-1,i+1));}else if(e.key==='ArrowUp'){e.preventDefault();setActive(i=>Math.max(0,i-1));}else if(e.key==='Enter'&&active>=0){e.preventDefault();pick(list[active]);}else if(e.key==='Escape')setOpen(false);}}/></label>
  {shown&&<ul className="address-list" id="address-list" role="listbox">{list.map((s,i)=><li key={s.key} role="option" aria-selected={i===active}><button type="button" onMouseDown={e=>e.preventDefault()} onClick={()=>pick(s)}><MapPin size={16}/><span><strong dir="auto">{s.label}</strong><small>{s.detail}{!s.complete&&' · Hausnummer danach eintippen'}</small></span></button></li>)}</ul>}
  <small className="address-note">Tippen Sie Straße und Hausnummer; passende Berliner Adressen erscheinen darunter.</small>
 </div>;
}
