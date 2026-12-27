// Registration of new pupils through the school link and the private contact data of the administration.
export type Gender='m'|'w';
export type Phone={label:string,number:string};
export type ChildInput={first:string,last:string,gender:Gender|'',birthday:string,group:string};
export type FamilyInput={mother:string,father:string,phones:Phone[],street:string,zip:string,city:string};
// registrations/{id}: written by the school link, readable only by the administration.
export type Registration=FamilyInput&{id:string,children:ChildInput[],signature:string,consent:string,createdAt:string};
export type Child={first:string,last:string,gender:Gender|'',birthday:string};
// courses/{id}/families/{id}: contact data of one family; children are keyed by pupil ID.
export type Family=FamilyInput&{id:string,children:Record<string,Child>,signature:string,consent:string,signedAt:string};
// portals/{hash}/emergency/{pupil}: what teachers can read: all phone numbers (one per line), the address and the siblings.
export type Sibling={name:string,group:string,birthday:string};
export type Emergency={phone:string,address:string,siblings?:Sibling[]};
// Pupils as the emergency entries name them: shown name, class name and birthday.
export type Roster=Map<string,{name:string,group:string,birthday?:string}>;
export const maxChildren=10,maxPhones=6,minAge=5,signaturePrefix='data:image/png;base64,';
export const genderLabel={m:'männlich',w:'weiblich'} as const;
export const emptyChild=(group=''):ChildInput=>({first:'',last:'',gender:'',birthday:'',group});
export const emptyFamily=():FamilyInput=>({mother:'',father:'',phones:[{label:'Mutter',number:''},{label:'Vater',number:''}],street:'',zip:'',city:'Berlin'});
export const fullName=(c:{first:string,last:string})=>[c.first.trim(),c.last.trim()].filter(Boolean).join(' ');
// Existing pupils only have one name field: the first word becomes the first name.
export function splitName(name:string){const parts=name.trim().split(/\s+/);return {first:parts[0]||'',last:parts.slice(1).join(' ')};}
export const daysInMonth=(year:number,month:number)=>new Date(year,month,0).getDate();
export function validDate(v:string){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;
 const [y,m,d]=v.split('-').map(Number);return y>=1900&&m>=1&&m<=12&&d>=1&&d<=daysInMonth(y,m);
}
export function age(birthday:string,today:string){
 if(!validDate(birthday)||birthday>today)return null;
 const [y,m,d]=birthday.split('-').map(Number),[ty,tm,td]=today.split('-').map(Number);
 return ty-y-(tm<m||(tm===m&&td<d)?1:0);
}
export const ageLabel=(birthday:string,today:string)=>{const a=age(birthday,today);return a===null?'':a===1?'1 Jahr':a+' Jahre';};
const clip=(v:unknown,max:number)=>String(v??'').trim().slice(0,max);
const phoneDigits=(n:string)=>n.replace(/\D/g,'').length;
export const usedPhones=(phones:Phone[])=>phones.map(p=>({label:clip(p.label,40),number:clip(p.number,40)})).filter(p=>p.number);
// Checks the family part; returns the first problem in plain words or ''.
export function familyProblem(f:FamilyInput){
 if(!f.mother.trim()&&!f.father.trim())return 'Bitte mindestens einen Namen der Eltern eingeben.';
 const phones=usedPhones(f.phones);
 if(!phones.length)return 'Bitte mindestens eine Telefonnummer eingeben.';
 if(phones.some(p=>!/^[+0-9 ()/-]+$/.test(p.number)||phoneDigits(p.number)<6))return 'Bitte die Telefonnummern prüfen (nur Ziffern, Leerzeichen, +, -, /).';
 if(!f.street.trim())return 'Bitte Straße und Hausnummer eingeben.';
 if(!/^\d{5}$/.test(f.zip.trim()))return 'Bitte eine fünfstellige Postleitzahl eingeben.';
 if(!f.city.trim())return 'Bitte den Ort eingeben.';
 return '';
}
// The administration may complete existing pupils step by step: names and a phone number suffice.
export function contactProblem(f:FamilyInput){
 if(!f.mother.trim()&&!f.father.trim())return 'Bitte mindestens einen Namen der Eltern eingeben.';
 const phones=usedPhones(f.phones);
 if(!phones.length)return 'Bitte mindestens eine Telefonnummer eingeben.';
 if(phones.some(p=>!/^[+0-9 ()/-]+$/.test(p.number)||phoneDigits(p.number)<6))return 'Bitte die Telefonnummern prüfen (nur Ziffern, Leerzeichen, +, -, /).';
 if(f.zip.trim()&&!/^\d{5}$/.test(f.zip.trim()))return 'Bitte eine fünfstellige Postleitzahl eingeben.';
 return '';
}
export function childProblem(c:Child,today:string,index=0){
 const who=index>=0?`Kind ${index+1}: `:'';
 if(!c.first.trim()||!c.last.trim())return who+'Bitte Vor- und Nachnamen eingeben.';
 if(!c.gender)return who+'Bitte das Geschlecht wählen.';
 if(!validDate(c.birthday))return who+'Bitte den Geburtstag vollständig auswählen (Tag, Monat und Jahr).';
 const a=age(c.birthday,today);
 if(a===null)return who+'Der Geburtstag liegt in der Zukunft. Bitte das Jahr prüfen.';
 if(a<minAge)return who+`Eine Anmeldung ist erst ab ${minAge} Jahren möglich (jetzt ${ageLabel(c.birthday,today)}). Bitte das Geburtsjahr prüfen.`;
 return '';
}
export function registrationProblem(children:ChildInput[],family:FamilyInput,signature:string,today:string,groups:string[]){
 if(!children.length)return 'Bitte mindestens ein Kind eintragen.';
 if(children.length>maxChildren)return `Höchstens ${maxChildren} Kinder pro Anmeldung.`;
 for(const [i,c] of children.entries()){const problem=childProblem(c,today,i);if(problem)return problem;if(!groups.includes(c.group))return `Kind ${i+1}: Bitte eine Klasse wählen.`;}
 const problem=familyProblem(family);if(problem)return problem;
 if(!signature.startsWith(signaturePrefix))return 'Bitte unterschreiben lassen.';
 if(signature.length>200000)return 'Die Unterschrift ist zu groß. Bitte löschen und erneut unterschreiben.';
 return '';
}
export function cleanFamily(f:FamilyInput):FamilyInput{
 return {mother:clip(f.mother,150),father:clip(f.father,150),phones:usedPhones(f.phones).slice(0,maxPhones),street:clip(f.street,150),zip:clip(f.zip,10),city:clip(f.city,100)};
}
export const cleanChild=(c:Child):Child=>({first:clip(c.first,80),last:clip(c.last,80),gender:c.gender==='m'||c.gender==='w'?c.gender:'',birthday:validDate(c.birthday)?c.birthday:''});
export const emergencyOf=(f:FamilyInput):Emergency=>({phone:usedPhones(f.phones).slice(0,maxPhones).map(p=>(p.label?p.label+': ':'')+p.number).join('\n'),address:[f.street.trim(),[f.zip.trim(),f.city.trim()].filter(Boolean).join(' ')].filter(Boolean).join(', ')});
export function emergencyFor(f:Family,pupil:string,roster:Roster):Emergency{
 const siblings=Object.keys(f.children).filter(id=>id!==pupil&&roster.has(id)).map(id=>{const p=roster.get(id)!;return {name:p.name.slice(0,150),group:p.group.slice(0,100),birthday:p.birthday||f.children[id].birthday||''};}).slice(0,19);
 return {...emergencyOf(f),...(siblings.length?{siblings}:{})};
}
// Linking siblings: the edited family takes the added pupils out of their former families (an emptied family goes),
// released pupils keep a copy of the contact data in a family of their own.
export function regroup(families:Family[],edited:Family,released:string[],newId:()=>string){
 const upserts:Family[]=[edited],deletes:string[]=[],members=new Set(Object.keys(edited.children));
 for(const f of families){
  if(f.id===edited.id)continue;
  const rest=Object.fromEntries(Object.entries(f.children).filter(([id])=>!members.has(id)));
  if(Object.keys(rest).length===Object.keys(f.children).length)continue;
  if(Object.keys(rest).length)upserts.push({...f,children:rest});else deletes.push(f.id);
 }
 const old=families.find(f=>f.id===edited.id);
 for(const id of released){const child=old?.children[id];if(child&&!members.has(id))upserts.push({...edited,id:newId(),children:{[id]:child}});}
 return {upserts,deletes};
}
export const emergencyPhones=(e:Emergency)=>e.phone.split('\n').map(x=>x.trim()).filter(Boolean);
export const telLink=(phone:string)=>'tel:'+phone.replace(/^[^:]*:\s*/,'').replace(/[^+0-9]/g,'');
// The text parents sign; it is stored with each registration as signed.
export function consentText(school:string){
 const name=school.trim()||'unsere Schule';
 return [
  `Einwilligung in die Speicherung der Anmeldedaten – ${name}`,
  'Wir speichern die oben angegebenen Daten: Namen, Geschlecht und Geburtstag der Kinder, Namen der Eltern, Telefonnummern und Adresse. Wir nutzen sie, um die Kinder an unserer Schule zu verwalten (Anmeldung, Klasse, Anwesenheit) und um im Notfall die Eltern zu erreichen.',
  'Wir verwenden die Daten nur für diese Zwecke. Wir geben sie nicht an Dritte weiter, nutzen sie nicht für Werbung und missbrauchen sie nicht. Alle Daten sieht nur die Schulverwaltung. Lehrkräfte sehen für Notfälle nur die Telefonnummern, die Adresse und welche Geschwister an der Schule sind.',
  'Die Daten werden verschlüsselt bei Google Firebase gespeichert, auf Servern in Frankfurt am Main (Deutschland, Europäische Union).',
  'Damit die Adresse richtig geschrieben wird, schlägt das Formular beim Tippen Berliner Adressen vor. Dafür wird nur der eingetippte Teil der Adresse an den Kartendienst Photon (komoot, Deutschland) gesendet, ohne Namen.',
  'Verlässt ein Kind die Schule, werden seine Daten gelöscht.',
  'Mit meiner Unterschrift bin ich damit einverstanden, dass diese Daten gespeichert und im Notfall genutzt werden. Ich kann die Einwilligung jederzeit bei der Schulverwaltung widerrufen; die Daten werden dann gelöscht.',
 ].join('\n\n');
}
