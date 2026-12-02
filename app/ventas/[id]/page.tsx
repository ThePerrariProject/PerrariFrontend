import type { Metadata } from "next";import SaleDetail from "../_components/SaleDetail";export const metadata: Metadata={title:"Detalle de venta | Perrari"};export default async function Page({params}:{params:Promise<{id:string}>}){const{id}=await params;return<SuspenseDetail id={id}/>}
function SuspenseDetail({id}:{id:string}){return<SaleDetail id={id}/>}
