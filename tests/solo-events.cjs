const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const messages=[],listeners={},sent=[];
 const replies={};
 const w={postMessage:x=>messages.push(JSON.parse(JSON.stringify(x))),addEventListener:(name,fn)=>listeners[name]=fn,
  fetch:async(input,init)=>{sent.push(String(input));const r=replies[new URL(String(input),'https://krillion.io').pathname];return typeof r==='function'?r(init):r.clone();}};
 const location={origin:'https://krillion.io',href:'https://krillion.io/'};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../extension/game-events.js'),'utf8'),{window:w,location,URL,Map,Proxy,Reflect,Headers,Request,document:{querySelector:()=>null}});
 const json=(body,type='application/json')=>new Response(typeof body==='string'?body:JSON.stringify(body),{headers:{'content-type':type}});
 const settle=()=>new Promise(r=>setTimeout(r,20));
 const solo=()=>messages.filter(m=>m.channel==='krillify-solo-v1');

 // The game's own puzzle load: question ids and texts, nothing else.
 replies['/api/today']=json({date:'2026-12-02',prompts:[{id:'p1',text:'Name a fish',secret:'x'},{id:'p2',text:'Name a bird'}],user:{token:'t'}});
 const page=await w.fetch('/api/today');assert.equal((await page.json()).date,'2026-12-02','the game still gets its response');
 await settle();
 assert.deepEqual(solo().at(-1).puzzle,{scope:'daily:2026-12-02',prompts:[{id:'p1',text:'Name a fish'},{id:'p2',text:'Name a bird'}]});
 assert(!JSON.stringify(messages).includes('token'));

 // Verdicts on your submissions, tagged with the question text.
 replies['/api/submit']=json({accepted:true,tier:'Deep cut'});
 await w.fetch('/api/submit',{method:'POST',body:JSON.stringify({date:'2026-12-02',promptId:'p1',answer:' Oarfish '})});await settle();
 assert.deepEqual(solo().at(-1).result,{scope:'daily:2026-12-02',prompt:'Name a fish',answer:'Oarfish',accepted:true,tier:'Deep cut',miss:false});
 replies['/api/submit']=json({accepted:false,rejectionReason:'not on list'});
 await w.fetch('/api/submit',{method:'POST',body:JSON.stringify({date:'2026-12-02',promptId:'p2',answer:'Dragon'})});await settle();
 assert.deepEqual(solo().at(-1).result,{scope:'daily:2026-12-02',prompt:'Name a bird',answer:'Dragon',accepted:false,tier:'',miss:true});
 replies['/api/submit']=json({accepted:false,rejectionReason:'Already tried'});
 await w.fetch('/api/submit',{method:'POST',body:JSON.stringify({date:'2026-12-02',promptId:'p2',answer:'Dragon'})});await settle();
 assert.equal(solo().at(-1).result.miss,false,'a repeat is not a miss');
 const before=solo().length;
 replies['/api/submit']=json({checkSpelling:true});
 await w.fetch('/api/submit',{method:'POST',body:JSON.stringify({date:'2026-12-02',promptId:'p2',answer:'Robn'})});await settle();
 assert.equal(solo().length,before,'a spelling check is not a verdict');

 // Packs: puzzle, then the reveal the results screen loads.
 replies['/api/packs/movies/12']=json({game:12,prompts:[{id:1,text:'Name a Pixar film'}]});
 await w.fetch('https://krillion.io/api/packs/movies/12');await settle();
 assert.equal(solo().at(-1).puzzle.scope,'packs/movies:12');
 replies['/api/packs/movies/12/reveal']=json({rounds:[{round:1,answers:[['Luca',91],{answer:'Up',score:12},{answer:'',score:3}]}]});
 await w.fetch('/api/packs/movies/12/reveal');await settle();
 assert.deepEqual(solo().at(-1).reveal,{scope:'packs/movies:12',sheets:[{prompt:'Name a Pixar film',answers:[{answer:'Luca',score:91},{answer:'Up',score:12}]}]});

 // Daily results: the answer sheet the results view loads (React flight text), matched by question id.
 replies['/']=()=>json('0:{"a":"$1"}\n1:{"promptId":"p1","answers":"$2"}\n2:[{"answer":"Wels","score":88},"$3"]\n3:{"answer":"Cod","score":5}\nI:["chunk"]\n','text/x-component');
 await w.fetch('/',{method:'POST',headers:{'Next-Action':'abc'},body:'["2026-12-02","p1",null,"web"]'});await settle();
 assert.deepEqual(solo().at(-1).reveal,{scope:'daily:2026-12-02',sheets:[{prompt:'Name a fish',answers:[{answer:'Wels',score:88},{answer:'Cod',score:5}]}]});

 // Unrelated requests and other origins are ignored; Krillify never makes a request of its own.
 const count=solo().length;
 replies['/api/other']=json({prompts:[{id:'p1',text:'x'}]});await w.fetch('/api/other');
 replies['/api/today']=json({date:'2026-12-03',prompts:[{id:'p1',text:'Nope'}]});await w.fetch('https://evil.example/api/today');await settle();
 assert.equal(solo().length,count);
 assert.deepEqual(sent,['/api/today','/api/submit','/api/submit','/api/submit','/api/submit','https://krillion.io/api/packs/movies/12','/api/packs/movies/12/reveal','/','/api/other','https://evil.example/api/today'],'only the game’s own requests were made');
 // Replay for a panel that loaded late.
 listeners.message({source:w,origin:location.origin,data:{channel:'krillify-request-state'}});
 assert(solo().slice(count).some(m=>m.puzzle?.scope==='daily:2026-12-02'));
 console.log('PASS solo puzzle capture, verdicts (accepted, miss, repeat, spelling check), pack reveal, daily results sheet from flight text, origin and path filtering, no extra requests, replay');
})().catch(e=>{console.error(e);process.exitCode=1});
