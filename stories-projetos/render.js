const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
await p.goto('file://'+__dirname+'/stories.html');
await p.evaluate(()=>0);
for(const i of [1,2,3]){const f=['juquery','noiva','maria'][i-1]+'.jpg';
 if(fs.existsSync(__dirname+'/img/'+f)) await p.evaluate(i=>document.getElementById('s'+i).classList.add('com'),i);}
await p.waitForTimeout(800);
for(let i=1;i<=4;i++){await (await p.$('#s'+i)).screenshot({path:`${__dirname}/story-${i}.png`});}
await b.close()})();
