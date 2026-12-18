export type Role = 'SUPER'|'ADMIN'|'CONSERJE'|'RESIDENTE';
export type Row = Record<string,any>;
export interface Field {
  key:string; label:string;
  type?: 'text'|'textarea'|'email'|'password'|'number'|'date'|'datetime-local'|'time'|'select'|'multiselect'|'checkbox'|'tel';
  required?:boolean; options?:string[]; source?:string;
  filter?:(option:Row,values:Row)=>boolean; when?:(values:Row)=>boolean;
  default?:any; hint?:string; min?:number; max?:number;
}
export interface Action {
  key:string; label:string; roles?:Role[]; fields?:Field[];
  when?:(row:Row)=>boolean; prefill?:boolean; confirm?:string;
}
export interface Page {
  key:string; title:string; description:string; roles:Role[];
  columns:[string,string][]; details?:[string,string][];
  create?:Action; actions?:Action[];
}
export interface Membership { id:number; buildingId:number; building:string; role:Role }
export interface User {
  id:number; nombre:string; correo:string; role:Role|null;
  buildingId:number; building:string; membershipId:number; memberships:Membership[];
}
export const roleNames:Record<Role,string> = {
  ADMIN:'Administración', SUPER:'Superadministrador', RESIDENTE:'Residente', CONSERJE:'Conserjería'
};
