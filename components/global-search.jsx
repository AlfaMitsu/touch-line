"use client";
import {useMemo,useState} from "react";
import Link from "next/link";
export function GlobalSearch({index}) {
 const [query,setQuery]=useState("");
 const [open,setOpen]=useState(false);
 const matches=useMemo(()=>{
  const q=query.trim().toLocaleLowerCase();
  if(q.length<2)return [];
  return index.filter(x=>(x.name+" "+x.sport).toLocaleLowerCase().includes(q)).slice(0,12);
 },[index,query]);
 return <div className="global-search">
  <button className="search-trigger" onClick={()=>setOpen(v=>!v)} aria-expanded={open}>⌕ <span>Search Touchline</span></button>
  {open&&<div className="search-popover">
   <div className="search-input-row"><input autoFocus value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>e.key==="Escape"&&setOpen(false)} placeholder="Teams, players, tournaments, events…" aria-label="Search all sports"/><button onClick={()=>setOpen(false)} aria-label="Close search">×</button></div>
   {query.trim().length<2?<p className="empty">Type at least two letters to search all sports.</p>:matches.length?<ul>{matches.map((item,i)=><li key={item.sportId+item.name+i}><Link href={item.type === "Event" ? "/event/"+item.sportId+"/"+encodeURIComponent(item.id)+"?date="+encodeURIComponent(item.date.slice(0,10)) : "/profile?sport="+encodeURIComponent(item.sportId)+"&name="+encodeURIComponent(item.name)} onClick={()=>setOpen(false)}><strong>{item.name}</strong><small>{item.type} · {item.sport}</small></Link></li>)}</ul>:<p className="empty">No matching teams, players, tournaments, or events.</p>}
  </div>}
 </div>
}
