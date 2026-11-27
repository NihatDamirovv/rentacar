/** All probability arithmetic uses integer basis points (0.01%). */
export const PROBABILITY_TOTAL = 10_000;
export type ProbabilityPrize = {id:string;active:boolean;weight:number;probabilityBps:number|null;isEmpty:boolean};
export type WheelRule = {prizeId:string;everyN:number;progress:number;otherSpins:string;enabled:boolean};
export class WheelError extends Error { constructor(message:string){super(message);this.name='WheelError'} }
export function percentToBps(value:unknown):number {
 if(typeof value!=='string'&&typeof value!=='number')throw new WheelError('invalid_probability');
 const text=String(value).trim().replace(',','.');
 if(!/^(?:\d{1,3})(?:\.\d{1,2})?$/.test(text))throw new WheelError('invalid_probability');
 const [whole,fraction='']=text.split('.');const result=Number(whole)*100+Number(fraction.padEnd(2,'0'));
 if(result>PROBABILITY_TOTAL)throw new WheelError('invalid_probability');return result;
}
/** Legacy ratios are converted with largest remainders: no cumulative rounding drift. */
export function probabilities<T extends ProbabilityPrize>(all:T[]):Array<T & {probabilityBps:number}> {
 const active=all.filter(p=>p.active);
 const legacy=active.length>0&&active.every(p=>p.probabilityBps===null);
 if(legacy){
  const total=active.reduce((n,p)=>n+Math.max(0,p.weight),0);
  if(!Number.isSafeInteger(total)||total<=0)throw new WheelError('invalid_distribution');
  const parts=active.map((p,index)=>{const exact=Math.max(0,p.weight)*PROBABILITY_TOTAL/total;return {id:p.id,value:Math.floor(exact),remainder:exact-Math.floor(exact),index}});
  let remaining=PROBABILITY_TOTAL-parts.reduce((n,p)=>n+p.value,0);
  const ranked=[...parts].sort((a,b)=>b.remainder-a.remainder||a.index-b.index);
  for(let i=0;i<remaining;i++)ranked[i].value++;
  const map=new Map(parts.map(p=>[p.id,p.value]));return all.map(p=>({...p,probabilityBps:p.active?map.get(p.id)!:p.probabilityBps??0}));
 }
 if(active.some(p=>p.probabilityBps===null||!Number.isInteger(p.probabilityBps)||p.probabilityBps!<0||p.probabilityBps!>PROBABILITY_TOTAL)||active.reduce((n,p)=>n+(p.probabilityBps??0),0)!==PROBABILITY_TOTAL)throw new WheelError('invalid_distribution');
 return all.map(p=>({...p,probabilityBps:p.probabilityBps??0}));
}
export function checkRule(prizes:Array<ProbabilityPrize & {probabilityBps:number}>,rule:WheelRule):void {
 if(!rule.enabled)return;
 if(!Number.isInteger(rule.everyN)||rule.everyN<1||rule.everyN>1000||!Number.isInteger(rule.progress)||rule.progress<0||rule.progress>=rule.everyN)throw new WheelError('invalid_interval');
 if(!['OTHER_PRIZES','EMPTY'].includes(rule.otherSpins))throw new WheelError('invalid_rule_mode');
 const target=prizes.find(p=>p.id===rule.prizeId&&p.active&&!p.isEmpty);
 if(!target)throw new WheelError('rule_prize_unavailable');
 if(rule.everyN>1&&!prizes.some(p=>p.active&&p.id!==target.id&&p.probabilityBps>0&&(rule.otherSpins!=='EMPTY'||p.isEmpty)))throw new WheelError('rule_needs_alternative');
}
export function decideSpin<T extends ProbabilityPrize>(all:T[],rule:WheelRule|null,random:(upper:number)=>number){
 const prizes=probabilities(all).filter(p=>p.active);checkRule(prizes,rule||{enabled:false,prizeId:'',everyN:1,progress:0,otherSpins:'OTHER_PRIZES'});
 const custom=!!rule?.enabled,guaranteed=custom&&rule!.progress+1===rule!.everyN;
 const candidates=guaranteed?prizes.filter(p=>p.id===rule!.prizeId):prizes.filter(p=>p.probabilityBps>0&&(!custom||(p.id!==rule!.prizeId&&(rule!.otherSpins!=='EMPTY'||p.isEmpty))));
 if(!candidates.length)throw new WheelError('invalid_distribution');
 let picked=candidates[0];
 if(!guaranteed){const total=candidates.reduce((n,p)=>n+p.probabilityBps,0);let ticket=random(total);if(!Number.isInteger(ticket)||ticket<0||ticket>=total)throw new WheelError('invalid_random');for(const p of candidates){if(ticket<p.probabilityBps){picked=p;break}ticket-=p.probabilityBps}}
 return {picked,index:prizes.findIndex(p=>p.id===picked.id),progress:custom?(guaranteed?0:rule!.progress+1):null,guaranteed,source:guaranteed?'USER_RULE':custom?'USER_RULE_OTHER':'RANDOM'};
}
