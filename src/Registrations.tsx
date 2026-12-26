import {useState} from 'react';
import {Check,Phone,Trash2,UserPlus} from 'lucide-react';
import {ageLabel,fullName,genderLabel,signaturePrefix,type Registration} from './registration';
import {displayClassName,type Group} from './model';
const when=(iso:string)=>iso?new Date(iso).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'}):'';
// New registrations from the school link; accepting puts the children into their classes.
export default function Registrations({list,groups,today,busy,onAccept,onReject}:{list:Registration[]|null,groups:Group[],today:string,busy:boolean,onAccept:(list:Registration[],groups:Record<string,Record<number,string>>)=>void,onReject:(r:Registration)=>void}){
 // The class can still be changed per child before accepting.
 const [chosen,setChosen]=useState<Record<string,Record<number,string>>>({});
 const groupOf=(r:Registration,i:number)=>chosen[r.id]?.[i]??r.children[i].group;
 const missing=(r:Registration)=>r.children.some((_,i)=>!groups.some(g=>g.id===groupOf(r,i)));
 const ready=(list||[]).filter(r=>!missing(r));
 return <section className="panel registrations" aria-labelledby="registrations-title">
  <div className="manage-head"><h2 id="registrations-title">Anmeldungen <small>{list?.length??''}</small></h2>{list&&list.length>1&&<button className="btn primary" disabled={busy||!ready.length} onClick={()=>onAccept(ready,chosen)}><Check size={17}/>Alle übernehmen</button>}</div>
  {!list?<p className="classbook-empty">Wird geladen …</p>:!list.length?<div className="empty"><UserPlus/><p>Keine neuen Anmeldungen. Lehrer melden Kinder im Schul-Link über „Kind anmelden“ an.</p></div>:
  <div className="registration-list">{list.map(r=><article className="registration-card" key={r.id}>
   <div className="registration-card-head"><small>Eingegangen {when(r.createdAt)}</small></div>
   <ul className="registration-children">{r.children.map((c,i)=><li key={i}>
    <div><strong dir="auto">{fullName(c)}</strong><small>{c.gender?genderLabel[c.gender]:''}{c.birthday?' · '+new Date(c.birthday+'T12:00:00').toLocaleDateString('de-DE')+' ('+ageLabel(c.birthday,today)+')':''}</small></div>
    <select aria-label={`Klasse für ${fullName(c)}`} disabled={busy} value={groups.some(g=>g.id===groupOf(r,i))?groupOf(r,i):''} onChange={e=>setChosen(x=>({...x,[r.id]:{...x[r.id],[i]:e.target.value}}))}><option value="">Klasse wählen</option>{groups.map(g=><option key={g.id} value={g.id}>{displayClassName(g.name)}</option>)}</select>
   </li>)}</ul>
   <dl className="registration-facts">
    {(r.mother||r.father)&&<><dt>Eltern</dt><dd dir="auto">{[r.mother,r.father].filter(Boolean).join(', ')}</dd></>}
    <dt>Telefon</dt><dd>{r.phones.map((p,i)=><a key={i} href={'tel:'+p.number.replace(/[^+0-9]/g,'')}><Phone size={13}/>{p.label?p.label+': ':''}{p.number}</a>)}</dd>
    <dt>Adresse</dt><dd dir="auto">{r.street}, {r.zip} {r.city}</dd>
    <dt>Unterschrift</dt><dd>{r.signature.startsWith(signaturePrefix)?<img className="signature-image" src={r.signature} alt="Unterschrift der Eltern"/>:'fehlt'}</dd>
   </dl>
   <div className="registration-actions"><button className="btn danger" disabled={busy} onClick={()=>onReject(r)}><Trash2 size={16}/>Löschen</button><button className="btn primary" disabled={busy||missing(r)} onClick={()=>onAccept([r],chosen)}><Check size={17}/>Übernehmen</button></div>
  </article>)}</div>}
 </section>;
}
