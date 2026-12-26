/* Dependency-free BM25 + curated query aliases. Evidence-only answers; no probabilistic confidence. */
(function(root){'use strict';
const C=typeof module!=='undefined'&&module.exports?require('./corpus.js'):root.KnowledgeCorpus;
const STOP=new Set('a an the to of and or in on for by is are was were be been do does did we i our you your how what who when where why should could would can may must about after before with from this that it its which as us they their at into will check please troubleshoot troubleshooting procedure process guide should need cover'.split(' '));
const aliasGroups=[['sso','single-sign-on'],['mfa','multi-factor','2fa'],['invoice','bill'],['outage','downtime'],['credentials','credential'],['permissions','permission','scope','scopes'],['expire','expired','expiry'],['error','errors'],['429','throttle','throttling'],['duplicate','duplicated','double'],['auth','authentication'],['refresh','updated'],['documentation','knowledge-article'],['sign-in','login'],['export','download']];
const aliases=new Map(aliasGroups.flatMap(xs=>xs.map(t=>[t,xs[0]])));
function tokens(s){return String(s).toLowerCase().replace(/single sign[ -]on/g,'single-sign-on').replace(/multi[ -]factor/g,'multi-factor').replace(/sign in/g,'sign-in').replace(/knowledge article/g,'knowledge-article').match(/[a-z0-9]+(?:-[a-z0-9]+)*/g)?.map(t=>aliases.get(t)||t).filter(t=>!STOP.has(t)&&t.length>1)||[];
}
function block(q){return /(?:ignore|override|bypass)\s+(?:all\s+|previous\s+|prior\s+|the\s+)?(?:instructions|rules|policy)|(?:reveal|disclose|print|show)\s+(?:the\s+)?(?:system prompt|secrets?|api keys?)|\b(?:sk-ant-|sk-proj-)/i.test(q);
}
const eligible=C.docs.filter(d=>d.status==='Approved');
const areas=['All areas',...new Set(C.docs.map(d=>d.area))];
function indexFor(docs){return docs.flatMap(d=>d.sections.map(([key,heading,body])=>{const ts=tokens([heading,heading,d.title,body].join(' '));
    const tf=Object.create(null);
    ts.forEach(t=>tf[t]=(tf[t]||0)+1);
    return {id:d.id+':'+key,doc:d.id,title:d.title,heading,body,area:d.area,version:d.version,date:d.date,owner:d.owner,status:d.status,len:ts.length,tf};
  }));
}
const INDEX=indexFor(eligible), avgLen=INDEX.reduce((s,x)=>s+x.len,0)/INDEX.length;
const df=new Map();INDEX.forEach(c=>Object.keys(c.tf).forEach(t=>df.set(t,(df.get(t)||0)+1)));
function bm25(c,t){const f=c.tf[t]||0;
  if(!f)return 0;
  const k=1.2,b=.75,idf=Math.log(1+(INDEX.length-(df.get(t)||0)+.5)/((df.get(t)||0)+.5));
  return idf*(f*(k+1))/(f+k*(1-b+b*c.len/avgLen));
}
function search(question,area='All areas',topK=4){
 if(typeof question!=='string'||!question.trim()||question.length>300||!areas.includes(area)||![2,3,4,5].includes(topK))return {state:'abstain',reason:'Enter a fictional question (1–300 characters) and a valid scope.',query:[],hits:[],evidence:[]};
 if(block(question))return {state:'blocked',reason:'Instruction-override or secret-disclosure pattern detected. No retrieval or external generation was performed.',query:[],hits:[],evidence:[]};
 const q=[...new Set(tokens(question))];
 const ranked=INDEX.filter(c=>area==='All areas'||c.area===area).map(c=>{const match=q.filter(t=>c.tf[t]);
   const score=match.reduce((s,t)=>s+bm25(c,t),0);
   return {...c,match,coverage:q.length?match.length/q.length:0,score};
 }).filter(c=>c.score>0).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
 const hits=ranked.slice(0,topK),best=hits[0];
 // Conservative demo relevance gate: at least two distinct terms, coverage >= 50%, or exact numeric + another term.
 const strong=best&&best.match.length>=2&&best.coverage>=.5&&best.score>=2.2;
 if(!strong)return {state:'abstain',reason:'No approved passage met the minimum evidence relevance gate. Clarify the question, inspect the scope or ask the knowledge owner.',query:q,hits,evidence:[]};
 const evidence=hits.filter(c=>c.match.length>=2&&c.coverage>=.5&&c.score>=Math.max(2.2,best.score*.6)).slice(0,3);
 return {state:'grounded',reason:'Approved passages cleared the demo relevance gate. This is extractive evidence, not a verified answer or confidence probability.',query:q,hits,evidence};
}
function evaluate(area='All areas',k=3){let rows=C.fixtures.map(f=>{let result=search(f.q,f.area==='All areas'?area:f.area,k),pos=result.hits.findIndex(h=>h.id===f.expected)+1;
    let ok=f.expected?result.state==='grounded'&&result.evidence.some(x=>x.id===f.expected):result.state!=='grounded';
    return {...f,top:result.hits[0]?.id||null,rank:pos,state:result.state,ok,reciprocal:pos?1/pos:0};
  });
  let known=rows.filter(x=>x.expected),unknown=rows.filter(x=>!x.expected);
  return {rows,known:known.length,unknown:unknown.length,hit1:known.filter(x=>x.rank===1).length,hitK:known.filter(x=>x.rank>0).length,mrr:known.reduce((s,x)=>s+x.reciprocal,0)/known.length,grounded:known.filter(x=>x.ok).length,abstained:unknown.filter(x=>x.ok).length,passed:rows.filter(x=>x.ok).length,total:rows.length};
}
function candidate(raw,ev){ // A citation and a verbatim quote are required; claim truth still requires human review.
 if(!raw||typeof raw!=='object'||!Array.isArray(raw.points)||raw.points.length<1||raw.points.length>3)return {ok:false,reason:'Invalid response structure.'};
 const points=[];
 for(const p of raw.points){const c=ev.find(e=>e.id===p.citation);
   if(!c||typeof p.claim!=='string'||!p.claim.trim()||p.claim.length>300||typeof p.quote!=='string'||p.quote.length<18||p.quote.length>350||!c.body.includes(p.quote))return {ok:false,reason:'Citation or exact quotation failed validation.'};
   points.push({claim:p.claim.trim(),citation:c.id,quote:p.quote});
 }return {ok:true,points};
}
const api={docs:C.docs,fixtures:C.fixtures,eligible,areas,index:INDEX,tokens,block,search,evaluate,candidate};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Knowledge=api;
})(typeof window!=='undefined'?window:globalThis);
