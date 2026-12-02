"use client";

import { useSyncExternalStore } from "react";
import type { SalesPermission } from "./types";

export interface SalesProfile { id:string; userId:string; userName:string; permissions:SalesPermission[] }
export const PROFILE_KEY="salesTestProfile";
const profiles:Record<string,SalesProfile>={
  admin:{id:"admin",userId:"u-admin",userName:"Administrador General",permissions:["SALES:READ","SALES:CREATE","SALES:UPDATE","SALES:DELETE"]},
  advisor:{id:"advisor",userId:"u-seller",userName:"María Gómez",permissions:["SALES:READ","SALES:CREATE","SALES:UPDATE"]},
  none:{id:"none",userId:"",userName:"Sin permisos",permissions:[]}
};
const listeners=new Set<()=>void>();
export function getProfile():SalesProfile { if(typeof window==="undefined") return profiles.admin; const key=window.localStorage.getItem(PROFILE_KEY)||"admin"; return profiles[key]||profiles.admin; }
export function setProfile(key:string){ if(typeof window!=="undefined") window.localStorage.setItem(PROFILE_KEY,key); listeners.forEach(l=>l()); }
export function subscribeProfile(l:()=>void){listeners.add(l);return()=>listeners.delete(l)}
export function useSalesPermissions(){ const profile=useSyncExternalStore(subscribeProfile,getProfile,()=>profiles.admin); return {profile,can:(p:SalesPermission)=>profile.permissions.includes(p)} }
export function hasPermission(p:SalesPermission){return getProfile().permissions.includes(p)}
export const PROFILE_LABELS=[{key:"admin",label:"Administrador"},{key:"advisor",label:"Asesor de ventas"},{key:"none",label:"Sin permisos"}] as const;
