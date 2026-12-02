"use client";
import { PROFILE_LABELS,setProfile,useSalesPermissions } from "../_lib/session";
import { SelectField } from "../../components/ui/Fields";

export default function ProfileSwitcher(){const{profile}=useSalesPermissions();return<div className="mb-4 max-w-xs"><SelectField id="sales-profile" label="Perfil de prueba" value={profile.id} onChange={e=>setProfile(e.target.value)}>{PROFILE_LABELS.map(item=><option key={item.key} value={item.key}>{item.label}</option>)}</SelectField></div>}
