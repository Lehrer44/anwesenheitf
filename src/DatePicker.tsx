import {useEffect,useRef,useState} from 'react';
import {Check,ChevronDown} from 'lucide-react';

const weekdays=['So','Mo','Di','Mi','Do','Fr','Sa'];
// Short form with a two-digit year, e.g. "Sa 19.12.26".
export const shortDay=(date:string)=>weekdays[new Date(date+'T12:00:00Z').getUTCDay()]+' '+date.slice(8)+'.'+date.slice(5,7)+'.'+date.slice(2,4);
export type DateChoice={date:string,cancelled?:string};
// A native select needs "Fertig" on iPhones; this list closes as soon as a date is tapped
// and the button is only as wide as the chosen date.
export default function DatePicker({choices,value,onChange,disabled,placeholder='Termin wählen',className=''}:{choices:DateChoice[],value:string,onChange:(date:string)=>void,disabled?:boolean,placeholder?:string,className?:string}){
 const [open,setOpen]=useState(false),root=useRef<HTMLDivElement>(null),list=useRef<HTMLUListElement>(null);
 const label=(d:DateChoice)=>shortDay(d.date)+(d.cancelled?' · Ausfall':'');
 const current=choices.find(d=>d.date===value);
 useEffect(()=>{
  if(!open)return;
  const outside=(e:PointerEvent)=>{if(!root.current?.contains(e.target as Node))setOpen(false);};
  document.addEventListener('pointerdown',outside);
  const chosen=list.current?.querySelector<HTMLElement>('[aria-selected="true"]')||list.current?.querySelector<HTMLElement>('[role="option"]');
  chosen?.scrollIntoView({block:'nearest'});chosen?.focus();
  return()=>document.removeEventListener('pointerdown',outside);
 },[open]);
 function pick(date:string){setOpen(false);root.current?.querySelector('button')?.focus();if(date!==value)onChange(date);}
 function keys(e:React.KeyboardEvent){
  const options=[...list.current?.querySelectorAll<HTMLElement>('[role="option"]')||[]],i=options.indexOf(document.activeElement as HTMLElement);
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();setOpen(false);root.current?.querySelector('button')?.focus();}
  else if(e.key==='ArrowDown'){e.preventDefault();options[Math.min(i+1,options.length-1)]?.focus();}
  else if(e.key==='ArrowUp'){e.preventDefault();options[Math.max(i-1,0)]?.focus();}
  else if(e.key==='Tab')setOpen(false);
 }
 return <div className={'date-picker '+className} ref={root}>
  <button type="button" className="date-picker-button" aria-label={'Termin wählen'+(current?': '+label(current):'')} aria-haspopup="listbox" aria-expanded={open} disabled={disabled||!choices.length} onClick={()=>setOpen(!open)}><span>{current?label(current):placeholder}</span><ChevronDown size={16} aria-hidden="true"/></button>
  {open&&<ul className="date-picker-list" role="listbox" aria-label="Termin wählen" ref={list} onKeyDown={keys}>{choices.map(d=><li key={d.date} role="option" tabIndex={-1} aria-selected={d.date===value} className={d.cancelled?'cancelled':undefined} onClick={()=>pick(d.date)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(d.date);}}}><span>{label(d)}</span>{d.date===value&&<Check size={15} aria-hidden="true"/>}</li>)}</ul>}
 </div>;
}
