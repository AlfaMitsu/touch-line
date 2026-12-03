import nba from "@/data/sports/nba.json";
import nfl from "@/data/sports/nfl.json";
import mlb from "@/data/sports/mlb.json";
import f1 from "@/data/sports/f1.json";
import boxing from "@/data/sports/boxing.json";
import motogp from "@/data/sports/motogp.json";
import dota2 from "@/data/sports/dota2.json";
import mlbb from "@/data/sports/mlbb.json";
import lol from "@/data/sports/lol.json";
import cs2 from "@/data/sports/cs2.json";
import valorant from "@/data/sports/valorant.json";
import {sports} from "@/lib/sports/catalog.mjs";
const data={nba,nfl,mlb,f1,boxing,motogp,dota2,mlbb,lol,cs2,valorant};
export const searchIndex=Object.entries(data).flatMap(([sportId,board])=>{
 const items=new Map();
 for(const event of board.events||[]){
  items.set(event.title,{name:event.title,sportId,sport:sports[sportId].name,type:"Event",date:event.date});
  for(const p of event.participants||[]) items.set(p.name,{name:p.name,sportId,sport:sports[sportId].name,type:"Team / player"});
 }
 for(const table of board.tables||[]) for(const row of table.rows||[]) items.set(row[0],{name:row[0],sportId,sport:sports[sportId].name,type:"Team"});
 return [...items.values()];
});
