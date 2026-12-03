const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const base=path.join(__dirname,'../extension/');
 const mods=await Promise.all(['core.js','bank.js','prompt.js'].map(f=>import(pathToFileURL(path.resolve(base+f)))));
 const {divesToBank,indexDives,similarPrompt,indexBank}=mods[1];

 // Dataset conversion: newest dive's tier wins, tiers map to the game's names, junk is dropped.
 const data=[
  {date:'2026-11-01',prompts:[{q:'Name a fish',tiers:[{name:'Rare',picks:['Oarfish','Cod']},{name:'Plankton',picks:['Salmon']}]}]},
  {date:'2026-11-20',prompts:[{q:'Name a fish',tiers:[{name:'One in a Krillion',picks:['Wels']},{name:'Deep cut',picks:['Oarfish']},{name:'Mystery',picks:['Skip']},{name:'Schooler',picks:['',42,'x'.repeat(200)]}]},{q:'',tiers:[]}]},
  {date:'not a date',prompts:[{q:'Name a bird',tiers:[{name:'Rare',picks:['Kakapo']}]}]}];
 const bank=divesToBank(data);
 assert.deepEqual(bank,{'Name a fish':{krillion:['Wels'],deepcut:['Oarfish'],rare:['Cod'],plankton:['Salmon']}});
 assert.throws(()=>divesToBank({}),/format/);
 const index=indexDives(bank);
 assert.deepEqual(index.get('nameafish').answers.map(x=>x.answer+':'+x.tier),['Wels:krillion','Oarfish:deepcut','Cod:rare','Salmon:plankton']);
 assert.equal(indexDives([]).size,0);

 // The shipped dataset converts and loads.
 const shipped=indexDives(JSON.parse(fs.readFileSync(base+'dives.json','utf8')));
 assert(shipped.size>900,'dives.json has the Daily Dive prompts');
 for(const entry of shipped.values())assert(entry.answers.every(x=>x.tier&&x.tier!=='miss'));

 // Similar prompts: wording differences only, never a different qualifier.
 const shared=indexBank({'Name a country in East Africa':['Djibouti'],'Name a breakfast cereal brand':['Kix'],'Name 5-letter fruit':['Mango']});
 assert.equal(similarPrompt('Name a breakfast cereal brand!',[shared])?.prompt,'Name a breakfast cereal brand');
 assert.equal(similarPrompt('Name breakfast cereal brands',[shared])?.prompt,'Name a breakfast cereal brand');
 assert.equal(similarPrompt('Name a country in Africa',[shared]),null,'a missing qualifier is a different prompt');
 assert.equal(similarPrompt('Name a 6-letter fruit',[shared]),null,'a different number is a different prompt');

 // Worker: Daily Dive answers without a key, Party results override their tiers, similar-prompt fallback.
 const files={'banks.json':{'Name a fish':[{answer:'Cod',tier:'rare'}]},'dives.json':bank};
 const data2={settings:{enabled:true,apiKey:''},games:{},pools:{},verified:{}};
 let listener;
 const sandbox={...mods[0],...mods[1],...mods[2],console,AbortController,setTimeout,clearTimeout,
  fetch:async url=>({ok:true,json:async()=>structuredClone(files[String(url).split('/').pop()]||{})}),
  chrome:{permissions:{contains:async()=>false},runtime:{getURL:p=>'chrome-extension://k/'+p,getManifest:()=>({version:'x'}),onMessage:{addListener:fn=>listener=fn}},
   storage:{local:{setAccessLevel:async()=>{},get:async keys=>Object.fromEntries([].concat(keys).map(k=>[k,structuredClone(data2[k])])),set:async x=>Object.assign(data2,structuredClone(x))}}}};
 vm.runInNewContext(fs.readFileSync(base+'background.js','utf8').replace(/^import .*;\r?\n/gm,''),sandbox);
 const send=m=>new Promise(r=>listener(m,{tab:{id:1},url:'https://krillion.io/party/T'},r));
 let result=await send({type:'suggest',game:'T:1',prompt:'Name a fish',want:5});
 assert.equal(result.source,'Shared bank + Daily Dive');
 const tiers=Object.fromEntries(data2.pools['q:nameafish'].answers.map(x=>[x.answer,x.tier]));
 assert.equal(tiers.Cod,'rare','the shared bank (Party) tier beats the Daily Dive tier');
 assert.equal(tiers.Wels,'krillion');
 result=await send({type:'suggest',game:'T:1',prompt:'Name fishes',want:3});
 assert.match(result.source,/^Similar prompt: “Name a fish”/);assert(result.answers.length);
 assert(!data2.pools['q:namefishes'],'answers from a similar prompt are not cached under this prompt');
 result=await send({type:'suggest',game:'T:1',prompt:'Name a freshwater fish'});
 assert.match(result.error,/in-browser one works without a key/);
 // Card count follows Settings (capped at 8) and status reports the panel settings.
 data2.settings={enabled:true,count:12,typing:'fast',autoType:true};
 const status=await send({type:'status'});
 assert.deepEqual([status.count,status.typing,status.autoType],[8,'fast',true]);
 result=await send({type:'suggest',game:'T:2',prompt:'Name a fish',want:8});
 assert.equal(result.answers.length,4,'every unused answer up to the card count');
 // Settings-page actions are refused from the game page.
 assert.match((await send({type:'aiLoad'})).error,/Unrecognized sender/);
 assert.match((await send({type:'dives',refresh:true})).error,/Unrecognized sender/);
 console.log('PASS Daily Dive conversion and shipped data, similar-prompt matching, keyless Daily Dive suggestions with Party tiers on top, similar-prompt fallback without caching, card count, panel settings in status, settings-only actions');
})().catch(e=>{console.error(e);process.exitCode=1});
