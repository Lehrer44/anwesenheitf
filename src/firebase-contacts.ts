import {collection,deleteDoc,doc,getDoc,getDocs,onSnapshot,query,serverTimestamp,setDoc,where,writeBatch,type Firestore,type Timestamp,type Unsubscribe} from 'firebase/firestore';
import {cleanChild,cleanFamily,emergencyFor,fullName,type Roster,type Child,type ChildInput,type Emergency,type Family,type FamilyInput,type Registration} from './registration.ts';
import type {Documents} from './firebase-data.ts';
// Contact data never goes into the course state: the class links copy that state, the contacts stay with the owner.
export type PortalRef={hash:string,ownerUid:string,courseId:string};
const familyData=(f:Family)=>{const {id:_id,...rest}=f;return {...rest,...cleanFamily(f),children:Object.fromEntries(Object.entries(f.children).map(([k,c])=>[k,cleanChild(c)]))};};
const emergencyRef=(db:Firestore,portalHash:string,pupil:string)=>doc(db,'portals',portalHash,'emergency',pupil);
// Teachers only send; the document cannot be read back through the school link.
export async function submitRegistration(db:Firestore,portal:PortalRef,children:ChildInput[],family:FamilyInput,signature:string,consent:string){
 const id=crypto.randomUUID();
 await setDoc(doc(db,'registrations',id),{ownerUid:portal.ownerUid,courseId:portal.courseId,portal:portal.hash,
  children:children.map(c=>({...cleanChild(c),group:String(c.group).slice(0,128)})),...cleanFamily(family),signature,consent,createdAt:serverTimestamp()});
 return id;
}
// Registrations come from anyone holding the school link: read them defensively.
export function cleanRegistration(id:string,v:any):Registration{
 const str=(x:unknown)=>typeof x==='string'?x:'',list=(x:unknown)=>Array.isArray(x)?x:[];
 return {id,...cleanFamily({mother:str(v?.mother),father:str(v?.father),phones:list(v?.phones).map((p:any)=>({label:str(p?.label),number:str(p?.number)})),street:str(v?.street),zip:str(v?.zip),city:str(v?.city)}),
  children:list(v?.children).slice(0,10).map((c:any)=>({...cleanChild({first:str(c?.first),last:str(c?.last),gender:str(c?.gender) as Child['gender'],birthday:str(c?.birthday)}),group:str(c?.group).slice(0,128)})),
  signature:str(v?.signature),consent:str(v?.consent),createdAt:(v?.createdAt as Timestamp|null)?.toDate?.().toISOString()||''};
}
export function watchRegistrations(db:Firestore,course:string,ownerUid:string,onChange:(list:Registration[])=>void,onError:(e:Error)=>void):Unsubscribe{
 return onSnapshot(query(collection(db,'registrations'),where('ownerUid','==',ownerUid),where('courseId','==',course)),snap=>{
  onChange(snap.docs.map(d=>cleanRegistration(d.id,d.data())).sort((a,b)=>a.createdAt.localeCompare(b.createdAt)));
 },onError);
}
export function watchFamilies(db:Firestore,course:string,onChange:(list:Family[])=>void,onError:(e:Error)=>void):Unsubscribe{
 return onSnapshot(collection(db,'courses',course,'families'),snap=>onChange(snap.docs.map(d=>({...d.data(),id:d.id}) as Family)),onError);
}
// Family and emergency entries are written together; teachers read the emergency entry of a pupil by its ID.
export async function saveFamilies(db:Firestore,course:string,portal:PortalRef|null,upserts:Family[],deletes:string[],roster:Roster){
 const batch=writeBatch(db);
 for(const f of upserts){batch.set(doc(db,'courses',course,'families',f.id),familyData(f));
  if(portal)for(const id of Object.keys(f.children))batch.set(emergencyRef(db,portal.hash,id),{ownerUid:portal.ownerUid,courseId:portal.courseId,...emergencyFor(f,id,roster)});}
 for(const id of deletes)batch.delete(doc(db,'courses',course,'families',id));
 await batch.commit();
}
export const saveFamily=(db:Firestore,course:string,portal:PortalRef|null,family:Family,roster:Roster)=>saveFamilies(db,course,portal,[family],[],roster);
// Accepting writes the contacts first under IDs derived from the registration, so a repeated attempt is harmless.
export const registrationPupils=(r:Registration,groups:Record<number,string>={})=>r.children.map((c,i)=>({id:r.id+'-'+i,name:fullName(c),group:groups[i]??c.group,birthday:c.birthday,family:r.id}));
export function familyFromRegistration(r:Registration):Family{
 return {id:r.id,...cleanFamily(r),children:Object.fromEntries(r.children.map((c,i)=>[r.id+'-'+i,cleanChild(c)])),signature:r.signature,consent:r.consent,signedAt:r.createdAt};
}
export async function deleteRegistration(db:Firestore,id:string){await deleteDoc(doc(db,'registrations',id));}
// A pupil who is deleted loses the contact data; an empty family is removed with its last child.
export async function removePupilContacts(db:Firestore,course:string,portal:PortalRef|null,families:Family[],pupil:string,roster:Roster){
 const batch=writeBatch(db),family=families.find(f=>pupil in f.children);
 if(family){const children={...family.children};delete children[pupil];
  if(Object.keys(children).length){const rest={...family,children};batch.set(doc(db,'courses',course,'families',family.id),familyData(rest));
   // The remaining siblings no longer list the deleted pupil.
   if(portal)for(const id of Object.keys(children))batch.set(emergencyRef(db,portal.hash,id),{ownerUid:portal.ownerUid,courseId:portal.courseId,...emergencyFor(rest,id,roster)});}
  else batch.delete(doc(db,'courses',course,'families',family.id));}
 if(portal)batch.delete(emergencyRef(db,portal.hash,pupil));
 await batch.commit();
}
// A renewed school link starts empty: copy every emergency entry to it and remove the old ones.
export async function moveEmergency(db:Firestore,oldHash:string,portal:PortalRef,families:Family[],roster:Roster){
 const writes:[string,Emergency|null][]=families.flatMap(f=>{return Object.keys(f.children).flatMap(id=>[[`portals/${portal.hash}/emergency/${id}`,emergencyFor(f,id,roster)],...(oldHash&&oldHash!==portal.hash?[[`portals/${oldHash}/emergency/${id}`,null]]:[])] as [string,Emergency|null][]);});
 for(let i=0;i<writes.length;i+=400){const batch=writeBatch(db);for(const [path,e] of writes.slice(i,i+400))e?batch.set(doc(db,path),{ownerUid:portal.ownerUid,courseId:portal.courseId,...e}):batch.delete(doc(db,path));await batch.commit();}
}
export async function readEmergency(db:Firestore,portalHash:string,pupil:string):Promise<Emergency|null>{
 const snap=await getDoc(emergencyRef(db,portalHash,pupil));if(!snap.exists())return null;const v=snap.data(),str=(x:unknown)=>typeof x==='string'?x:'';
 return {phone:str(v.phone),address:str(v.address),siblings:(Array.isArray(v.siblings)?v.siblings:[]).map((x:any)=>({name:str(x?.name),group:str(x?.group),birthday:str(x?.birthday)})).filter((x:{name:string})=>x.name)};
}
// Deleting a whole list also removes its contact data.
export async function loadContactDocs(db:Firestore,course:string,ownerUid:string,portalHash:string):Promise<Documents>{
 const out:Documents=new Map();
 const [families,emergency]=await Promise.all([getDocs(collection(db,'courses',course,'families')),portalHash?getDocs(query(collection(db,'portals',portalHash,'emergency'),where('ownerUid','==',ownerUid))):null]);
 families.forEach(d=>out.set(d.ref.path,d.data()));emergency?.forEach(d=>out.set(d.ref.path,d.data()));
 return out;
}
export type {Child};
