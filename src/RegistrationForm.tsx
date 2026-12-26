import {useState} from 'react';
import {Check,Plus,Trash2,X} from 'lucide-react';
import SignaturePad from './SignaturePad';
import AddressInput from './AddressInput';
import DateSelect from './DateSelect';
import {ageLabel,consentText,emptyChild,emptyFamily,maxChildren,maxPhones,registrationProblem,type ChildInput,type FamilyInput} from './registration';
import {courseToday} from './model';
// Teachers register one or more children of a family in one step; parents sign the consent on the phone.
export default function RegistrationForm({school,classes,onSend,onClose}:{school:string,classes:{id:string,name:string}[],onSend:(children:ChildInput[],family:FamilyInput,signature:string,consent:string)=>Promise<void>,onClose:()=>void}){
 const [children,setChildren]=useState<ChildInput[]>([emptyChild()]),[family,setFamily]=useState<FamilyInput>(emptyFamily),[signature,setSignature]=useState('');
 const [err,setErr]=useState(''),[busy,setBusy]=useState(false),[sent,setSent]=useState(0),[padKey,setPadKey]=useState(0);
 const today=courseToday(),consent=consentText(school);
 const touched=!sent&&(signature!==''||JSON.stringify(children)!==JSON.stringify([emptyChild()])||JSON.stringify(family)!==JSON.stringify(emptyFamily()));
 const close=()=>{if(!touched||confirm('Die Anmeldung ist noch nicht gesendet. Eingaben verwerfen?'))onClose();};
 const setChild=(i:number,change:Partial<ChildInput>)=>setChildren(list=>list.map((c,k)=>k===i?{...c,...change}:c));
 const setPhone=(i:number,change:Partial<FamilyInput['phones'][number]>)=>setFamily(f=>({...f,phones:f.phones.map((p,k)=>k===i?{...p,...change}:p)}));
 async function send(e:React.FormEvent){
  e.preventDefault();const problem=registrationProblem(children,family,signature,today,classes.map(c=>c.id));
  if(problem){setErr(problem);return;}
  setBusy(true);setErr('');
  try{await onSend(children,family,signature,consent);setSent(children.length);}catch(x){setErr((x as Error).message);}finally{setBusy(false);}
 }
 function again(){setChildren([emptyChild()]);setFamily(emptyFamily());setSignature('');setPadKey(k=>k+1);setSent(0);setErr('');}
 return <div className="modal-backdrop" onClick={e=>{if(e.target===e.currentTarget&&!busy&&sent)onClose();}}><section className="modal registration-modal" role="dialog" aria-modal="true" aria-labelledby="registration-title">
  <button className="close" disabled={busy} onClick={close} aria-label="Dialog schließen"><X/></button>
  <h2 id="registration-title">Kind anmelden</h2>
  {sent?<div className="registration-done" role="status"><span className="mini-icon"><Check size={22}/></span><h3>Anmeldung gesendet</h3><p>{sent===1?'Das Kind erscheint':'Die Kinder erscheinen'} in der Klasse, sobald die Schulverwaltung die Anmeldung übernommen hat.</p>
   <div className="modal-actions"><button type="button" className="btn" onClick={onClose}>Schließen</button><button type="button" className="btn primary" onClick={again}>Weitere Anmeldung</button></div></div>:
  <form onSubmit={send} noValidate>
   <fieldset className="registration-section" disabled={busy}><legend>{children.length===1?'Kind':'Kinder'}</legend>
    {children.map((c,i)=><div className="registration-child" key={i}>
     <div className="registration-child-head"><strong>Kind {i+1}</strong>{children.length>1&&<button type="button" className="btn square" aria-label={`Kind ${i+1} entfernen`} onClick={()=>setChildren(list=>list.filter((_,k)=>k!==i))}><Trash2 size={17}/></button>}</div>
     <div className="registration-pair"><label>Vorname<input required maxLength={80} dir="auto" autoComplete="off" value={c.first} onChange={e=>setChild(i,{first:e.target.value})}/></label><label>Nachname<input required maxLength={80} dir="auto" autoComplete="off" value={c.last} onChange={e=>setChild(i,{last:e.target.value})}/></label></div>
     <div className="registration-label" id={`gender-${i}`}>Geschlecht</div>
     <div className="segmented" role="radiogroup" aria-labelledby={`gender-${i}`}>{([['m','männlich'],['w','weiblich']] as const).map(([v,label])=><button type="button" key={v} role="radio" aria-checked={c.gender===v} className={c.gender===v?'active':''} onClick={()=>setChild(i,{gender:v})}>{label}</button>)}</div>
     <DateSelect label="Geburtstag" value={c.birthday} newestYear={Number(today.slice(0,4))} onChange={v=>setChild(i,{birthday:v})}/><p className="registration-age" aria-live="polite">Alter: <strong>{ageLabel(c.birthday,today)||'–'}</strong></p>
     <label>Klasse<select required value={c.group} onChange={e=>setChild(i,{group:e.target.value})}><option value="">Bitte wählen</option>{classes.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select></label>
    </div>)}
    {children.length<maxChildren&&<button type="button" className="btn add-row" onClick={()=>setChildren(list=>[...list,emptyChild(list[list.length-1]?.group)])}><Plus size={17}/>Weiteres Kind hinzufügen</button>}
   </fieldset>
   <fieldset className="registration-section" disabled={busy}><legend>Eltern</legend>
    <label>Name der Mutter<input maxLength={150} dir="auto" autoComplete="off" value={family.mother} onChange={e=>setFamily({...family,mother:e.target.value})}/></label>
    <label>Name des Vaters<input maxLength={150} dir="auto" autoComplete="off" value={family.father} onChange={e=>setFamily({...family,father:e.target.value})}/></label>
    <div className="registration-label">Telefonnummern</div>
    {family.phones.map((p,i)=><div className="phone-row" key={i}><input aria-label={`Telefon ${i+1}: wer`} placeholder="z. B. Mutter" maxLength={40} dir="auto" value={p.label} onChange={e=>setPhone(i,{label:e.target.value})}/><input aria-label={`Telefon ${i+1}: Nummer`} type="tel" inputMode="tel" placeholder="Telefonnummer" maxLength={40} autoComplete="off" value={p.number} onChange={e=>setPhone(i,{number:e.target.value})}/>{family.phones.length>1&&<button type="button" className="btn square" aria-label={`Telefon ${i+1} entfernen`} onClick={()=>setFamily(f=>({...f,phones:f.phones.filter((_,k)=>k!==i)}))}><Trash2 size={17}/></button>}</div>)}
    {family.phones.length<maxPhones&&<button type="button" className="btn add-row" onClick={()=>setFamily(f=>({...f,phones:[...f.phones,{label:'',number:''}]}))}><Plus size={17}/>Weitere Telefonnummer</button>}
   </fieldset>
   <fieldset className="registration-section" disabled={busy}><legend>Adresse</legend>
    <AddressInput value={family.street} disabled={busy} onChange={v=>setFamily(f=>({...f,street:v}))} onPick={a=>setFamily(f=>({...f,street:a.street,zip:a.zip||f.zip,city:a.city}))}/>
    <div className="registration-pair zip-city"><label>PLZ<input inputMode="numeric" maxLength={5} autoComplete="off" value={family.zip} onChange={e=>setFamily({...family,zip:e.target.value.replace(/\D/g,'')})}/></label><label>Ort<input maxLength={100} dir="auto" autoComplete="off" value={family.city} onChange={e=>setFamily({...family,city:e.target.value})}/></label></div>
   </fieldset>
   <fieldset className="registration-section" disabled={busy}><legend>Einwilligung der Eltern</legend>
    <div className="consent-text" tabIndex={0}>{consent.split('\n\n').map((part,i)=>i?<p key={i}>{part}</p>:<h3 key={i}>{part}</h3>)}</div>
    <p className="hint registration-sign-hint">Bitte das Handy den Eltern geben: Mit der Unterschrift sind sie einverstanden.</p>
    <SignaturePad key={padKey} value={signature} onChange={setSignature} disabled={busy}/>
   </fieldset>
   {err&&<p className="form-error" role="alert">{err}</p>}
   <div className="modal-actions"><button type="button" className="btn" disabled={busy} onClick={close}>Abbrechen</button><button type="submit" className="btn primary" disabled={busy||!signature}>{busy?'Wird gesendet …':'Senden'}</button></div>
  </form>}
 </section></div>;
}
