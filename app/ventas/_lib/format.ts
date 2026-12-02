export const formatMoney = (amount: number) => new Intl.NumberFormat("es-MX", { style:"currency", currency:"MXN", minimumFractionDigits:2 }).format(amount);
export function formatDate(value:string):string { const d=new Date(value); return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("es-MX", { day:"2-digit", month:"short", year:"numeric" }); }
export function formatDateTime(value:string):string { const d=new Date(value); return Number.isNaN(d.getTime()) ? "—" : d.toLocaleString("es-MX", { day:"2-digit", month:"short", year:"numeric", hour:"2-digit", minute:"2-digit" }); }
export function remainingMs(expiresAt:string, now=Date.now()){ return Math.max(0,Date.parse(expiresAt)-now); }
export function formatCountdown(ms:number){ const s=Math.ceil(Math.max(0,ms)/1000); return `${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`; }
