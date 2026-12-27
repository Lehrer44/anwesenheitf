import {useState,useEffect,useRef,Fragment} from 'react';
import {CalendarDays,Users,LayoutGrid,Check,Download,Plus,Search,Copy,CheckCircle2,Clock,ChevronRight,LogOut,BookOpen,Menu,X,Send,Settings2,Settings,Link2,Trash2,UserRound,Pencil,House,UserPlus,Phone,MapPin} from 'lucide-react';
import type {State,Status,Session} from './model';
import {nextSession,groupedStudents,orderedRoster,displayClassName,attendanceDraft,attendanceCounts,isTeacher,classSessionChoices,classSessionDate,registeredTeachers} from './model';
import {makeDocx,exportPages,exportRowsFor,makeStudentListDocx,studentLists,studentListPageCount} from './export';
import Login from './Login';
import {viewFromHash,hashForView,type View} from './navigation';
import CourseListsEditor from './CourseListsEditor';
import type {CourseEdit} from './course-management';
import ClassStudentsEditor from './ClassStudentsEditor';
import ClassAttendancePreview from './ClassAttendancePreview';
import SessionDatesEditor from './SessionDatesEditor';
import {ClassBookEditor,ClassBookList} from './ClassBook';
import {schoolHash} from './SchoolPortal';
import DatePicker,{shortDay} from './DatePicker';
import {courseRequest,session,logout,ready,watchAuth,listCourses,manageCourseLists,watchCourse,watchClassEntries,saveClassEntry,deleteClassEntry,type CourseChoice,type ClassBookEntry,type StaffView,watchContacts,acceptRegistrations,rejectRegistration,saveContacts,deleteContacts,renewEmergency,emergencyContact,rosterOf,type Family,type Registration} from './api';
import Registrations from './Registrations';
import ContactEditor from './ContactEditor';
import {age,emergencyFor,emergencyPhones,regroup,telLink,type Emergency} from './registration';
const statuses:Status[]=['anwesend','abwesend'];
const shortDate=(d:string)=>new Date(d+'T12:00:00').toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'});
const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Berlin'});
// The age stands in brackets behind the name; the birthday comes from the contact data.
const NameAge=({name,birthday,family}:{name:string,birthday?:string,family?:number})=>{const a=birthday?age(birthday,today()):null;return <>{name}{a!==null&&<span className="name-age"> ({a})</span>}{!!family&&family>1&&<span className="family-mark" title={`${family} Geschwister an der Schule`} aria-label={`${family} Geschwister`}><Users size={13}/>{family}</span>}</>;};
const checksum=(text:string)=>{let h=5381;for(let i=0;i<text.length;i++)h=(h*33^text.charCodeAt(i))>>>0;return text.length+'-'+h.toString(36);};
type Data={course:string,role:string,state:State,version:number,staff?:StaffView|null};
// A date chosen on the school overview is preselected in the class.
const linkedDate=()=>{const p=new URLSearchParams(location.hash.slice(1));return p.get('group')&&p.get('date')||'';};
export default function Home(){
 const [data,setData]=useState<Data|null>(null),[err,setErr]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[tab,setTab]=useState<View>(()=>viewFromHash(location.hash)),[date,setDate]=useState(linkedDate),[search,setSearch]=useState(''),[modal,setModal]=useState(''),[names,setNames]=useState(''),[from,setFrom]=useState(''),[to,setTo]=useState(''),[reason,setReason]=useState(''),[gname,setGname]=useState(''),[addGroup,setAddGroup]=useState(''),[editId,setEditId]=useState(''),[draft,setDraft]=useState<Record<string,Status>>({}),[dirty,setDirty]=useState(false),[mobile,setMobile]=useState(false);
 const access=useRef({course:new URLSearchParams(location.hash.slice(1)).get('course')||'',token:new URLSearchParams(location.hash.slice(1)).get('group')||'',school:new URLSearchParams(location.hash.slice(1)).get('school')||''}),dirtyRef=useRef(false),busyRef=useRef(false),dateRef=useRef(date);dirtyRef.current=dirty;busyRef.current=busy;dateRef.current=date;
 const acceptedData=useRef<Data|null>(null);
 useEffect(()=>{if(access.current.token)return;history.replaceState(null,'',location.pathname+location.search+hashForView(location.hash,tab));},[tab]);
 const manualClassDate=useRef(!!linkedDate());
 // Word export: attendance overview or pupil list (class and minimum number of attendances).
 const [exportKind,setExportKind]=useState<'attendance'|'students'>('attendance'),[listGroup,setListGroup]=useState(''),[minPresent,setMinPresent]=useState('1');
 const [classToday,setClassToday]=useState(today);
 // Registrations and contact data (administration only); emergency: contact shown to teachers in the class view.
 const [contacts,setContacts]=useState<{registrations:Registration[],families:Family[]}|null>(null),[contactFor,setContactFor]=useState(''),[emergency,setEmergency]=useState<{id:string,name:string,value:Emergency|null|undefined,error?:string}|null>(null);
 useEffect(()=>{if(!access.current.token)return;const tick=()=>setClassToday(today());const timer=window.setInterval(tick,30000);window.addEventListener('focus',tick);document.addEventListener('visibilitychange',tick);return()=>{clearInterval(timer);window.removeEventListener('focus',tick);document.removeEventListener('visibilitychange',tick);};},[]);
 function updateClassDate(state:State,day:string){const previous=dateRef.current,next=classSessionDate(state,previous,day,manualClassDate.current||dirtyRef.current);if(next===previous)return;if(dirtyRef.current){setDraft({});setDirty(false);dirtyRef.current=false;setNotice('Der ausgewählte Termin ist nicht mehr verfügbar. Die ungesendete Meldung wurde verworfen.');}manualClassDate.current=false;dateRef.current=next;setDate(next);}
 const [boot,setBoot]=useState(true),[courses,setCourses]=useState<CourseChoice[]>([]);
 const [listEditor,setListEditor]=useState(false);
 const stopWatch=useRef<()=>void>(()=>{}),loadGeneration=useRef(0);
 function accept(d:Data){if(d.course!==access.current.course)return;const previous=acceptedData.current;if(previous?.course===d.course&&previous.role===d.role&&previous.version>d.version)return;acceptedData.current=d;setData(d);setCourses(old=>old.map(c=>c.id===d.course?{...c,title:d.state.title}:c));if(d.role==='group'){const day=today();setClassToday(day);updateClassDate(d.state,day);}else setDate(old=>d.state.sessions.some(x=>x.date===old)?old:nextSession(d.state));}
 async function request(body?:any){return await courseRequest(body,access.current) as Data;}
 async function refresh(){
  const generation=++loadGeneration.current;stopWatch.current();
  try{
   await ready();
   if(!access.current.token){
    const user=session();if(!user){setData(null);setCourses([]);setErr('');return;}
    const choices=await listCourses();
    if(generation!==loadGeneration.current)return;setCourses(choices);
    if(!choices.length){access.current.course='';setData(null);setErr('');return;}
    const remembered=localStorage.getItem('kursblick.course.'+user.uid);
    access.current.course=choices.find(c=>c.id===(access.current.course||remembered))?.id||choices[0].id;
    localStorage.setItem('kursblick.course.'+user.uid,access.current.course);
   }
   const current={...access.current},d=await courseRequest(null,current);
   if(generation!==loadGeneration.current)return;accept(d);setErr('');
   const stop=await watchCourse(current,next=>{if(generation===loadGeneration.current)accept(next);},e=>{if(generation===loadGeneration.current){setErr(e.message);setData(null);}});
   if(generation!==loadGeneration.current)stop();else stopWatch.current=stop;
  }catch(e){if(generation===loadGeneration.current){setErr((e as Error).message);setData(null);}}
  finally{if(generation===loadGeneration.current)setBoot(false);}
 }
 useEffect(()=>{
  const p=new URLSearchParams(location.hash.slice(1));access.current={course:p.get('course')||'',token:p.get('group')||'',school:p.get('school')||''};
  let disposed=false,unwatch=()=>{};
  ready().then(()=>{if(disposed)return;if(access.current.token)refresh();else unwatch=watchAuth(()=>refresh());if(!session()&&!access.current.token)setBoot(false);});
  return()=>{disposed=true;loadGeneration.current++;unwatch();stopWatch.current();};
 },[]);
 async function chooseCourse(id:string){stopWatch.current();access.current.course=id;setData(null);setDate('');setDraft({});setDirty(false);setModal('');setBoot(true);await refresh();}
 async function saveLists(original:CourseChoice[],rows:CourseEdit[]){
  setBusy(true);setErr('');loadGeneration.current++;stopWatch.current();
  try{const created=await manageCourseLists(original,rows);const next=created[0]||rows.find(c=>c.id===access.current.course)?.id||rows.find(c=>c.id)?.id||'';await chooseCourse(next);setListEditor(false);setNotice('Listen gespeichert.');return true;}
  catch(e){await refresh();setErr((e as Error).message);return false;}
  finally{setBusy(false);}
 }
 useEffect(()=>{if(!dirty)return;const f=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue='';};window.addEventListener('beforeunload',f);return()=>window.removeEventListener('beforeunload',f);},[dirty]);
 async function act(body:any,message='Gespeichert.'){setBusy(true);setErr('');try{const d=await request(body);accept(d);setNotice(message);setModal('');if(body.action==='submit')setDirty(false);return true;}catch(e){setErr((e as Error).message);return false;}finally{setBusy(false);}}
 const s=data?.state,groupMode=data?.role==='group',selected=s?.sessions.find(x=>x.date===date),group=s?.groups[0];
 const selectedRows=s&&selected?orderedRoster(s,selected.roster):[];
 // Class links list pupils only; teachers report themselves in their own dialog.
 const pupilRows=selectedRows.filter(p=>!isTeacher(p));
 // Live count while checking, so nobody has to count the list by hand.
 const presentPupils=pupilRows.filter(p=>draft[p.id]==='anwesend').length;
 async function submitAttendance(){
  const ok=await act({action:'submit',date,marks:Object.fromEntries(pupilRows.map(p=>[p.id,draft[p.id]]))},'Anwesenheit gesendet.');
  // Via the school link, return to the class selection, where the class now shows its check mark.
  if(ok&&access.current.school)location.hash=schoolHash(access.current.course,access.current.school,group!.id,dateRef.current);
 }
 function schoolLink(){return s?.school?location.origin+location.pathname+schoolHash(data!.course,s.school.portal):'';}
 async function copySchool(){try{await navigator.clipboard.writeText(schoolLink());setNotice('Schul-Link kopiert. Diesen Link an alle Lehrer weitergeben.');}catch{setModal('schoolLink');}}
 const classDates=s?classSessionChoices(s,classToday):[];
 useEffect(()=>{if(groupMode&&s)updateClassDate(s,classToday);},[classToday,data]);
 useEffect(()=>{if(groupMode&&!dirty)setDraft(attendanceDraft(selected));},[date,data,dirty,groupMode]);
 const counts=s?attendanceCounts(s,selected):{students:{present:0,total:0},teachers:{present:0,total:0}};
 const active=s?.students.filter(p=>!p.archived)||[];const counted=selected?Object.keys(selected.marks).length:0;const applicable=s?.groups.filter(g=>selected?.roster.some(p=>p.group===g.id))||[];
// Classes and teachers are managed together; the school link reaches every class.
 const teacherList=s?[...registeredTeachers(s)].sort((a,b)=>a.name.localeCompare(b.name,'de')):[];
 function saveTeacher(){const original=registeredTeachers(s!),rows=original.map(t=>({id:t.id,name:t.id===editId?names:t.name}));act({action:'editTeachers',original,teachers:editId?rows:[...rows,{name:names}]},editId?'Lehrer gespeichert.':'Lehrer hinzugefügt.');}
 function removeTeacher(id:string,name:string){if(!confirm(`„${name}“ aus der Lehrerliste entfernen? Frühere Anwesenheiten bleiben erhalten.`))return;const original=registeredTeachers(s!);act({action:'editTeachers',original,teachers:original.filter(t=>t.id!==id).map(t=>({id:t.id,name:t.name}))},'Lehrer entfernt.');}
 function download(bytes:Uint8Array,name:string){const url=URL.createObjectURL(new Blob([bytes as BlobPart],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);setNotice('Word-Datei erstellt.');setModal('');}
 function exportFile(){if(!s)return;
  if(exportKind==='students'){const min=Number(minPresent);if(!Number.isInteger(min)||min<0||min>1000){setErr('Bitte eine ganze Zahl ab 0 eingeben.');return;}const g=s.groups.find(x=>x.id===listGroup);download(makeStudentListDocx(s,listGroup,min),`Schuelerliste_${g?displayClassName(g.name).replace(/[^\p{L}\p{N}]+/gu,'_'):'alle_Klassen'}_${today()}.docx`);return;}
  if(from&&to&&from>to){setErr('Das Startdatum muss vor dem Enddatum liegen.');return;}download(makeDocx(s,from,to),`Anwesenheit_${today()}.docx`);}
 function goHome(){if(dirty&&!confirm('Ungesendete Änderungen verwerfen?'))return;setDirty(false);dirtyRef.current=false;location.hash=schoolHash(access.current.course,access.current.school,'',dateRef.current);}
 const filtered=(s?.students||[]).filter(p=>p.name.toLocaleLowerCase().includes(search.toLocaleLowerCase()));
 const matrixSessions=[...(s?.sessions||[])].sort((a,b)=>a.date.localeCompare(b.date));
 const progress=selected?.roster.length?Math.round(counted/selected.roster.length*100):0;
 // Class book: the class link sees its own entries live; the course owner opens one class read-only.
 const [book,setBook]=useState<ClassBookEntry[]>([]),[bookLoaded,setBookLoaded]=useState(false),[bookErr,setBookErr]=useState(''),[bookModal,setBookModal]=useState<''|'list'|'edit'>(''),[bookFrom,setBookFrom]=useState<''|'list'>(''),[bookDate,setBookDate]=useState(''),[bookGroup,setBookGroup]=useState('');
 const bookSource=groupMode?'group':bookModal==='list'?bookGroup:'';
 useEffect(()=>{
  if(!bookSource)return;
  let gone=false,stop=()=>{};setBook([]);setBookLoaded(false);setBookErr('');
  const token=groupMode?'':s?.groups.find(g=>g.id===bookSource)?.token||'';
  watchClassEntries(access.current,token,entries=>{if(!gone){setBook(entries);setBookLoaded(true);setBookErr('');}},e=>{if(!gone){setBookErr(e.message);setBookLoaded(true);}}).then(unsubscribe=>{if(gone)unsubscribe();else stop=unsubscribe;}).catch(e=>{if(!gone){setBookErr((e as Error).message);setBookLoaded(true);}});
  return()=>{gone=true;stop();};
 },[bookSource,data?.course]);
 function openBookEditor(day:string,from:''|'list'){setErr('');setBookDate(day);setBookFrom(from);setBookModal('edit');}
 const adminCourse=data?.role==='admin'?data.course:'';
 useEffect(()=>{
  if(!adminCourse)return;
  let gone=false,stop=()=>{};setContacts(null);
  watchContacts(adminCourse,value=>{if(!gone)setContacts(value);},e=>{if(!gone)setErr(e.message);}).then(s=>{if(gone)s();else stop=s;}).catch(e=>{if(!gone)setErr((e as Error).message);});
  return()=>{gone=true;stop();};
 },[adminCourse]);
 // Once per loaded list: birthdays and family IDs of the contacts go to the pupils (age and family mark behind the name),
 // and emergency entries are renewed when what teachers should see changed (phones, siblings, names, classes).
 const synced=useRef('');
 useEffect(()=>{
  const course=data?.course;if(!course||!contacts||!s||s.demo||data?.role!=='admin'||synced.current===course)return;synced.current=course;
  const pupils=contacts.families.flatMap(f=>Object.entries(f.children).filter(([id,c])=>{const p=s.students.find(x=>x.id===id);return p&&((p.birthday||'')!==(c.birthday||'')||p.family!==f.id);}).map(([id,c])=>({id,birthday:c.birthday||'',family:f.id})));
  if(pupils.length)void request({action:'details',pupils}).then(accept).catch(()=>{synced.current='';});
  const roster=rosterOf(s),key='emergency-sync:'+course,sum=checksum(JSON.stringify(contacts.families.flatMap(f=>Object.keys(f.children).map(id=>[id,emergencyFor(f,id,roster)]))));
  if(s.school?.portal&&contacts.families.length&&localStorage.getItem(key)!==sum)
   void renewEmergency(course,s.school.portal,s,contacts.families).then(()=>localStorage.setItem(key,sum)).catch(()=>{});
 },[contacts,s,data]);// eslint-disable-line react-hooks/exhaustive-deps
 async function contactTask(task:()=>Promise<unknown>,message:string){setBusy(true);setErr('');try{await task();setNotice(message);return true;}catch(e){setErr((e as Error).message);return false;}finally{setBusy(false);}}
 function acceptAll(list:Registration[],groups:Record<string,Record<number,string>>){
  const count=list.reduce((n,r)=>n+r.children.length,0);
  void contactTask(async()=>accept(await acceptRegistrations(data!.course,s!,list,groups)),count===1?'Kind übernommen.':`${count} Kinder übernommen.`);
 }
 function reject(r:Registration){if(confirm('Diese Anmeldung mit allen Daten löschen? Die Kinder werden nicht übernommen.'))void contactTask(()=>rejectRegistration(r.id),'Anmeldung gelöscht.');}
 async function saveContact(student:string,family:Family,name:string,released:string[]){
  return contactTask(async()=>{
   const {upserts,deletes}=regroup(contacts?.families||[],family,released,()=>crypto.randomUUID()),birthday=family.children[student]?.birthday||'';
   // Names and classes in the emergency entries follow the state after this save.
   const next={...s!,students:s!.students.map(p=>p.id===student?{...p,name}:p)};
   await saveContacts(data!.course,next,upserts,deletes);
   const pupils=upserts.flatMap(f=>Object.keys(f.children).map(id=>({id,family:f.id,...(id===student?{name,birthday}:{})})));
   accept(await request({action:'details',pupils}));},released.length||Object.keys(family.children).length>1?'Kontaktdaten und Geschwister gespeichert.':'Kontaktdaten gespeichert.');
 }
 async function rotateSchool(){
  const old=s!.school?.portal||'';if(!await act({action:'rotateSchool'},'Neuer Schul-Link erstellt. Der bisherige Link ist ungültig.'))return;
  // Teachers read emergency contacts through the school link, so they move with it.
  const fresh=acceptedData.current?.state;if(fresh&&contacts?.families.length)await contactTask(()=>renewEmergency(data!.course,old,fresh,contacts.families),'Neuer Schul-Link erstellt. Der bisherige Link ist ungültig.');
 }
 async function deletePupil(id:string){
  const families=contacts?.families||[];if(!await act({action:'deleteStudent',id},'Schüler und zugehörige Anwesenheitseinträge gelöscht.'))return;
  if(families.some(f=>id in f.children)||s?.school)await contactTask(()=>deleteContacts(data!.course,acceptedData.current?.state||s!,families,id),'Schüler mit Anwesenheit und Kontaktdaten gelöscht.');
 }
 async function showEmergency(id:string,name:string){
  setEmergency({id,name,value:undefined});
  try{const value=await emergencyContact(access.current,id);setEmergency(e=>e?.id===id?{...e,value}:e);}catch(x){setEmergency(e=>e?.id===id?{...e,value:null,error:(x as Error).message}:e);}
 }
 async function writeBook(save:()=>Promise<void>,message:string){
  setBusy(true);setErr('');
  try{await save();setNotice(message);setBookModal(bookFrom);return true;}
  catch(e){setErr((e as Error).message);return false;}
  finally{setBusy(false);}
 }
 return <div className={'app'+(access.current.token?' group-mode':'')}>
 <div className="main">{!access.current.token&&<header className="topbar"><nav className="top-tabs" aria-label="Ansichten">{([['matrix','Tabelle',CheckCircle2],['groups','Links',Link2],['registrations','Anmeldungen',UserPlus]] as const).map(([id,label,Icon])=><button key={id} aria-current={tab===id?'page':undefined} aria-label={label} className={'top-tab tab-'+id+(tab===id?' active':'')} onClick={()=>{setTab(id);setSearch('');}}><Icon size={18}/><span className="tab-label">{label}</span>{id==='registrations'&&!!contacts?.registrations.length&&<b className="tab-badge" aria-label={`${contacts.registrations.length} neu`}>{contacts.registrations.length}</b>}</button>)}</nav><div className="header-actions"><span className="live"><span/>{busy?'Wird gespeichert …':'Online verwaltet'}</span>{session()&&<button className="textbutton logout-button" aria-label="Abmelden" title="Abmelden" onClick={async()=>{if(dirty&&!confirm('Ungesendete Änderungen verwerfen?'))return;await logout();setData(null);setErr('');}}><LogOut size={17}/><span>Abmelden</span></button>}</div></header>}<main className="content">
 {err&&<div className="alert error" role="alert">{err} <button onClick={refresh}>Erneut laden</button></div>}{notice&&<div className="alert success" role="status">{notice}<button onClick={()=>setNotice('')} aria-label="Hinweis schließen"><X size={16}/></button></div>}
 {!access.current.token&&session()&&<div className="course-picker">{courses.length>1&&<select aria-label="Liste auswählen" value={access.current.course} disabled={busy||boot} onChange={e=>chooseCourse(e.target.value)}>{courses.map(c=><option value={c.id} key={c.id}>{c.title}</option>)}</select>}{data?.role==='admin'&&tab==='matrix'&&<div className="course-actions"><button className="btn" disabled={busy||boot} onClick={()=>setModal('export')}><Download size={17}/>Word</button><button className="btn primary" title="Termin anlegen" aria-label="Termin anlegen" disabled={busy||boot} onClick={()=>{setErr('');setModal('session');}}><Plus size={17}/><CalendarDays size={18}/></button><button className="btn" title="Termine löschen" aria-label="Termine löschen" disabled={busy||boot||!s?.sessions.length} onClick={()=>{setErr('');setModal('deleteSessions');}}><Trash2 size={17}/><CalendarDays size={18}/></button><button className="btn primary" title="Schüler hinzufügen" aria-label="Schüler hinzufügen" disabled={busy||boot} onClick={()=>{setNames('');setAddGroup('');setModal('students');}}><Plus size={17}/><UserRound size={18}/></button></div>}</div>}
 {boot?<div className="loading"><BookOpen size={32}/><p>Kurs wird geladen …</p></div>:!data&&!access.current.token&&!session()?<Login onLogin={()=>{void refresh();}}/>:!data&&!access.current.token&&session()&&!courses.length?<section className="panel"><div className="empty"><BookOpen size={32}/><h1>Deine erste Liste anlegen</h1><p>Wähle einen Listennamen und lege die Anzahl der Klassen selbst fest.</p><button className="btn primary" onClick={()=>setListEditor(true)}><Plus size={17}/>Liste anlegen</button></div></section>:!data?<div className="loading"><BookOpen size={32}/><h1>Liste</h1><p>{err?'Der Kurs konnte noch nicht geladen werden.':'Dein Kurs wird geladen …'}</p></div>:<>
 {groupMode?<><section className="panel group-panel"><div className="class-switch"><strong dir="auto">{group?displayClassName(group.name):''}</strong>{date&&<span className="class-date">{shortDay(date)}{selected?.cancelled?' · Ausfall':''}</span>}</div><div className="group-tools"><div className="report-info">{selected&&(selected.cancelled||!pupilRows.length?<strong>{pupilRows.length} Schüler</strong>:<strong className="present-count" aria-live="polite"><span>{presentPupils}</span>/{pupilRows.length} anwesend</strong>)}{selected?.reports[group!.id]&&<small><Check size={12}/> Gesendet {new Date(selected.reports[group!.id]).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}</small>}</div><div className="classbook-actions"><button type="button" className="btn square" aria-label="Klassenbuch öffnen" title="Klassenbuch" disabled={busy} onClick={()=>{setErr('');setBookModal('list');}}><BookOpen size={20}/><span className="btn-label">Klassenbuch</span></button>{access.current.school&&<button type="button" className="btn square home-button" aria-label="Zur Übersicht" title="Zur Übersicht" disabled={busy} onClick={goHome}><House size={20}/></button>}</div></div>{!selected?<div className="empty"><CalendarDays/><h3>{classDates.length?'Termin auswählen':'Noch kein Termin'}</h3><p>{classDates.length?'Bitte auf der Übersicht einen Termin wählen.':'Die Kursleitung legt den Unterrichtstermin an.'}</p></div>:selected.cancelled?<div className="cancel-notice"><CalendarDays/><h2>Unterricht fällt aus</h2><p>{selected.cancelled}</p><small>Für diesen Termin ist keine Meldung erforderlich.</small></div>:<>{!pupilRows.length?<div className="empty"><p>Für diese Klasse sind keine Schüler zugeteilt.</p></div>:<><div className="checklist">{pupilRows.map((p,i)=><div className="checkrow" key={p.id}><div className="studentname"><span className="avatar">{String(i+1).padStart(2,'0')}</span>{access.current.school?<button type="button" className="student-label name-button" dir="auto" title="Notfallkontakt" onClick={()=>void showEmergency(p.id,p.name)}><NameAge name={p.name} birthday={s!.students.find(x=>x.id===p.id)?.birthday} family={s!.students.find(x=>x.id===p.id)?.familySize}/></button>:<strong className="student-label" dir="auto"><NameAge name={p.name} birthday={s!.students.find(x=>x.id===p.id)?.birthday} family={s!.students.find(x=>x.id===p.id)?.familySize}/></strong>}</div><div className="status-buttons">{statuses.map(v=><button key={v} disabled={busy} title={v} aria-label={`${p.name}: ${v}`} aria-pressed={draft[p.id]===v} className={'status-btn '+v+(draft[p.id]===v?' chosen':'')} onClick={()=>{setDraft({...draft,[p.id]:v});setDirty(true);}}><span className="status-symbol" aria-hidden="true">{v==='anwesend'?<Check size={19}/>:<X size={19}/>}</span><span className="status-text">{v}</span></button>)}</div></div>)}</div><div className="submitbar"><div className="submit-info"><strong className="present-count"><span>{presentPupils}</span>/{pupilRows.length} anwesend</strong>{(dirty||!selected.reports[group!.id])&&<small>{dirty?'Änderungen noch nicht gesendet':'Voreinstellung: abwesend. Bitte prüfen und senden.'}</small>}</div><button className="btn primary" disabled={busy||pupilRows.some(p=>!draft[p.id])} onClick={()=>void submitAttendance()}><Send size={18}/>{busy?'Wird gesendet …':'Senden'}</button></div></>}</>}</section></>:
 <>
 {s!.demo&&<div className="alert error"><span>Testmodus: Dieser Kurs enthält fiktive Beispielschüler.</span><button disabled={busy} onClick={()=>{if(confirm('Alle Beispieldaten und ihre Testmeldungen entfernen?'))act({action:'clearDemo'},'Beispieldaten entfernt. Jetzt kannst du deinen echten Kurs einrichten.');}}>Beispieldaten entfernen</button></div>}
 {tab==='matrix'&&<section className="panel matrix-panel" aria-label="Anwesenheitstabelle"><div className="tablewrap" dir="rtl"><table className="matrix consolidated" dir="rtl" style={{width:`calc(var(--number-width) + var(--student-width) + ${Math.max(1,matrixSessions.length)} * var(--session-width))`}}><thead><tr><th className="number-column" scope="col">Nr.</th><th className="name-search student-column" scope="col"><SearchBox value={search} change={setSearch}/></th>{!matrixSessions.length&&<th className="no-session" scope="col"><button disabled={busy} onClick={()=>{setErr('');setModal('session');}}>Termin anlegen</button></th>}{matrixSessions.map(d=><th scope="col" className={'session-column'+(d.cancelled?' cancelled':'')} key={d.date}><button aria-label={`Termin ${shortDate(d.date)}${d.cancelled?' (Ausfall)':''} verwalten`} title={d.cancelled?`Ausfall: ${d.cancelled}`:shortDate(d.date)} onClick={()=>{setDate(d.date);setReason(d.cancelled||'');setModal('lesson');}}><small>{shortDay(d.date).slice(0,2)}</small><span>{d.date.slice(8)}.{d.date.slice(5,7)}.<span className="session-year">{d.date.slice(2,4)}</span></span></button></th>)}</tr></thead><tbody>{groupedStudents(s!).map((g,gi)=>{const pupils=g.students.filter(p=>filtered.some(x=>x.id===p.id));return pupils.length>0&&<Fragment key={g.id}><tr className={'group-divider band-'+gi%6}><td className="class-heading-cell" colSpan={Math.max(1,matrixSessions.length)+2}><div className="group-heading" dir="ltr"><strong>{displayClassName(g.name)}</strong><div className="class-heading-actions"><span>Anzahl {g.students.length}</span><button className="class-edit-button" aria-label={`${displayClassName(g.name)} bearbeiten`} title="Bearbeiten" onClick={()=>{setEditId(g.id);setErr('');setModal('classStudents');}}><Settings size={17}/></button></div></div></td></tr>{pupils.map(p=><tr className={'student-band band-'+gi%6} key={p.id}><td className="number-column">{g.students.indexOf(p)+1}</td><td className="student-column"><div className="matrix-name"><button type="button" className="student-label name-button" dir="auto" title="Kontaktdaten" onClick={()=>{setErr('');setContactFor(p.id);}}><NameAge name={p.name} birthday={p.birthday} family={p.familySize}/></button>{p.archived&&<small>Archiviert</small>}</div></td>{!matrixSessions.length&&<td className="attendance-cell no-session"><span className="muted" aria-label="Noch kein Termin">—</span></td>}{matrixSessions.map(d=><td className="attendance-cell" key={d.date}>{!d.roster.some(x=>x.id===p.id)?(d.cancelled?<span className="muted" title="nicht im Kurs" aria-label="nicht im Kurs">–</span>:<button type="button" className="cellstatus not-listed" aria-label={`${p.name}, ${shortDate(d.date)}: nicht in der Liste. Ändern`} title="Nicht in der Liste dieses Termins" onClick={()=>{setErr('');setEditId(p.id);setDate(d.date);setModal('mark');}}>–</button>):d.cancelled?<span className="cancel-cell" title={`Ausfall: ${d.cancelled}`} aria-label={`Ausfall: ${d.cancelled}`}>Ausfall</span>:<button type="button" aria-label={`${p.name}, ${shortDate(d.date)}: ${d.marks[p.id]||'nicht gemeldet'}. Ändern`} title={d.marks[p.id]||'Nicht gemeldet'} className={'cellstatus '+(d.marks[p.id]||'offen')} onClick={()=>{setErr('');setEditId(p.id);setDate(d.date);setModal('mark');}}>{d.marks[p.id]==='anwesend'?<Check size={15}/>:d.marks[p.id]==='abwesend'?<X size={15}/>:d.marks[p.id]==='entschuldigt'?'E':''}</button>}</td>)}</tr>)}</Fragment>;})}</tbody></table></div>{!s!.students.length&&<div className="empty"><p>Noch keine Schüler. Füge zuerst Namen hinzu.</p></div>}</section>}
 {tab==='groups'&&<>{s!.school&&<section className="panel school-link-card"><div><h2>Schul-Link</h2><p>Ein Link für alle Lehrer: Er zeigt alle Klassen zur Auswahl. Wer ihn hat, erreicht jede Klasse.</p></div><div className="groupcard-links"><button className="btn primary" onClick={copySchool}><Copy size={16}/>Link kopieren</button><a className="btn" href={schoolLink()} target="_blank" rel="noreferrer">Anzeigen</a><button className="textbutton muted" disabled={busy} onClick={()=>{if(confirm('Schul-Link erneuern? Der bisherige Schul-Link wird sofort ungültig. Danach bitte den neuen Link an alle Lehrer weitergeben.'))void rotateSchool();}}>Link erneuern</button></div></section>}<div className="manage-lists"><section className="panel manage-list" aria-labelledby="classes-title"><div className="manage-head"><h2 id="classes-title">Klassen <small>{s!.groups.length}</small></h2><button className="btn primary" disabled={busy||s!.groups.length>=30} onClick={()=>{setEditId('');setGname('');setErr('');setModal('group');}}><Plus size={17}/>Neue Klasse</button></div>{!s!.groups.length?<p className="editor-empty">Noch keine Klassen angelegt.</p>:<ul className="manage-rows">{s!.groups.map((g,i)=><li className="manage-row" key={g.id}><span className="group-avatar">{String(i+1).padStart(2,'0')}</span><strong className="manage-name" dir="auto">{displayClassName(g.name)}</strong><div className="manage-actions"><button type="button" className="icon-action" aria-label={`Klassenbuch ${displayClassName(g.name)}`} title="Klassenbuch" onClick={()=>{setBookGroup(g.id);setBookModal('list');}}><BookOpen size={18}/></button><button type="button" className="icon-action" disabled={busy} aria-label={`${displayClassName(g.name)} bearbeiten`} title="Bearbeiten" onClick={()=>{setEditId(g.id);setGname(displayClassName(g.name));setErr('');setModal('group');}}><Pencil size={18}/></button><button type="button" className="icon-action danger" disabled={busy} aria-label={`${displayClassName(g.name)} löschen`} title="Klasse löschen" onClick={()=>{setEditId(g.id);setErr('');setModal('deleteGroup');}}><Trash2 size={18}/></button></div></li>)}</ul>}</section>
 <section className="panel manage-list" aria-labelledby="teachers-title"><div className="manage-head"><h2 id="teachers-title">Lehrer <small>{teacherList.length}</small></h2><button className="btn primary" disabled={busy||teacherList.length>=300} onClick={()=>{setEditId('');setNames('');setErr('');setModal('teacher');}}><Plus size={17}/>Neuer Lehrer</button></div>{!teacherList.length?<p className="editor-empty">Noch keine Lehrer eingetragen.</p>:<ul className="manage-rows">{teacherList.map(t=><li className="manage-row" key={t.id}><span className="group-avatar"><UserRound size={16}/></span><strong className="manage-name student-label" dir="auto">{t.name}</strong><div className="manage-actions"><button type="button" className="icon-action" disabled={busy} aria-label={`${t.name} bearbeiten`} title="Bearbeiten" onClick={()=>{setEditId(t.id);setNames(t.name);setErr('');setModal('teacher');}}><Pencil size={18}/></button><button type="button" className="icon-action danger" disabled={busy} aria-label={`${t.name} entfernen`} title="Lehrer entfernen" onClick={()=>removeTeacher(t.id,t.name)}><Trash2 size={18}/></button></div></li>)}</ul>}</section></div></>}
 </>}
 </>}
 </main></div>
 {listEditor&&<CourseListsEditor courses={courses} busy={busy} error={err} onClose={()=>setListEditor(false)} onSave={saveLists}/>}
  {bookModal==='list'&&s&&<ClassBookList entries={book} loading={!bookLoaded} error={bookErr} className={displayClassName((groupMode?group:s.groups.find(g=>g.id===bookGroup))?.name||'')} onClose={()=>setBookModal('')} onEdit={groupMode?day=>openBookEditor(day,'list'):undefined} onAdd={groupMode&&bookLoaded?()=>openBookEditor('','list'):undefined}/>}
 {bookModal==='edit'&&groupMode&&<ClassBookEditor key={bookDate||'new'} entries={book} lessons={s!.sessions.map(d=>d.date)} initialDate={bookDate||undefined} busy={busy} error={err} onClose={()=>{setErr('');setBookModal(bookFrom);}} onSave={(entry,expected)=>writeBook(()=>saveClassEntry(access.current,entry,expected),expected?'Klassenbuch-Eintrag gespeichert.':'Klassenbuch-Eintrag hinzugefügt.')} onDelete={(day,expected)=>writeBook(()=>deleteClassEntry(access.current,day,expected),'Klassenbuch-Eintrag gelöscht.')}/>}
 {modal==='classPreview'&&s&&selected&&<ClassAttendancePreview state={s} session={selected} groupId={editId} onClose={()=>setModal('')}/>}
 {modal==='classStudents'&&s&&<ClassStudentsEditor key={data!.course+':'+editId} state={s} groupId={editId} busy={busy} error={err} onClose={()=>setModal('')} onSave={(original,students)=>act({action:'editClassStudents',group:editId,original,students},'Klasse gespeichert.')}/>}
 {(modal==='session'||modal==='deleteSessions')&&s&&<SessionDatesEditor mode={modal==='session'?'add':'delete'} sessions={s.sessions} busy={busy} error={err} onClose={()=>setModal('')} onSave={dates=>act({action:modal==='session'?'sessions':'deleteSessions',dates},modal==='session'?dates.length+' Termine angelegt.':dates.length+' Termine gelöscht.')}/>}
 {!groupMode&&tab==='registrations'&&s&&<Registrations list={contacts?.registrations??null} groups={s.groups} today={today()} busy={busy} onAccept={acceptAll} onReject={reject}/>}
 {!groupMode&&contactFor&&s&&(()=>{const p=s.students.find(x=>x.id===contactFor);if(!p)return null;const family=contacts?.families.find(f=>contactFor in f.children)||null;
  return <ContactEditor key={contactFor+(family?.id||'')} student={p} family={family} families={contacts?.families||[]} today={today()} pupils={s.students.filter(x=>!x.archived).map(x=>({id:x.id,name:x.name,group:displayClassName(s.groups.find(g=>g.id===x.group)?.name||'Ohne Klasse'),birthday:x.birthday}))} onOpen={id=>setContactFor(id)} onClose={()=>setContactFor('')} onSave={(f,name,released)=>saveContact(p.id,f,name,released)}/>;})()}
 {emergency&&<div className="modal-backdrop" onClick={e=>{if(e.target===e.currentTarget)setEmergency(null);}}><section className="modal emergency-modal" role="dialog" aria-modal="true" aria-labelledby="emergency-title"><button className="close" onClick={()=>setEmergency(null)} aria-label="Dialog schließen"><X/></button>
  <h2 id="emergency-title" dir="auto">{emergency.name}</h2>
  {emergency.value===undefined?<p className="hint">Wird geladen …</p>:emergency.error?<p className="form-error" role="alert">{emergency.error}</p>:!emergency.value||(!emergency.value.phone&&!emergency.value.address&&!emergency.value.siblings?.length)?<p className="hint">Für dieses Kind sind keine Kontaktdaten hinterlegt. Bitte die Schulverwaltung fragen.</p>:<div className="emergency-facts">
   {!!emergency.value.siblings?.length&&<div className="emergency-siblings"><span className="emergency-label"><Users size={16}/>Geschwister</span><ul>{emergency.value.siblings.map((x,i)=><li key={i}><strong dir="auto"><NameAge name={x.name} birthday={x.birthday}/></strong>{x.group&&<small> · {x.group}</small>}</li>)}</ul></div>}
   {emergencyPhones(emergency.value).map(line=><a key={line} className="btn primary emergency-call" href={telLink(line)}><Phone size={18}/><span dir="auto">{line}</span></a>)}
   {emergency.value.address&&<p className="emergency-address"><MapPin size={18}/><span dir="auto">{emergency.value.address}</span></p>}
  </div>}
  <div className="modal-actions"><button type="button" className="btn" onClick={()=>setEmergency(null)}>Schließen</button></div>
 </section></div>}
 {modal&&!['classPreview','classStudents','session','deleteSessions'].includes(modal)&&<div className="modal-backdrop" onClick={e=>{if(e.target===e.currentTarget&&!busy)setModal('');}}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><button className="close" disabled={busy} onClick={()=>setModal('')} aria-label="Dialog schließen"><X/></button><h2 id="modal-title">{({students:'Hinzufügen',session:'Termin anlegen',export:'Word exportieren',cancel:'Unterricht fällt aus',group:editId?'Klasse bearbeiten':'Neue Klasse',teacher:editId?'Lehrer bearbeiten':'Neuer Lehrer',schoolLink:'Schul-Link',rename:'Name ändern',title:'Listenname ändern',student:'Schüler bearbeiten',mark:'Anwesenheit ändern',lesson:'Termin',deleteGroup:'Klasse löschen',deleteStudent:'Schüler dauerhaft löschen'} as any)[modal]}</h2><form onSubmit={e=>{e.preventDefault();if(modal==='students')act({action:'addStudents',names,group:addGroup},'Schüler hinzugefügt. Du kannst sie jetzt Klassen zuteilen.');if(modal==='lesson')act({action:'cancel',date,reason},'Unterrichtsausfall gespeichert.');if(modal==='group')act({action:'group',id:editId,name:gname},editId?'Klasse gespeichert.':'Klasse angelegt.');if(modal==='teacher')saveTeacher();if(modal==='rename')act({action:'renameStudent',id:editId,name:names});if(modal==='title')act({action:'title',title:names},'Listenname gespeichert.');if(modal==='export')exportFile();if(modal==='deleteGroup')act({action:'deleteGroup',id:editId},'Klasse gelöscht. Die Schüler bleiben im Kurs.');if(modal==='deleteStudent')void deletePupil(editId);}}>
 {modal==='students'&&<><label htmlFor="names">Namen</label><textarea autoFocus id="names" required rows={9} placeholder={'Anna Beispiel\nBen Beispiel\nClara Beispiel'} value={names} onChange={e=>setNames(e.target.value)}/><label>Zuordnung<select value={addGroup} onChange={e=>setAddGroup(e.target.value)}><option value="">Ohne</option>{s!.groups.map(g=><option key={g.id} value={g.id}>{displayClassName(g.name)}</option>)}</select></label></>}
 {modal==='mark'&&(()=>{const p=s!.students.find(p=>p.id===editId),d=s!.sessions.find(x=>x.date===date),listed=!!d?.roster.some(x=>x.id===editId),cur=listed?d?.marks[editId]||'':'-';return p&&d&&<><h3 dir="auto">{p.name}</h3><p className="hint mark-date">{shortDay(d.date)}</p><div className="mark-choices" role="radiogroup" aria-label="Status wählen">{([['anwesend','Anwesend',Check],['abwesend','Abwesend',X],...(listed?[['','Nicht gemeldet',null]] as const:[])] as const).map(([st,label,Icon])=><button type="button" key={st||'none'} role="radio" aria-checked={cur===st} disabled={busy} className={'mark-choice '+(st||'offen')+(cur===st?' active':'')} onClick={()=>{if(cur===st){setModal('');return;}act({action:'mark',date:d.date,id:p.id,status:st},'Anwesenheit geändert.');}}><span className={'cellstatus '+(st||'offen')}>{Icon&&<Icon size={15}/>}</span>{label}</button>)}</div><p className="hint">{listed?'Die Änderung gilt sofort, auch für ältere Termine.':'Der Schüler stand an diesem Termin noch nicht in der Liste und wird mit dem gewählten Status nachgetragen.'}</p></>;})()}
 {modal==='student'&&(()=>{const p=s!.students.find(p=>p.id===editId);return p&&<><h3  dir="auto">{p.name}</h3><label>Klasse<select disabled={busy} value={p.group} onChange={e=>act({action:'assign',id:p.id,group:e.target.value})}><option value="">Ohne Klasse</option>{s!.groups.map(g=><option key={g.id} value={g.id}>{displayClassName(g.name)}</option>)}</select></label><div className="student-actions"><button type="button" className="btn" onClick={()=>{setNames(p.name);setModal('rename');}}>Name ändern</button><button type="button" className="btn" disabled={busy} onClick={()=>act({action:'archive',id:p.id})}>{p.archived?'Reaktivieren':'Archivieren'}</button><button type="button" className="btn danger" onClick={()=>setModal('deleteStudent')}>Löschen</button></div><p className="hint">Die Zuteilung wird für heutige und zukünftige Termine übernommen.</p></>;})()}
 {modal==='lesson'&&<><h3>{shortDate(date)}</h3><label>Ausfallgrund<input autoFocus required maxLength={200} placeholder="Eigenen Grund eingeben" value={reason} onChange={e=>setReason(e.target.value)}/></label><div className="lesson-actions"><button type="button" className="btn danger" disabled={busy} onClick={()=>{if(confirm(`Den ${shortDate(date)} zurücksetzen? Alle Anwesenheitsmeldungen, Klassenmeldungen und der Ausfallgrund für diesen Tag werden gelöscht. Der Termin bleibt bestehen.`))act({action:'resetSession',date},'Tag zurückgesetzt. Alle Schüler stehen wieder auf nicht gemeldet.');}}>Tag zurücksetzen</button><button type="button" className="btn danger" disabled={busy} onClick={()=>{if(confirm(`Den Termin ${shortDate(date)} endgültig löschen? Der Termin, alle Anwesenheitseinträge und Klassenmeldungen dieses Tages werden entfernt. Das lässt sich nicht rückgängig machen.`))act({action:'deleteSession',date},'Termin und zugehörige Meldungen gelöscht.');}}><Trash2 size={16}/>Termin löschen</button><button type="button" className="btn" disabled={busy} onClick={()=>{setErr('');setModal('deleteSessions');}}>Mehrere Termine löschen</button></div></>}
 {modal==='export'&&(()=>{const count=s?exportRowsFor(s,from,to).length:0,pages=exportPages(Array(count).fill(null)).length,min=Number(minPresent),lists=s&&Number.isInteger(min)&&min>=0?studentLists(s,listGroup,min):[],pupils=lists.reduce((n,l)=>n+l.pupils.length,0),listPageCount=studentListPageCount(lists,listGroup);return <>
 <div className="segmented" role="radiogroup" aria-label="Export wählen">{([['attendance','Anwesenheiten'],['students','Schülerliste']] as const).map(([id,label])=><button type="button" key={id} role="radio" aria-checked={exportKind===id} className={exportKind===id?'active':''} onClick={()=>{setErr('');setExportKind(id);}}>{label}</button>)}</div>
 {exportKind==='attendance'?<>
  <button type="button" className={'btn all-dates'+(!from&&!to?' active':'')} aria-pressed={!from&&!to} onClick={()=>{setFrom('');setTo('');}}>{!from&&!to&&<Check size={16}/>}Alle Termine</button>
  <div className="date-range"><label>Von<input type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label><label>Bis<input type="date" value={to} onChange={e=>setTo(e.target.value)}/></label></div>
  <div className="info-box"><Download size={20}/><p>{count} Termine auf {count?pages:0} {pages===1?'Seite':'Seiten'}.</p></div>
 </>:<>
  <label>Klasse<select value={listGroup} onChange={e=>setListGroup(e.target.value)}><option value="">Alle Klassen</option>{s!.groups.map(g=><option key={g.id} value={g.id}>{displayClassName(g.name)}</option>)}</select></label>
  <label>Mindestens so oft anwesend<input type="number" inputMode="numeric" min={0} max={1000} step={1} required value={minPresent} onChange={e=>setMinPresent(e.target.value)}/></label>
  <p className="hint">Schüler, die seltener anwesend waren, erscheinen nicht auf der Liste. 0 = alle Schüler.</p>
  <div className="info-box"><Download size={20}/><p>{pupils} Schüler auf {listPageCount} {listPageCount===1?'Seite':'Seiten'} (eine Klasse pro Seite{listGroup?'':', vorne eine Übersicht mit der Anzahl je Klasse'}).</p></div>
 </>}
</>;})()}
 {modal==='group'&&<label>Name<input required maxLength={100} autoFocus dir="auto" value={gname} onChange={e=>setGname(e.target.value)}/></label>}{modal==='teacher'&&<label>Name<input required maxLength={150} autoFocus dir="auto" className="student-label" value={names} onChange={e=>setNames(e.target.value)}/></label>}
 {modal==='deleteStudent'&&<><p><strong dir="auto">{s!.students.find(p=>p.id===editId)?.name}</strong> wird aus der Schülerliste und aus allen Unterrichtsterminen entfernt. Sämtliche Anwesenheitseinträge dieses Schülers werden dauerhaft gelöscht. Das lässt sich nicht rückgängig machen.</p></>}
 {modal==='deleteGroup'&&<p>Die Klasse <strong>{displayClassName(s!.groups.find(g=>g.id===editId)?.name||'')}</strong> wird entfernt. Die Schüler bleiben im Kurs unter „Ohne Klasse“. Frühere Termine und Anwesenheiten bleiben erhalten. Die Zuteilung für heutige und zukünftige Termine wird aufgehoben. Das Klassenbuch dieser Klasse wird gelöscht.</p>}
 {(modal==='rename'||modal==='title')&&<label>{modal==='title'?'Listenname':'Name'}<input autoFocus required disabled={busy} maxLength={modal==='rename'?150:100} value={names} onChange={e=>setNames(e.target.value)}/></label>}
 {modal==='schoolLink'&&<><p>Diesen Link kopieren und an alle Lehrer weitergeben.</p><textarea readOnly value={schoolLink()} onFocus={e=>e.target.select()} rows={4}/></>}
 
 {err&&<p className="form-error" role="alert">{err}</p>}<div className="modal-actions"><button type="button" className="btn" disabled={busy} onClick={()=>setModal('')}>Schließen</button>{!['schoolLink','student','mark'].includes(modal)&&<button className={'btn '+(['deleteStudent','deleteGroup'].includes(modal)?'danger':'primary')} disabled={busy||(['title','teacher'].includes(modal)&&!names.trim())||(modal==='group'&&!gname.trim())} type="submit">{busy?'Wird gespeichert …':modal==='export'?'Word herunterladen':modal==='students'||(['group','teacher'].includes(modal)&&!editId)?'Hinzufügen':modal==='lesson'?'Ausfall speichern':modal==='deleteGroup'?'Klasse löschen':modal==='deleteStudent'?'Dauerhaft löschen':'Speichern'}</button>}</div></form></section></div>}
 </div>;
}
function Stat({icon,label,value,detail}:any){return <section className="stat"><div className="stat-top"><span>{label}</span><span className="stat-icon">{icon}</span></div><strong className="stat-value">{value}</strong>{detail&&<p>{detail}</p>}</section>;}
function SearchBox({value,change}:any){return <label className="search"><Search size={17}/><input value={value} onChange={e=>change(e.target.value)} placeholder="Schüler suchen …" aria-label="Schüler suchen"/></label>;}

