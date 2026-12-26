import {useEffect,useState} from 'react';
import {daysInMonth,validDate} from './registration';
const months=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
// Three plain lists (day, month, year) instead of the calendar: older parents on Android could not find the year in it.
export default function DateSelect({label,value,onChange,newestYear,oldestYear=1920,disabled}:{label:string,value:string,onChange:(v:string)=>void,newestYear:number,oldestYear?:number,disabled?:boolean}){
 const split=(v:string)=>validDate(v)?v.split('-').map(Number):[0,0,0];
 const [[y,m,d],setParts]=useState(()=>split(value));
 useEffect(()=>{if(validDate(value)&&value!==join(y,m,d))setParts(split(value));if(!value&&validDate(join(y,m,d)))setParts([0,0,0]);},[value]);// eslint-disable-line react-hooks/exhaustive-deps
 function join(yy:number,mm:number,dd:number){return yy&&mm&&dd?`${yy}-${String(mm).padStart(2,'0')}-${String(dd).padStart(2,'0')}`:'';}
 function set(yy:number,mm:number,dd:number){
  // 29 February stays possible until a non-leap year is chosen.
  if(dd&&mm&&dd>daysInMonth(yy||2024,mm))dd=0;
  setParts([yy,mm,dd]);onChange(join(yy,mm,dd));
 }
 const years=Array.from({length:Math.max(0,newestYear-oldestYear+1)},(_,i)=>newestYear-i);
 const days=Array.from({length:m?daysInMonth(y||2024,m):31},(_,i)=>i+1);
 return <fieldset className="date-select" disabled={disabled}><legend>{label}</legend><div className="date-select-row">
  <select aria-label={label+': Tag'} value={d||''} onChange={e=>set(y,m,Number(e.target.value))}><option value="">Tag</option>{days.map(n=><option key={n} value={n}>{n}.</option>)}</select>
  <select aria-label={label+': Monat'} value={m||''} onChange={e=>set(y,Number(e.target.value),d)}><option value="">Monat</option>{months.map((name,i)=><option key={i} value={i+1}>{name}</option>)}</select>
  <select aria-label={label+': Jahr'} value={y||''} onChange={e=>set(Number(e.target.value),m,d)}><option value="">Jahr</option>{years.map(n=><option key={n} value={n}>{n}</option>)}</select>
 </div></fieldset>;
}
