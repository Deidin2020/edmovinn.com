// SSH-only daily aggregates. Raw browser and page-view IDs never leave this process.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const site=process.argv[2]
if(!['edmov.com','edmovinn.com'].includes(site)) throw Error('Unknown site')
const dir=process.env.WA_TEST_DIR||path.join(os.homedir(),'.wa-metrics',site)
function stats(){return {views:new Set,converted:new Set,users:new Set,clicks:0,buttons:{}}}
function output(s){return {views:s.views.size,clickedViews:s.converted.size,clicks:s.clicks,browsers:s.users.size,buttons:s.buttons}}
const result=[]
const names=fs.existsSync(dir)?fs.readdirSync(dir):[]
for (const name of names.filter(n=>/^\d{4}-\d\d-\d\d\.jsonl$/.test(n)).sort().slice(-31)){
 const pages=new Map, all=stats()
 const file=path.join(dir,name)
 for(const line of fs.readFileSync(file,'utf8').split('\n')){
  if(!line)continue
  let a
  try{a=JSON.parse(line)}catch{continue}
  const [page,view,user,slot]=a
  if(!pages.has(page))pages.set(page,stats())
  for(const s of [all,pages.get(page)]){
   s.views.add(view)
   if(user){s.users.add(user);s.converted.add(view);s.clicks++;s.buttons[slot]=(s.buttons[slot]||0)+1}
  }
 }
 result.push({date:name.slice(0,10),...output(all),pages:[...pages].map(([url,s])=>({url,...output(s)})).sort((a,b)=>b.clicks-a.clicks||b.views-a.views).filter((p,i)=>p.clicks||i<10)})
}
console.log(JSON.stringify({site,days:result}))
