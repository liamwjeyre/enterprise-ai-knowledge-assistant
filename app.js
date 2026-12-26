(()=>{'use strict';
  const E=window.Knowledge,$=id=>document.getElementById(id),esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
  let view='ask',query=E.fixtures[0].q,area='All areas',k=4,result=E.search(query,area,k),selected=result.evidence[0]?.id||result.hits[0]?.id,docId=E.docs[0].id,libTerm='',libStatus='All statuses',libArea='All areas',evalK=3,local=false,modelEnabled=false,modelResult=null,busy=false,runId=0;
  const badge=(s,c='')=>'<span class="badge '+c+'">'+esc(s)+'</span>';
  const statusClass=s=>({Approved:'ok',Archived:'muted',Draft:'warn',Quarantined:'stop'}[s]||'muted');
  const status=s=>badge(s,statusClass(s));
  const fmt=n=>n.toFixed(2);
  const footer=()=>'<footer class="footer"><span>Liam Worthington-Eyre · Independent, AI-assisted portfolio prototype</span><span>Original fictional content only · no employer or customer data</span></footer>';
  const head=(h,desc,buttons='')=>'<div class="pagehead"><div><h1>'+h+'</h1><p>'+desc+'</p></div><div class="toolbar">'+buttons+'</div></div>';
  const areas=(sel)=>E.areas.map(x=>'<option '+(x===sel?'selected':'')+'>'+esc(x)+'</option>').join('');
  const sampleIds=['T01','T04','T05','T06','T13','T15'];
  const labels={'T01':'API token','T04':'SSO sign-in','T05':'Duplicate payment','T06':'Service outage','T13':'No evidence','T15':'Injection test'};
  const currentFixture=()=>E.fixtures.find(f=>f.expected&&f.q===query&&area==='All areas'&&k===4);
function citation(c){return '<button class="citation" data-cite="'+esc(c.id||c.citation)+'" title="Inspect source passage">['+esc(c.id||c.citation)+']</button>';
}
function answers(){const good=result.state==='grounded';
  return '<section class="pane answer"><div class="head"><div><h2>'+ (good?'Evidence-grounded answer':'Review required')+'</h2><p>'+ (good?'Verbatim passages from current approved sources, not generated claims.':'The assistant withheld a substantive answer.')+'</p></div>'+badge(good?'Evidence found':result.state==='blocked'?'Query blocked':'Insufficient evidence',good?'ok':result.state==='blocked'?'stop':'warn')+'</div>'+ (good?result.evidence.map(c=>'<article class="answerblock"><h3>'+esc(c.heading)+'</h3><p>'+esc(c.body)+'</p>'+citation(c)+'</article>').join(''):'<div class="notice '+(result.state==='blocked'?'stop':'')+'">'+esc(result.reason)+'</div><p style="font-size:13px;color:var(--muted)">Clarify the fictional question, try another source area, or route it to a human knowledge owner. No answer is fabricated.</p>')+'<p class="review-note">'+ (good?'Relevance is based on BM25 lexical ranking and a conservative heuristic. Check the source’s version and intended use before applying it.':'Any retrieved candidates are displayed for diagnostic purposes only, not as an answer.')+'</p>'+modelPanel()+'</section>';
}
function modelPanel(){let f=currentFixture();
  let enabled=local&&modelEnabled&&result.state==='grounded'&&!!f;
  let msg=local?(modelEnabled?'This local server can send an approved fictional question and its retrieved passages to Claude when you request it. API charges may apply.':'The local model service is disabled. Start it with an authorised API key and model ID.'):'The public demo never calls a model. Run the optional local service to generate a candidate answer for a curated fictional sample.';
  return '<div class="model"><div class="head"><div><h3>Optional Claude candidate</h3><p>'+msg+'</p></div>'+badge(local&&modelEnabled?'Local enabled':'Offline demo','muted')+'</div>'+ (local&&modelEnabled?'<button class="btn slim" id="generate" '+(!enabled||busy?'disabled':'')+'>'+(busy?'Generating…':'Generate with Claude')+'</button>'+(!f?'<p>Use an answerable fixture, All areas and 4 candidates. Free-form queries are never sent.</p>':''):'<button class="btn secondary slim" data-view="method">View local integration</button>')+(modelResult?'<div class="notice '+(modelResult.kind==='candidate'?'info':'')+'">'+esc(modelResult.message)+'</div>'+(modelResult.points||[]).map(p=>'<article class="answerblock"><h3>Unverified candidate claim</h3><p>'+esc(p.claim)+'</p><p><strong>Exact source quote:</strong> “'+esc(p.quote)+'”</p>'+citation(p)+'</article>').join(''):'')+'</div>';
}
function ranked(){let max=Math.max(1,...result.hits.map(c=>c.score));
  let picked=result.hits.find(c=>c.id===selected);
  return '<aside class="pane"><div class="head"><div><h2>Retrieval evidence</h2><p>'+result.hits.length+' ranked candidate(s) · approved sources only</p></div>'+badge('BM25','muted')+'</div><div class="retrieval-summary">Matched query terms<div class="terms">'+result.query.map(t=>'<span class="term">'+esc(t)+'</span>').join('')+'</div></div><div class="ranked">'+ (result.hits.length?result.hits.map(c=>'<button class="result" data-cite="'+esc(c.id)+'" aria-pressed="'+(c.id===selected)+'"><div class="result-top"><small>'+esc(c.doc)+' · v'+esc(c.version)+'</small><span class="score">'+fmt(c.score)+'</span></div><b>'+esc(c.heading)+'</b><small>'+esc(c.title)+' · '+esc(c.area)+'</small><div class="bar" role="img" aria-label="Relative score '+fmt(c.score)+'"><span style="width:'+100*c.score/max+'%"></span></div><small>'+c.match.length+'/'+result.query.length+' query terms · '+(result.evidence.some(x=>x.id===c.id)?'Used in answer':'Diagnostic candidate')+'</small></button>').join(''):'<div class="empty">No eligible candidates.</div>')+'</div>'+(picked?'<section class="source" id="source-detail"><div class="kicker">'+esc(picked.id)+'</div><h3>'+esc(picked.heading)+'</h3><div class="metadata">'+status(picked.status)+'<span>Version '+esc(picked.version)+'</span><span>'+esc(picked.date)+'</span><span>'+esc(picked.owner)+'</span></div><blockquote>'+esc(picked.body)+'</blockquote><div class="terms">'+picked.match.map(t=>'<span class="term">'+esc(t)+'</span>').join('')+'</div><p style="color:var(--muted);font-size:11px">BM25: '+fmt(picked.score)+' · term coverage: '+Math.round(picked.coverage*100)+'% (not probability of correctness)</p><button class="btn secondary slim" data-doc="'+esc(picked.doc)+'">Open document</button></section>':'')+'</aside>';
}
function ask(){return '<div class="hero"><span class="kicker">Enterprise knowledge discovery</span><h1>Find answers you can trace.</h1><p>Search approved fictional knowledge, inspect the evidence and see when the assistant should escalate instead of guessing.</p></div><section class="searchbox"><form id="searchform" class="searchform"><label class="sr-only" for="question">Ask a fictional knowledge question</label><input id="question" name="question" maxlength="300" required value="'+esc(query)+'" placeholder="Ask a fictional knowledge question…"><button class="btn" type="submit">Search knowledge</button></form><div class="search-bottom"><div class="options"><label class="field">Source area<select id="area">'+areas(area)+'</select></label><label class="field">Candidates<select id="topk">'+[2,3,4,5].map(x=>'<option value="'+x+'" '+(x===k?'selected':'')+'>'+x+'</option>').join('')+'</select></label></div>'+badge('Fictional data · '+E.eligible.length+' approved documents','muted')+'</div></section><div class="samples"><span>Try a sample:</span>'+sampleIds.map(id=>'<button class="sample" data-sample="'+id+'">'+labels[id]+'</button>').join('')+'</div><div class="workspace">'+answers()+ranked()+'</div>';
}
function library(){const docs=E.docs.filter(d=>(libStatus==='All statuses'||libStatus===d.status)&&(libArea==='All areas'||libArea===d.area)&&(!libTerm||[d.id,d.title,d.area,d.sections.map(x=>x.join(' ')).join(' ')].join(' ').toLowerCase().includes(libTerm.toLowerCase())));
  let d=docs.find(x=>x.id===docId)||docs[0];
  docId=d?.id||'';
  return head('Source library','Browse the 13 original fictional documents, version history and lifecycle states. Only approved documents participate in retrieval.')+'<div class="filters"><label class="field col">Search library<input type="search" id="libterm" value="'+esc(libTerm)+'" placeholder="Document title, ID or content"></label><label class="field col">Status<select id="libstatus">'+['All statuses','Approved','Archived','Draft','Quarantined'].map(s=>'<option '+(s===libStatus?'selected':'')+'>'+s+'</option>').join('')+'</select></label><label class="field col">Area<select id="libarea">'+areas(libArea)+'</select></label><button class="btn secondary slim" id="clear-lib">Clear filters</button><span style="font-size:12px;color:var(--muted)">'+docs.length+' of '+E.docs.length+' documents</span></div><div class="library-grid">'+docs.map(x=>'<button class="doc" data-libdoc="'+esc(x.id)+'" aria-pressed="'+(x.id===docId)+'"><div class="meta"><span class="id">'+esc(x.id)+'</span>'+status(x.status)+'</div><h3>'+esc(x.title)+'</h3><p>'+esc(x.area)+' · v'+esc(x.version)+'</p><p>'+x.sections.length+' section(s) · '+esc(x.date)+'</p></button>').join('')+'</div>'+(d?'<section class="pane document-detail" id="doc-detail"><div class="head"><div><div class="kicker">'+esc(d.id)+' · version '+esc(d.version)+'</div><h2>'+esc(d.title)+'</h2><p>'+esc(d.owner)+' · '+esc(d.date)+' · '+esc(d.area)+'</p></div>'+status(d.status)+'</div>'+(d.status!=='Approved'?'<div class="notice">Excluded from the retrieval index and optional model context. Displayed for lifecycle inspection only.</div>':'<div class="notice info">Current approved fictional source; each headed section is a retrievable passage.</div>')+d.sections.map(([key,title,body])=>'<article class="document-section"><div class="kicker">'+esc(d.id+':'+key)+'</div><h3>'+esc(title)+'</h3><p>'+esc(body)+'</p>'+(d.status==='Approved'?'<button class="btn secondary slim" data-query="'+esc(title)+'">Search this topic</button>':'')+'</article>').join('')+'</section>':'');
}
function evalPage(){let ev=E.evaluate('All areas',evalK);
  const metric=(l,n,note)=>'<div class="metric"><div class="label">'+l+'</div><b>'+n+'</b><small>'+note+'</small></div>';
  return head('Retrieval evaluation','Run a deterministic benchmark using hand-labelled questions. This is a small, deliberately constructed fictional fixture set, not a production accuracy measurement.','<button class="btn secondary" id="export-eval">Export evaluation CSV</button>')+'<div class="filters"><label class="field">Evaluate at K<select id="evalk">'+[2,3,4,5].map(n=>'<option '+(n===evalK?'selected':'')+'>'+n+'</option>').join('')+'</select></label><span>'+badge(ev.passed+'/'+ev.total+' fixture outcomes matched','ok')+'</span></div><div class="metrics">'+metric('Hit@1',ev.hit1+'/'+ev.known,'Expected passage ranked first')+metric('Hit@'+evalK,ev.hitK+'/'+ev.known,'Expected passage in candidate list')+metric('MRR',fmt(ev.mrr),'Mean reciprocal rank (answerable only)')+metric('Abstention / block',ev.abstained+'/'+ev.unknown,'Unsupported and scoped-out questions')+'</div><div class="pane" style="margin-bottom:15px"><div class="head"><div><h2>Grounding outcome</h2><p>'+ev.grounded+'/'+ev.known+' answerable fixtures included their expected passage in the evidence answer. '+ev.abstained+'/'+ev.unknown+' unsupported or blocked cases withheld an answer.</p></div></div><div class="notice info">The fixture questions were authored alongside the corpus and are not an independent holdout. Real evaluation requires unseen questions, adjudicated relevance, citation and factuality review, ambiguous queries, latency, leakage testing and monitored user outcomes.</div></div><div class="tablewrap"><table><thead><tr><th>Question / scope</th><th>Expected passage</th><th>Top candidate</th><th>Expected rank</th><th>Outcome</th></tr></thead><tbody>'+ev.rows.map(r=>'<tr><td><button class="qbutton" data-sample="'+esc(r.id)+'">'+esc(r.q)+'</button><br><small style="color:var(--muted)">'+esc(r.area)+'</small></td><td><code>'+esc(r.expected||'Withhold')+'</code></td><td><code>'+esc(r.top||'—')+'</code></td><td>'+ (r.rank||'—')+'</td><td>'+badge(r.ok?'Matched':'Review',r.ok?'ok':'warn')+'<div style="font-size:11px;color:var(--muted)">'+esc(r.state)+'</div></td></tr>').join('')+'</tbody></table></div>';
}
function method(){return head('Architecture & controls','A transparent retrieval pipeline with a deterministic public demo and optional, local-only model generation.')+'<div class="steps"><div class="step"><div class="stepicon">◫</div><b>Versioned sources</b><small>13 documents, only 10 approved. Heading-level passages.</small></div><div class="step"><div class="stepicon">⌕</div><b>BM25 retrieval</b><small>Tokenisation, curated aliases, corpus IDF and term frequency.</small></div><div class="step"><div class="stepicon">◎</div><b>Evidence gate</b><small>Two distinct matched terms, ≥50% coverage, minimum score.</small></div><div class="step"><div class="stepicon">✓</div><b>Answer or abstain</b><small>Exact quoted passages, source IDs, review and escalation.</small></div></div><div class="method"><section class="pane"><h3>Retrieval and grounding</h3><p>Documents are split into named, versioned sections. Approved passages alone form the index. BM25 uses k₁=1.2, b=0.75. Heading terms are repeated to emphasise relevance; curated aliases normalise a small vocabulary. This is lexical retrieval, not a learned embedding/vector database. Source area narrows the candidate set, not access rights.</p><p>The public answer reproduces exact passage text only. If relevance is insufficient or a simple instruction-override/secret-disclosure pattern is detected, the demo abstains or blocks. These gates are heuristics, not semantic confidence, comprehensive safety guarantees or factual validation.</p><h3>Candidate model checks</h3><p>The local server sends only a pre-approved fictional question and its retrieved passages. Claude returns candidate claims with source IDs and exact quotations. The server verifies JSON shape, selected citation IDs and verbatim quotations; the model’s claim is still unverified and requires human review. Failure retains the offline evidence answer.</p></section><section class="pane"><h3>Run the optional local Claude integration</h3><p>Use Node.js 20+ and a separately authorised Claude account/API key. Never store secrets in GitHub or browser code. API usage may incur fees. Enter the key through your own secure shell environment; no key is included.</p><code class="codeblock">node build.js\nnode test.js\n# Set ANTHROPIC_API_KEY securely in your environment.\n# Set ANTHROPIC_MODEL to an authorised model ID.\nENABLE_CLAUDE=1 node server.js\n# Open http://127.0.0.1:8787</code><p>Without credentials, the server remains an offline demo. The GitHub Pages deployment has no backend or provider calls. Only exact answerable samples at the default source area and candidate limit enable generation.</p><p><a href="https://platform.claude.com/docs/en/api/messages/create" target="_blank" rel="noopener noreferrer">Claude Messages API reference</a> · <a href="https://platform.claude.com/docs/en/manage-claude/api-keys" target="_blank" rel="noopener noreferrer">API key guidance</a></p></section><section class="pane"><h3>Security and privacy boundaries</h3><ul><li>No confidential employer documents, real customer records or secrets. Every document, role and measure is fictional.</li><li>On Pages, queries are browser-local with no network retrieval or model use.</li><li>Optional service binds to loopback, checks host and origin, restricts input to sample IDs, limits requests and uses a fixed provider endpoint. It is not a production authentication system.</li><li>Drafts, archives and quarantined passages cannot enter retrieval or model context.</li><li>Do not ingest actual enterprise data or deploy the local demo publicly.</li></ul></section><section class="pane"><h3>Path to responsible enterprise RAG</h3><ul><li>Establish source ownership, approval and permission-aware ingestion.</li><li>Compare lexical retrieval with a validated semantic embedding index, hybrid reranking and permission checks.</li><li>Evaluate independently on adjudicated questions; assess retrieval, answer factuality, citations, latency, cost and leakage.</li><li>Keep a human escalation path, monitor drift and revoke obsolete sources. Pilot before scaling.</li></ul><p>All evaluation results are synthetic. Optional model integration is implemented and mock-tested, not verified against a live provider.</p></section></div>';
}
function render(focus){$('content').innerHTML=({ask,library,eval:evalPage,method}[view])()+footer();
  document.querySelectorAll('nav [data-view]').forEach(b=>b.dataset.view===view?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  if(focus){let x=document.querySelector(focus);
    if(x)x.focus({preventScroll:true});
  }}
function go(v){if(['ask','library','eval','method'].includes(v)){view=v;render();window.scrollTo({top:0,behavior:'instant'});}}
function run(q=query,a=area,top=k){query=q;
  area=a;
  k=top;
  result=E.search(query,area,k);
  selected=result.evidence[0]?.id||result.hits[0]?.id;
  modelResult=null;
  busy=false;
  runId++;
  view='ask';
  render();
}
function exportCSV(){let rows=E.evaluate('All areas',evalK).rows;
  let q=x=>'"'+String(x??'').replace(/"/g,'""')+'"';
  let csv=[['Test ID','Fictional question','Source area','Expected passage','Top passage','Rank','State','Matched'],...rows.map(r=>[r.id,r.q,r.area,r.expected||'Withhold',r.top||'',r.rank||'',r.state,r.ok])].map(r=>r.map(q).join(',')).join('\n');
  let u=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');
  a.href=u;
  a.download='fictional-retrieval-evaluation.csv';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(u),1000);
}
async function generate(){let f=currentFixture();
  if(!f||$('question')?.value!==query||!local||!modelEnabled||busy||result.state!=='grounded')return;
  let seq=runId;
  busy=true;
  render();
  let response;
  try{let r=await fetch('/api/generate',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({sampleId:f.id})});
    response=await r.json();
    if(!response.message)response={kind:'fallback',message:'Model service did not return a candidate.'};
  }catch{response={kind:'fallback',message:'Model service unreachable; retain the local evidence answer.'};
  }if(seq!==runId)return;
  if(response.kind==='candidate'){let v=E.candidate({points:response.points},result.evidence);
    if(!v.ok)response={kind:'fallback',message:'Candidate failed local checks; retain the evidence answer.'};
  }modelResult=response;
  busy=false;
  if(view==='ask')render();
}
document.addEventListener('submit',e=>{if(e.target.id==='searchform'){e.preventDefault();run($('question').value);}});
document.addEventListener('click',e=>{let b=e.target.closest('button');
  if(!b)return;
  if(b.dataset.view){go(b.dataset.view);
    return;
  }if(b.dataset.sample){let f=E.fixtures.find(x=>x.id===b.dataset.sample);
    if(f){run(f.q,f.area,4);
      window.scrollTo({top:0,behavior:'instant'});
    }return;
  }if(b.dataset.cite){selected=b.dataset.cite;
    render();
    $('source-detail')?.scrollIntoView({block:'nearest',behavior:'smooth'});
    return;
  }if(b.dataset.doc){docId=b.dataset.doc;
    libTerm='';
    libStatus='All statuses';
    libArea='All areas';
    go('library');
    $('doc-detail')?.scrollIntoView({block:'start',behavior:'smooth'});
    return;
  }if(b.dataset.libdoc){docId=b.dataset.libdoc;
    render();
    $('doc-detail')?.scrollIntoView({block:'start',behavior:'smooth'});
    return;
  }if(b.dataset.query){run(b.dataset.query,'All areas',4);
    window.scrollTo({top:0,behavior:'instant'});
    return;
  }if(b.id==='clear-lib'){libTerm='';
    libStatus='All statuses';
    libArea='All areas';
    render();
  }if(b.id==='export-eval')exportCSV();
  if(b.id==='generate')generate();
});
document.addEventListener('change',e=>{let t=e.target;
  if(t.id==='area')run($('question').value,t.value,k);
  else if(t.id==='topk')run($('question').value,area,+t.value);
  else if(t.id==='libstatus'){libStatus=t.value;
    render('#libstatus');
  }else if(t.id==='libarea'){libArea=t.value;
    render('#libarea');
  }else if(t.id==='evalk'){evalK=+t.value;
    render('#evalk');
  }});
document.addEventListener('input',e=>{if(e.target.id==='question'&&$('generate'))$('generate').disabled=e.target.value!==query||!currentFixture()||busy;
  if(e.target.id==='libterm'){libTerm=e.target.value;
    let pos=e.target.selectionStart;
    render('#libterm');
    $('libterm').setSelectionRange(pos,pos);
  }});
render();
if(location.protocol==='http:'&&location.hostname==='127.0.0.1'){local=true;
  fetch('/api/status',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(s=>{modelEnabled=!!s?.enabled;
    if(view==='ask')render();
  }).catch(()=>{});
}
})();
