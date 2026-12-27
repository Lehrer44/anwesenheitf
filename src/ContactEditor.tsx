import {useMemo,useState} from 'react';
import {Plus,Search,Trash2,Users,X} from 'lucide-react';
import {ageLabel,validDate,cleanChild,contactProblem,emptyFamily,fullName,maxPhones,signaturePrefix,splitName,type Child,type Family} from './registration';
import type {Student} from './model';
import AddressInput from './AddressInput';
import DateSelect from './DateSelect';
type Pupil={id:string,name:string,group:string,birthday?:string};
// Contact data of one pupil; parents, phones and address belong to the family and apply to all linked siblings.
export default function ContactEditor({student,family,families,pupils,today,onSave,onOpen,onClose}:{student:Student,family:Family|null,families:Family[],pupils:Pupil[],today:string,onSave:(family:Family,name:string,released:string[])=>Promise<boolean>,onOpen:(id:string)=>void,onClose:()=>void}){
 const [child,setChild]=useState<Child>(()=>family?.children[student.id]||{...splitName(student.name),gender:'',birthday:''});
 const [data,setData]=useState(()=>family?{mother:family.mother,father:family.father,phones:family.phones.length?family.phones:[{label:'',number:''}],street:family.street,zip:family.zip,city:family.city}:emptyFamily());
 const initialSiblings=useMemo(()=>family?Object.keys(family.children).filter(id=>id!==student.id&&pupils.some(p=>p.id===id)):[],[family,student.id,pupils]);
 const [siblings,setSiblings]=useState<string[]>(initialSiblings),[picking,setPicking]=useState(false),[query,setQuery]=useState(''),[picked,setPicked]=useState<string[]>([]);
 const [err,setErr]=useState(''),[busy,setBusy]=useState(false);
 const pupil=(id:string)=>pupils.find(p=>p.id===id);
 const familyOf=(id:string)=>families.find(f=>id in f.children);
 const own=(id:string)=>{const f=familyOf(id);return !!f&&f.id!==family?.id;};
 const setPhone=(i:number,change:Partial<Family['phones'][number]>)=>setData(f=>({...f,phones:f.phones.map((p,k)=>k===i?{...p,...change}:p)}));
 const dirty=JSON.stringify(siblings)!==JSON.stringify(initialSiblings)||JSON.stringify(child)!==JSON.stringify(family?.children[student.id]||{...splitName(student.name),gender:'',birthday:''});
 const candidates=pupils.filter(p=>p.id!==student.id&&!siblings.includes(p.id)&&(!query.trim()||(p.name+' '+p.group).toLowerCase().includes(query.trim().toLowerCase())));
 function addPicked(){setSiblings(list=>[...list,...picked.filter(id=>!list.includes(id))]);setPicked([]);setPicking(false);setQuery('');}
 async function save(e:React.FormEvent){
  e.preventDefault();
  const problem=(child.first.trim()&&child.last.trim()?'':'Bitte Vor- und Nachnamen eingeben.')||(child.birthday&&!validDate(child.birthday)?'Bitte den Geburtstag vollständig auswählen (Tag, Monat und Jahr).':'')||contactProblem(data);
  if(problem){setErr(problem);return;}
  const added=siblings.filter(id=>!initialSiblings.includes(id)),replaced=added.filter(own);
  if(replaced.length&&!confirm(`${replaced.map(id=>pupil(id)?.name).join(', ')} ${replaced.length===1?'hat':'haben'} bereits eigene Kontaktdaten. Diese werden durch die Familiendaten ersetzt. Fortfahren?`))return;
  setBusy(true);setErr('');
  // Added siblings keep their own name, gender and birthday; without contact data the name is split.
  const childOf=(id:string)=>familyOf(id)?.children[id]||{...splitName(pupil(id)?.name||''),gender:'' as const,birthday:pupil(id)?.birthday||''};
  const children:Record<string,Child>={[student.id]:cleanChild(child),...Object.fromEntries(siblings.map(id=>[id,family?.children[id]||childOf(id)]))};
  const next:Family={id:family?.id||crypto.randomUUID(),...data,children,signature:family?.signature||'',consent:family?.consent||'',signedAt:family?.signedAt||''};
  try{if(await onSave(next,fullName(child),initialSiblings.filter(id=>!siblings.includes(id))))onClose();}catch(x){setErr((x as Error).message);}finally{setBusy(false);}
 }
 const label=(p?:Pupil)=>p?<><span dir="auto">{p.name}</span>{p.birthday&&validDate(p.birthday)&&<span className="name-age"> ({ageLabel(p.birthday,today).replace(/ Jahre?$/,'')})</span>}</>:null;
 return <div className="modal-backdrop" onClick={e=>{if(e.target===e.currentTarget&&!busy)onClose();}}><section className="modal registration-modal contact-editor" role="dialog" aria-modal="true" aria-labelledby="contact-title">
  <button className="close" disabled={busy} onClick={onClose} aria-label="Dialog schließen"><X/></button>
  <h2 id="contact-title">Kontaktdaten</h2>
  <form onSubmit={save} noValidate>
   <fieldset className="registration-section" disabled={busy}><legend>Kind</legend>
    <div className="registration-pair"><label>Vorname<input required maxLength={80} dir="auto" value={child.first} onChange={e=>setChild({...child,first:e.target.value})}/></label><label>Nachname<input required maxLength={80} dir="auto" value={child.last} onChange={e=>setChild({...child,last:e.target.value})}/></label></div>
    <div className="registration-label" id="contact-gender">Geschlecht</div>
    <div className="segmented" role="radiogroup" aria-labelledby="contact-gender">{([['m','männlich'],['w','weiblich']] as const).map(([v,text])=><button type="button" key={v} role="radio" aria-checked={child.gender===v} className={child.gender===v?'active':''} onClick={()=>setChild({...child,gender:v})}>{text}</button>)}</div>
    <DateSelect label="Geburtstag" value={child.birthday} newestYear={Number(today.slice(0,4))} onChange={v=>setChild(c=>({...c,birthday:v}))}/><p className="registration-age" aria-live="polite">Alter: <strong>{ageLabel(child.birthday,today)||'–'}</strong></p>
   </fieldset>
   <fieldset className="registration-section siblings" disabled={busy}><legend>Geschwister</legend>
    {siblings.length?<ul className="sibling-list">{siblings.map(id=><li key={id}><Users size={16}/>{initialSiblings.includes(id)?<button type="button" className="name-button sibling-name" title="Kontaktdaten öffnen" onClick={()=>{if(!dirty||confirm('Änderungen an diesem Kind verwerfen und das Geschwisterkind öffnen?'))onOpen(id);}}>{label(pupil(id))}</button>:<span className="sibling-name">{label(pupil(id))} <small className="sibling-new">neu</small></span>}<small className="sibling-class">{pupil(id)?.group}</small><button type="button" className="btn square" aria-label={`${pupil(id)?.name} aus der Familie lösen`} title="Aus der Familie lösen" onClick={()=>setSiblings(list=>list.filter(x=>x!==id))}><X size={16}/></button></li>)}</ul>:<p className="hint contact-siblings">Noch keine Geschwister verbunden.</p>}
    {siblings.length>0&&<p className="hint contact-siblings">Eltern, Telefonnummern und Adresse gelten für alle Geschwister. Ein gelöstes Kind behält eine Kopie der Kontaktdaten.</p>}
    {!picking?<button type="button" className="btn add-row" onClick={()=>setPicking(true)}><Plus size={17}/>Geschwister hinzufügen</button>:<div className="sibling-picker">
     <label className="sibling-search"><Search size={16}/><input type="search" placeholder="Name oder Klasse suchen" aria-label="Geschwister suchen" dir="auto" value={query} onChange={e=>setQuery(e.target.value)}/></label>
     <ul className="sibling-options">{candidates.slice(0,100).map(p=><li key={p.id}><label><input type="checkbox" checked={picked.includes(p.id)} onChange={e=>setPicked(list=>e.target.checked?[...list,p.id]:list.filter(x=>x!==p.id))}/><span className="sibling-name">{label(p)}</span><small className="sibling-class">{p.group}{own(p.id)&&' · hat eigene Kontaktdaten'}</small></label></li>)}{!candidates.length&&<li className="hint">Kein Schüler gefunden.</li>}</ul>
     <div className="sibling-picker-actions"><button type="button" className="btn" onClick={()=>{setPicking(false);setPicked([]);setQuery('');}}>Abbrechen</button><button type="button" className="btn primary" disabled={!picked.length} onClick={addPicked}>{picked.length>1?`${picked.length} hinzufügen`:'Hinzufügen'}</button></div>
    </div>}
   </fieldset>
   <fieldset className="registration-section" disabled={busy}><legend>Eltern</legend>
    <label>Name der Mutter<input maxLength={150} dir="auto" value={data.mother} onChange={e=>setData({...data,mother:e.target.value})}/></label>
    <label>Name des Vaters<input maxLength={150} dir="auto" value={data.father} onChange={e=>setData({...data,father:e.target.value})}/></label>
    <div className="registration-label">Telefonnummern <small>(Lehrer sehen sie im Notfall)</small></div>
    {data.phones.map((p,i)=><div className="phone-row" key={i}><input aria-label={`Telefon ${i+1}: wer`} placeholder="z. B. Mutter" maxLength={40} dir="auto" value={p.label} onChange={e=>setPhone(i,{label:e.target.value})}/><input aria-label={`Telefon ${i+1}: Nummer`} type="tel" inputMode="tel" placeholder="Telefonnummer" maxLength={40} value={p.number} onChange={e=>setPhone(i,{number:e.target.value})}/>{data.phones.length>1&&<button type="button" className="btn square" aria-label={`Telefon ${i+1} entfernen`} onClick={()=>setData(f=>({...f,phones:f.phones.filter((_,k)=>k!==i)}))}><Trash2 size={17}/></button>}</div>)}
    {data.phones.length<maxPhones&&<button type="button" className="btn add-row" onClick={()=>setData(f=>({...f,phones:[...f.phones,{label:'',number:''}]}))}><Plus size={17}/>Weitere Telefonnummer</button>}
   </fieldset>
   <fieldset className="registration-section" disabled={busy}><legend>Adresse</legend>
    <AddressInput value={data.street} disabled={busy} onChange={v=>setData(f=>({...f,street:v}))} onPick={a=>setData(f=>({...f,street:a.street,zip:a.zip||f.zip,city:a.city}))}/>
    <div className="registration-pair zip-city"><label>PLZ<input inputMode="numeric" maxLength={5} value={data.zip} onChange={e=>setData({...data,zip:e.target.value.replace(/\D/g,'')})}/></label><label>Ort<input maxLength={100} dir="auto" value={data.city} onChange={e=>setData({...data,city:e.target.value})}/></label></div>
   </fieldset>
   {family?.signature.startsWith(signaturePrefix)&&<fieldset className="registration-section"><legend>Einwilligung</legend><p className="hint">Unterschrieben am {new Date(family.signedAt).toLocaleDateString('de-DE')}</p><img className="signature-image" src={family.signature} alt="Unterschrift der Eltern"/>{family.consent&&<details className="consent-details"><summary>Unterschriebener Text</summary><div className="consent-text">{family.consent.split('\n\n').map((p,i)=><p key={i}>{p}</p>)}</div></details>}</fieldset>}
   {err&&<p className="form-error" role="alert">{err}</p>}
   <div className="modal-actions"><button type="button" className="btn" disabled={busy} onClick={onClose}>Abbrechen</button><button type="submit" className="btn primary" disabled={busy}>{busy?'Wird gespeichert …':'Speichern'}</button></div>
  </form>
 </section></div>;
}
