import {useState} from 'react';
import {Plus,Trash2,X} from 'lucide-react';
import {ageLabel,validDate,cleanChild,contactProblem,emptyFamily,fullName,maxPhones,signaturePrefix,splitName,type Child,type Family} from './registration';
import type {Student} from './model';
import AddressInput from './AddressInput';
import DateSelect from './DateSelect';
// Contact data of one pupil; parents, phones and address belong to the family and apply to siblings too.
export default function ContactEditor({student,family,siblings,today,onSave,onClose}:{student:Student,family:Family|null,siblings:string[],today:string,onSave:(family:Family,name:string)=>Promise<boolean>,onClose:()=>void}){
 const [child,setChild]=useState<Child>(()=>family?.children[student.id]||{...splitName(student.name),gender:'',birthday:''});
 const [data,setData]=useState(()=>family?{mother:family.mother,father:family.father,phones:family.phones.length?family.phones:[{label:'',number:''}],street:family.street,zip:family.zip,city:family.city}:emptyFamily());
 const [err,setErr]=useState(''),[busy,setBusy]=useState(false);
 const setPhone=(i:number,change:Partial<Family['phones'][number]>)=>setData(f=>({...f,phones:f.phones.map((p,k)=>k===i?{...p,...change}:p)}));
 async function save(e:React.FormEvent){
  e.preventDefault();
  const problem=(child.first.trim()&&child.last.trim()?'':'Bitte Vor- und Nachnamen eingeben.')||(child.birthday&&!validDate(child.birthday)?'Bitte den Geburtstag vollständig auswählen (Tag, Monat und Jahr).':'')||contactProblem(data);
  if(problem){setErr(problem);return;}
  setBusy(true);setErr('');
  const next:Family={id:family?.id||crypto.randomUUID(),...data,children:{...family?.children,[student.id]:cleanChild(child)},signature:family?.signature||'',consent:family?.consent||'',signedAt:family?.signedAt||''};
  try{if(await onSave(next,fullName(child)))onClose();}catch(x){setErr((x as Error).message);}finally{setBusy(false);}
 }
 return <div className="modal-backdrop" onClick={e=>{if(e.target===e.currentTarget&&!busy)onClose();}}><section className="modal registration-modal contact-editor" role="dialog" aria-modal="true" aria-labelledby="contact-title">
  <button className="close" disabled={busy} onClick={onClose} aria-label="Dialog schließen"><X/></button>
  <h2 id="contact-title">Kontaktdaten</h2>
  <form onSubmit={save} noValidate>
   <fieldset className="registration-section" disabled={busy}><legend>Kind</legend>
    <div className="registration-pair"><label>Vorname<input required maxLength={80} dir="auto" value={child.first} onChange={e=>setChild({...child,first:e.target.value})}/></label><label>Nachname<input required maxLength={80} dir="auto" value={child.last} onChange={e=>setChild({...child,last:e.target.value})}/></label></div>
    <div className="registration-label" id="contact-gender">Geschlecht</div>
    <div className="segmented" role="radiogroup" aria-labelledby="contact-gender">{([['m','männlich'],['w','weiblich']] as const).map(([v,label])=><button type="button" key={v} role="radio" aria-checked={child.gender===v} className={child.gender===v?'active':''} onClick={()=>setChild({...child,gender:v})}>{label}</button>)}</div>
    <DateSelect label="Geburtstag" value={child.birthday} newestYear={Number(today.slice(0,4))} onChange={v=>setChild(c=>({...c,birthday:v}))}/><p className="registration-age" aria-live="polite">Alter: <strong>{ageLabel(child.birthday,today)||'–'}</strong></p>
   </fieldset>
   <fieldset className="registration-section" disabled={busy}><legend>Eltern</legend>
    {siblings.length>0&&<p className="hint contact-siblings">Gilt auch für: <span dir="auto">{siblings.join(', ')}</span></p>}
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
