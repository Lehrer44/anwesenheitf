import assert from 'node:assert/strict';
import {initial,mutate,groupView} from '../src/model.ts';
import {makeDocx} from '../src/export.ts';
import {writeFileSync} from 'node:fs';
const s=initial(7);mutate(s,{action:'addStudents',names:'Müller & <Anna>\nBen Beispiel\nClara Beispiel'});mutate(s,{action:'distribute'});mutate(s,{action:'session',date:'2026-10-12'});
const g=s.groups[0],id=s.students[0].id;
const old=s.sessions[0].roster[0].group;
mutate(s,{action:'assign',id,group:s.groups[1].id});assert.equal(s.sessions[0].roster[0].group,old);
assert.throws(()=>mutate(s,{action:'submit',date:'2026-10-12',marks:{}},g));
assert.throws(()=>mutate(s,{action:'mark',date:'2026-10-12',id,status:'abwesend'},g));
mutate(s,{action:'submit',date:'2026-10-12',marks:{[id]:'anwesend'}},g);
assert.equal(s.sessions[0].marks[id],'anwesend');assert.ok(s.sessions[0].reports[g.id]);
const view=groupView(s,g);assert.equal(view.sessions[0].roster.length,1);assert.equal(view.groups[0].token,undefined);assert.equal(Object.keys(view.sessions[0].marks).length,1);
mutate(s,{action:'cancel',date:'2026-10-12',reason:'Ferien'});assert.throws(()=>mutate(s,{action:'submit',date:'2026-10-12',marks:{[id]:'abwesend'}},g));
mutate(s,{action:'restore',date:'2026-10-12'});assert.equal(s.sessions[0].marks[id],'anwesend');
mutate(s,{action:'session',date:'2026-10-19'});mutate(s,{action:'cancel',date:'2026-10-19',reason:'Feiertag'});
writeFileSync(process.env.KURSBLICK_TEST_EXPORT || './test-export.docx',makeDocx(s));
assert.throws(()=>mutate(s,{action:'session',date:'2026-10-12'}));
mutate(s,{action:'archive',id});assert.equal(s.sessions[0].roster.length,3);
const demo=initial(7);mutate(demo,{action:'demo'});assert.equal(demo.students.length,100);assert.throws(()=>mutate(demo,{action:'addStudents',names:'Echte Person'}));mutate(demo,{action:'clearDemo'});assert.equal(demo.students.length,0);
console.log('Model checks passed: group boundaries, completeness, history, cancellation, demo reset.');


// The administration adds a pupil who joined later to a past lesson; class links and future lessons cannot.
{const t=initial(2);mutate(t,{action:'addStudents',names:'Anna\nBen'});mutate(t,{action:'distribute'});mutate(t,{action:'session',date:'2020-01-04'});mutate(t,{action:'session',date:'2999-01-04'});
 mutate(t,{action:'addStudents',names:'Neu'});const neu=t.students.find(p=>p.name==='Neu')!;
 assert.throws(()=>mutate(t,{action:'mark',date:'2020-01-04',id:neu.id,status:'anwesend'}),/Klasse zuteilen/);
 mutate(t,{action:'assign',id:neu.id,group:t.groups[0].id});
 assert.throws(()=>mutate(t,{action:'mark',date:'2020-01-04',id:neu.id,status:'anwesend'},t.groups[0]));
 assert.throws(()=>mutate(t,{action:'mark',date:'2020-01-04',id:neu.id,status:''}));
 const future=t.sessions.find(d=>d.date==='2999-01-04')!;if(!future.roster.some(p=>p.id===neu.id))assert.throws(()=>mutate(t,{action:'mark',date:'2999-01-04',id:neu.id,status:'anwesend'}));
 mutate(t,{action:'mark',date:'2020-01-04',id:neu.id,status:'anwesend'});const past=t.sessions.find(d=>d.date==='2020-01-04')!;
 assert.equal(past.roster.find(p=>p.id===neu.id)?.group,t.groups[0].id);assert.equal(past.marks[neu.id],'anwesend');assert.equal(past.roster.length,3);
 mutate(t,{action:'mark',date:'2020-01-04',id:neu.id,status:'abwesend'});assert.equal(past.marks[neu.id],'abwesend');assert.equal(past.roster.length,3);
 console.log('Late pupils can be added to past lessons by the administration.');}

// Accepted registrations keep their pupil IDs and can be repeated without duplicates.
{const t=initial(2);const g=t.groups[1].id;
 mutate(t,{action:'enroll',pupils:[{id:'reg-1-0',name:'Lina Beispiel',group:g,birthday:'2016-03-02'},{id:'reg-1-1',name:'Omar Beispiel',group:'missing',birthday:'bad'}]});
assert.equal(t.students.find(p=>p.id==='reg-1-0')!.birthday,'2016-03-02');assert.equal(t.students.find(p=>p.id==='reg-1-1')!.birthday,undefined);
mutate(t,{action:'details',pupils:[{id:'reg-1-1',name:'Omar B.',birthday:'2018-09-15'},{id:'reg-1-0',birthday:''},{id:'nobody',birthday:'2010-01-01'}]});
assert.equal(t.students.find(p=>p.id==='reg-1-1')!.name,'Omar B.');assert.equal(t.students.find(p=>p.id==='reg-1-1')!.birthday,'2018-09-15');assert.equal(t.students.find(p=>p.id==='reg-1-0')!.birthday,undefined);
mutate(t,{action:'details',pupils:[{id:'reg-1-1',name:'Omar Beispiel'}]});
mutate(t,{action:'details',pupils:[{id:'reg-1-0',family:'fam-1'},{id:'reg-1-1',family:'fam-1'}]});assert.deepEqual(t.students.filter(p=>p.family).map(p=>p.familySize),[2,2]);
mutate(t,{action:'details',pupils:[{id:'reg-1-1',family:''}]});assert.equal(t.students.find(p=>p.id==='reg-1-0')!.familySize,undefined);assert.equal(t.students.find(p=>p.id==='reg-1-1')!.family,undefined);
 mutate(t,{action:'enroll',pupils:[{id:'reg-1-0',name:'Lina Beispiel',group:g}]});
 assert.deepEqual(t.students.map(p=>[p.id,p.name,p.group]),[['reg-1-0','Lina Beispiel',g],['reg-1-1','Omar Beispiel','']]);
 assert.throws(()=>mutate(t,{action:'enroll',pupils:[{id:'bad id',name:'X'}]}));assert.throws(()=>mutate(t,{action:'enroll',pupils:[]}));
 console.log('Registrations enroll pupils once with their IDs.');}
