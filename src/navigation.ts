// The administration has three pages; anything else (also the former overview) opens the table.
export type View='matrix'|'groups'|'registrations';
export function viewFromHash(hash:string):View{
 const params=new URLSearchParams(hash.replace(/^#/,'')),view=params.get('view');
 return !params.get('group')&&(view==='groups'||view==='registrations')?view:'matrix';
}
export function hashForView(hash:string,view:View){
 const params=new URLSearchParams(hash.replace(/^#/,''));
 if(params.get('group'))return hash;
 params.set('view',view);return '#'+params.toString();
}
