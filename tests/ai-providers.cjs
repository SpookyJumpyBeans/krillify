const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const base=path.join(__dirname,'../extension/');
 const mods=await Promise.all(['core.js','bank.js','prompt.js'].map(f=>import(pathToFileURL(path.resolve(base+f)))));
 const calls=[];let reply=null,granted=true,offscreenMessages=[],hasDoc=false;
 const data={games:{},pools:{},verified:{}};
 let listener;
 const sandbox={...mods[0],...mods[1],...mods[2],console,AbortController,setTimeout,clearTimeout,URL,
  fetch:async(url,init={})=>{url=String(url);if(url.startsWith('chrome-extension://'))return {ok:true,json:async()=>({})};calls.push({url,init,body:init.body&&JSON.parse(init.body)});return reply(url);},
  chrome:{permissions:{contains:async()=>granted},
   offscreen:{hasDocument:async()=>hasDoc,createDocument:async o=>{assert.equal(o.url,'offscreen.html');hasDoc=true;}},
   runtime:{getURL:p=>'chrome-extension://k/'+p,getManifest:()=>({version:'x'}),onMessage:{addListener:fn=>listener=fn},
    sendMessage:async m=>{offscreenMessages.push(m);return {text:'<think>hmm</think>Sure! ```json\n{"answers":[{"answer":"Wels"},{"answer":"Ide"}]}\n```'};}},
   storage:{local:{setAccessLevel:async()=>{},get:async keys=>Object.fromEntries([].concat(keys).map(k=>[k,structuredClone(data[k])])),set:async x=>Object.assign(data,structuredClone(x))}}}};
 vm.runInNewContext(fs.readFileSync(base+'background.js','utf8').replace(/^import .*;\r?\n/gm,''),sandbox);
 const send=(m,from={tab:{id:1},url:'https://krillion.io/party/T'})=>new Promise(r=>listener(m,from,r));
 const ok=body=>({ok:true,status:200,json:async()=>body});
 let n=0;const ask=()=>send({type:'suggest',game:'T:1',prompt:'Name a rare fish '+(++n)});

 // Claude: key header, browser-access header, system prompt, text blocks parsed.
 data.settings={provider:'anthropic',anthropicKey:'sk-ant',anthropicModel:'claude-haiku-5-5'};
 reply=()=>ok({content:[{type:'text',text:'{"answers":[{"answer":"Oarfish","note":"deep sea"},{"answer":"Burbot"}]}'}]});
 let result=await ask();
 assert.deepEqual(result.answers.map(x=>x.answer).sort(),['Burbot','Oarfish']);assert.equal(result.source,'AI estimate');
 const c=calls.at(-1);assert.equal(c.url,'https://api.anthropic.com/v1/messages');assert.equal(c.init.headers['x-api-key'],'sk-ant');
 assert.equal(c.init.headers['anthropic-dangerous-direct-browser-access'],'true');assert.equal(c.body.model,'claude-haiku-5-5');assert(c.body.system.includes('category game'));
 reply=()=>({ok:false,status:401,json:async()=>({error:{type:'authentication_error'}})});
 assert.match((await ask()).error,/Claude API key rejected/);
 granted=false;assert.match((await ask()).error,/access isn’t granted/);granted=true;

 // Local server: OpenAI-compatible path, no key header unless set, prose around the JSON.
 data.settings={provider:'local',localUrl:'http://localhost:11434/v1/',localModel:'qwen3:8b'};
 reply=()=>ok({choices:[{message:{content:'Here you go: {"answers":["Huchen","Taimen"]} hope that helps'}}]});
 result=await ask();
 assert.deepEqual(result.answers.map(x=>x.answer).sort(),['Huchen','Taimen']);assert.equal(result.source,'Local AI estimate');
 assert.equal(calls.at(-1).url,'http://localhost:11434/v1/chat/completions');assert.equal(calls.at(-1).init.headers.Authorization,undefined);assert.equal(calls.at(-1).body.model,'qwen3:8b');
 reply=()=>{throw new TypeError('Failed to fetch');};
 assert.match((await ask()).error,/Is Ollama or LM Studio running/);
 data.settings={provider:'local',localUrl:'http://localhost:11434/v1',localModel:''};
 assert.match((await ask()).error,/No banked answers/,'a local server without a model name is not an AI');

 // In-browser model: only once downloaded; runs in the offscreen page; <think> and fences stripped.
 data.settings={provider:'browser',browserModel:'onnx-community/Qwen3-0.6B-ONNX'};
 assert.match((await ask()).error,/No banked answers/,'not used before the download finishes');
 await send({type:'aiProgress',state:{status:'ready',model:'onnx-community/Qwen3-0.6B-ONNX'}},{url:'chrome-extension://k/offscreen.html'});
 assert.equal(data.settings.browserReady,'onnx-community/Qwen3-0.6B-ONNX');
 result=await ask();
 assert.deepEqual(result.answers.map(x=>x.answer).sort(),['Ide','Wels']);
 assert.equal(offscreenMessages.at(-1).target,'krillify-ai');assert.equal(offscreenMessages.at(-1).model,'onnx-community/Qwen3-0.6B-ONNX');
 // Offscreen-page traffic is left for the offscreen page to answer.
 assert.equal(listener({target:'krillify-ai',type:'generate'},{url:'chrome-extension://k/x'},()=>{}),false);
 console.log('PASS Claude request shape and errors, local OpenAI-compatible servers with lenient JSON, unreachable server message, in-browser model gated on download and routed to the offscreen page');
})().catch(e=>{console.error(e);process.exitCode=1});
