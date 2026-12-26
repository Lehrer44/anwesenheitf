import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {initial,mutate,teacherRowId,syncReportingTeachers} from '../src/model.ts';
import {makeDocx,exportRowsFor,exportPages,exportRows,studentLists,listPages,makeStudentListDocx} from '../src/export.ts';
function entries(bytes:Uint8Array){const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),files:Record<string,string>={};let i=0;const decoder=new TextDecoder();while(view.getUint32(i,true)===0x04034b50){const size=view.getUint32(i+18,true),names=view.getUint16(i+26,true),extra=view.getUint16(i+28,true);const path=decoder.decode(bytes.subarray(i+30,i+30+names)),start=i+30+names+extra;files[path]=decoder.decode(bytes.subarray(start,start+size));i=start+size;}return files;}
const s=initial(2);mutate(s,{action:'addStudents',names:'Anna\nBen',group:s.groups[0].id});mutate(s,{action:'addStudents',names:'Clara',group:s.groups[1].id});
mutate(s,{action:'group',id:s.groups[0].id,name:'Klasse 1'});mutate(s,{action:'group',id:s.groups[1].id,name:'Klasse 2'});mutate(s,{action:'editTeachers',original:[],teachers:[{name:'Lehrer A'},{name:'Lehrer B'}]});
for(const date of ['2026-11-11','2026-11-13','2026-11-15','2026-12-01'])mutate(s,{action:'session',date});
syncReportingTeachers(s,'2026-11-01');
const [d1,d2,d3]=s.sessions,[a,b]=s.teachers!;
for(const p of s.students)d1.marks[p.id]='anwesend';d1.marks[s.students[1].id]='abwesend';d1.marks[teacherRowId(a.id)]='anwesend';d1.marks[teacherRowId(b.id)]='anwesend';
d2.cancelled='Ferien';
const rows=exportRowsFor(s,'','','2026-11-20');
// 11.11.2026 is a Wednesday ("الأربعاء"); counts only for past lessons, cancelled lessons marked.
assert.deepEqual(rows[0],{day:'الأربعاء',date:'11.11.2026',pupils:'2',teachers:'2'});
assert.deepEqual(rows[1],{day:'الجمعة',date:'13.11.2026',pupils:'ملغى',teachers:''});
assert.deepEqual(rows[2],{day:'الأحد',date:'15.11.2026',pupils:'0',teachers:'0'});
assert.deepEqual(rows[3],{day:'الثلاثاء',date:'01.12.2026',pupils:'',teachers:''});
assert.deepEqual(exportRowsFor(s,'2026-11-12','2026-11-15','2026-11-20').map(r=>r.date),['13.11.2026','15.11.2026']);
// Up to 36 dates one table; more dates are split evenly into two tables, at most 72 per page.
const n=(k:number)=>Array.from({length:k},(_,i)=>({day:'',date:String(i),pupils:'',teachers:''}));
assert.equal(exportRows,36);
assert.deepEqual(exportPages(n(36)).map(([r,l])=>[r.length,l?.length??null]),[[36,null]]);
assert.deepEqual(exportPages(n(37)).map(([r,l])=>[r.length,l?.length??null]),[[19,18]]);
assert.deepEqual(exportPages(n(72)).map(([r,l])=>[r.length,l?.length??null]),[[36,36]]);
assert.deepEqual(exportPages(n(100)).map(([r,l])=>[r.length,l?.length??null]),[[36,36],[14,14]]);
assert.deepEqual(exportPages(n(100))[0][0].map(r=>r.date).slice(0,2),['0','1']);assert.equal(exportPages(n(100))[0][1]![0].date,'36');
// The document is right-to-left Arabic with the template's header and gray stripes.
const doc=entries(makeDocx(s,'','','2026-11-20'))['word/document.xml'];
for(const text of ['جدول حضور الطلاب والمدرسين','اليوم','التاريخ','الطلاب','>المدرسون<','<w:bidiVisual/>','w:fill="D9D9D9"','w:fill="F2F2F2"','11.11.2026','ملغى','w:w="11906"'])assert.ok(doc.includes(text),text);
assert.ok(!doc.includes('المدرسون 2'));assert.equal((doc.match(/<w:tbl>/g)||[]).length,1);assert.ok(!doc.includes('w:type="page"'));
const many=structuredClone(s);many.sessions=[];for(let i=0;i<80;i++){const d=new Date(Date.UTC(2026,0,1+i*2));mutate(many,{action:'session',date:d.toISOString().slice(0,10)});}
const big=makeDocx(many,'','','2026-03-01'),bigDoc=entries(big)['word/document.xml'];
assert.equal((bigDoc.match(/<w:tbl>/g)||[]).length,2);assert.equal((bigDoc.match(/w:type="page"/g)||[]).length,1);assert.equal((bigDoc.match(/<w:gridCol w:w="446"\/>/g)||[]).length,2);
assert.ok(entries(big)['[Content_Types].xml'].includes('wordprocessingml.document.main+xml'));
writeFileSync('test-formatted-export.docx',big);
// Pupil list: only pupils present at least n times, one class per page, extra columns for long classes.
assert.deepEqual(studentLists(s,'',0).map(l=>[l.name,l.pupils]),[['Klasse 1',['Anna','Ben']],['Klasse 2',['Clara']]]);
assert.deepEqual(studentLists(s,'',1).map(l=>l.pupils),[['Anna'],['Clara']]);
assert.deepEqual(studentLists(s,'',2).map(l=>l.pupils),[[],[]]);
assert.deepEqual(studentLists(s,s.groups[1].id,0).map(l=>l.name),['Klasse 2']);
const names=(k:number)=>Array.from({length:k},(_,i)=>'P'+i);
assert.deepEqual(listPages(names(36)).map(p=>p.map(c=>c.length)),[[36]]);
assert.deepEqual(listPages(names(37)).map(p=>p.map(c=>c.length)),[[19,18]]);
assert.deepEqual(listPages(names(80)).map(p=>p.map(c=>c.length)),[[27,27,26]]);
assert.deepEqual(listPages(names(120)).map(p=>p.map(c=>c.length)),[[36,36,36],[12]]);
assert.deepEqual(listPages([]),[[[]]]);
const list=entries(makeStudentListDocx(s,'',0))['word/document.xml'];
for(const text of ['Klasse 1','Klasse 2','الاسم','الرقم','Anna','Clara','<w:bidiVisual/>','w:fill="D9D9D9"'])assert.ok(list.includes(text),text);
// Numbers run on across columns and pages, so the last number is the class size; the page width is respected.
const long=structuredClone(s);mutate(long,{action:'addStudents',names:names(118).join('\n'),group:long.groups[0].id});
const longDoc=entries(makeStudentListDocx(long,long.groups[0].id,0))['word/document.xml'],nums=[...longDoc.matchAll(/<w:t xml:space="preserve">(\d+)<\/w:t>/g)].map(m=>Number(m[1]));
assert.deepEqual(nums.sort((a,b)=>a-b),Array.from({length:120},(_,i)=>i+1));assert.equal((longDoc.match(/w:type="page"/g)||[]).length,1);
const width=Math.max(...[...longDoc.matchAll(/<w:tblW w:w="(\d+)"/g)].map(m=>Number(m[1])));assert.ok(width<=11906-851*2,String(width));
assert.equal((list.match(/w:type="page"/g)||[]).length,1);
const one=entries(makeStudentListDocx(s,s.groups[0].id,1))['word/document.xml'];assert.ok(one.includes('Anna')&&!one.includes('Ben')&&!one.includes('Klasse 2'));
// All classes: an overview table comes first (total, then each class with its count); a single class has none.
const sumDoc=entries(makeStudentListDocx(s,'',0))['word/document.xml'];
assert.ok(sumDoc.indexOf('المجموع')>-1&&sumDoc.indexOf('المجموع')<sumDoc.indexOf('Anna'));
const firstTable=sumDoc.slice(sumDoc.indexOf('<w:tbl>'),sumDoc.indexOf('</w:tbl>'));for(const text of ['المجموع','>3<','Klasse 1','>2<','Klasse 2','>1<'])assert.ok(firstTable.includes(text),text);
assert.ok(firstTable.indexOf('المجموع')<firstTable.indexOf('Klasse 1'));
assert.ok(!entries(makeStudentListDocx(s,s.groups[0].id,0))['word/document.xml'].includes('المجموع'));
assert.ok(entries(makeStudentListDocx(s,'',1))['word/document.xml'].includes('>2<'));
assert.deepEqual(listPages(names(100),31).map(p=>p.map(c=>c.length)),[[31,31,31],[7]]);
const nums2=[...entries(makeStudentListDocx(long,'',0))['word/document.xml'].matchAll(/<w:t xml:space="preserve">(\d+)<\/w:t>/g)].map(m=>Number(m[1]));
for(let i=1;i<=120;i++)assert.ok(nums2.includes(i),String(i));
console.log('Pupil list checks passed: minimum attendance, chosen class, one class per page and extra columns.');
console.log('Export checks passed: Arabic Word layout, weekday names, counts for past lessons only, cancellations, date filtering, one or two tables per page and page breaks.');
