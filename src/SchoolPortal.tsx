import {useEffect,useState} from 'react';
import {BarChart3,BookOpen,Check,ChevronRight,UserPlus,UserRound,Users,X} from 'lucide-react';
import {ready,saveTeacherMarks,sendRegistration,watchPortal,watchSchoolDay,watchSchoolOverview,type Access,type StaffView} from './api';
import type {Lesson,Portal} from './firebase-data';
import {classSessionChoices,classSessionDate,courseToday} from './model';
import {dayStatus,schoolStats,statsDays} from './school-stats';
import TeacherAttendance from './TeacherAttendance';
import DatePicker from './DatePicker';
import RegistrationForm from './RegistrationForm';

// Class link of the chosen class; the school token and the chosen date stay in the URL for "Andere Klasse".
export const classHash=(course:string,token:string,school:string,date='')=>'#course='+encodeURIComponent(course)+'&group='+encodeURIComponent(token)+'&school='+encodeURIComponent(school)+(date?'&date='+encodeURIComponent(date):'');
// sent: the class whose attendance was just sent, shown once as a confirmation.
export const schoolHash=(course:string,school:string,sent='',date='')=>'#course='+encodeURIComponent(course)+'&school='+encodeURIComponent(school)+(sent?'&sent='+encodeURIComponent(sent):'')+(date?'&date='+encodeURIComponent(date):'');
const rememberKey=(course:string)=>'kursblick.school.'+course;
function remembered(course:string){try{return localStorage.getItem(rememberKey(course))||'';}catch{return '';}}
const weekdays=['So','Mo','Di','Mi','Do','Fr','Sa'];
const dayLabel=(date:string)=>{const d=new Date(date+'T12:00:00Z');return weekdays[d.getUTCDay()]+' '+d.toLocaleDateString('de-DE',{timeZone:'UTC',day:'2-digit',month:'2-digit',year:'numeric'});};

export default function SchoolPortal(){
 const params=new URLSearchParams(location.hash.slice(1)),access:Access={course:params.get('course')||'',token:'',school:params.get('school')||''};
 const [portal,setPortal]=useState<Portal|null>(null),[err,setErr]=useState(''),[sent,setSent]=useState(params.get('sent')||'');
 const [overview,setOverview]=useState<{lessons:Record<string,Lesson[]>,staff:StaffView|null}|null>(null),[overviewErr,setOverviewErr]=useState('');
 // An explicitly chosen date (also when coming back from a class) is kept while it stays selectable.
 const [chosen,setChosen]=useState(params.get('date')||''),[dayLessons,setDayLessons]=useState<{date:string,lessons:Record<string,Lesson|null>}|null>(null);
 const [teacherDialog,setTeacherDialog]=useState(false),[busy,setBusy]=useState(false),[teacherErr,setTeacherErr]=useState(''),[notice,setNotice]=useState(''),[registering,setRegistering]=useState(false);
 useEffect(()=>{
  // The confirmation is shown once; reloading the page does not repeat it.
  if(sent)history.replaceState(null,'',location.pathname+location.search+schoolHash(access.course,access.school!,'',chosen));
  let stop=()=>{},gone=false;
  ready().then(()=>watchPortal(access,next=>{if(!gone){setPortal(next);setErr('');}},e=>{if(!gone)setErr(e.message);})).then(s=>{if(gone)s();else stop=s;}).catch(e=>{if(!gone)setErr((e as Error).message);});
  return()=>{gone=true;stop();};
 },[]);
 const classKey=portal?.classes.map(c=>c.id+':'+c.token).join('|')||'';
 useEffect(()=>{
  if(!portal)return;
  let stop=()=>{},gone=false;
  watchSchoolOverview(portal.classes,value=>{if(!gone){setOverview(value);setOverviewErr('');}},e=>{if(!gone)setOverviewErr(e.message);}).then(s=>{if(gone)s();else stop=s;}).catch(e=>{if(!gone)setOverviewErr((e as Error).message);});
  return()=>{gone=true;stop();};
 },[classKey]);
 const today=courseToday(),staff=overview?.staff||null,sessions=staff?{sessions:staff.days}:null;
 const choices=sessions?classSessionChoices(sessions,today):[];
 const date=sessions?classSessionDate(sessions,chosen,today,!!chosen):'';
 useEffect(()=>{
  if(!portal||!date)return;
  let stop=()=>{},gone=false;
  watchSchoolDay(portal.classes,date,lessons=>{if(!gone)setDayLessons({date,lessons});},e=>{if(!gone)setOverviewErr(e.message);}).then(s=>{if(gone)s();else stop=s;}).catch(e=>{if(!gone)setOverviewErr((e as Error).message);});
  return()=>{gone=true;stop();};
 },[classKey,date]);
 function choose(next:string){setChosen(next);history.replaceState(null,'',location.pathname+location.search+schoolHash(access.course,access.school!,'',next));}
 function open(id:string,token:string){
  try{localStorage.setItem(rememberKey(access.course),id);}catch{/* optional convenience */}
  location.hash=classHash(access.course,token,access.school!,chosen&&date);
 }
 const last=remembered(access.course),stats=overview?schoolStats(overview.lessons,staff?.days||[],today):null;
 const classes=dayLessons?.date===date?dayStatus(dayLessons.lessons):{},staffDay=staff?.days.find(d=>d.date===date);
 const sentClass=portal?.classes.find(c=>c.id===sent);
 return <div className="app group-mode"><div className="main"><main className="content school-portal">
  {err?<div className="alert error" role="alert">{err}</div>:!portal?<div className="loading"><BookOpen size={32}/><p>Klassen werden geladen …</p></div>:<>
   {sentClass&&<div className="alert success" role="status"><span><Check size={16}/> Anwesenheit für <strong dir="auto">{sentClass.name}</strong> gesendet.</span><button onClick={()=>setSent('')} aria-label="Hinweis schließen"><X size={16}/></button></div>}
   {notice&&<div className="alert success" role="status"><span><Check size={16}/> {notice}</span><button onClick={()=>setNotice('')} aria-label="Hinweis schließen"><X size={16}/></button></div>}
   <div className="school-layout">
    <section className="panel school-classes-panel" aria-labelledby="school-title">
     <div className="panelhead school-head"><h1 id="school-title" className="school-title" dir="auto">{portal.title}</h1>
      <div className="school-tools">
       <button type="button" className="btn school-teachers" title={staff?'Lehrer-Anwesenheit':'Die Lehrerliste wird von der Kursleitung eingerichtet'} disabled={!staffDay||!!staffDay.cancelled} onClick={()=>{setTeacherErr('');setTeacherDialog(true);}}><UserRound size={18}/>Lehrer</button>
       <DatePicker choices={choices} value={date} onChange={choose} placeholder={overview?'Kein Termin':'Wird geladen …'}/>
      </div>
     </div>
     {!portal.classes.length?<div className="empty"><p>Noch keine Klassen angelegt.</p></div>:<div className="school-classes">{portal.classes.map(c=>{const st=classes[c.id];return <button type="button" key={c.id} className={'school-class'+(st?.reported?' reported':'')} onClick={()=>open(c.id,c.token)}>
      <span className="mini-icon" aria-hidden="true">{st?.reported?<Check size={18}/>:<Users size={18}/>}</span>
      <span className="school-class-name"><strong dir="auto">{c.name}</strong>{c.id===last&&<small>Zuletzt geöffnet</small>}</span>
      {st?.cancelled?<span className="school-class-open">Ausfall</span>:st?.reported?<span className="school-class-count" aria-label={`Gesendet: ${st.present} von ${st.total} anwesend`}>{st.present}/{st.total}</span>:st&&st.total>0&&date<=today?<span className="school-class-open">offen</span>:null}
      <ChevronRight size={18}/>
     </button>;})}</div>}
     {portal.classes.length>0&&<button type="button" className="btn register-button" onClick={()=>setRegistering(true)}><UserPlus size={18}/>Kind anmelden</button>}
    </section>
    <section className="panel school-stats" aria-labelledby="school-stats-title">
     <div className="panelhead"><h2 id="school-stats-title"><BarChart3 size={18}/>Statistik</h2><small>Letzte {statsDays} Termine</small></div>
     {overviewErr?<p className="classbook-empty">{overviewErr}</p>:!stats?<p className="classbook-empty">Wird geladen …</p>:!stats.days.length?<p className="classbook-empty">Noch keine Termine.</p>:
     <table className="stats-table"><thead><tr><th scope="col">Datum</th><th scope="col">Lehrer</th><th scope="col">Schüler</th></tr></thead>
      <tbody>{stats.days.map(d=><tr key={d.date} className={d.date===stats.current?'current':undefined}><th scope="row">{dayLabel(d.date)}</th>{d.cancelled?<td colSpan={2} className="stats-cancelled">Ausfall</td>:<><td>{d.teachers}</td><td>{d.pupils}<small>/{d.pupilTotal}</small></td></>}</tr>)}</tbody>
     </table>}
    </section>
   </div>
   {teacherDialog&&staff&&staffDay&&!staffDay.cancelled&&<TeacherAttendance key={date} staff={staff} date={date} groupId="" dateLabel={dayLabel(date)} busy={busy} error={teacherErr} onClose={()=>{setTeacherErr('');setTeacherDialog(false);}} onSave={async changes=>{setBusy(true);setTeacherErr('');try{await saveTeacherMarks(staff.hash,date,changes);setNotice('Lehrer-Anwesenheit gesendet.');setTeacherDialog(false);return true;}catch(e){setTeacherErr((e as Error).message);return false;}finally{setBusy(false);}}}/>}
   {registering&&<RegistrationForm school={portal.title} classes={portal.classes} onClose={()=>setRegistering(false)} onSend={(children,family,signature,consent)=>sendRegistration(access,portal,children,family,signature,consent)}/>}
  </>}
 </main></div></div>;
}
