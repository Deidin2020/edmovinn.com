const fs = require('node:fs/promises')
const path = require('node:path')
const os = require('node:os')
let today, filename, bytes, burst = 0, second = 0
const id = /^[a-f0-9]{24}$/
const types = ['floating','inquiry','teaser','header','footer','inline']
// Private first-party records. No URL query, phone, message, referrer, IP or account data.
async function record(site, origin, raw) {
  if (![site,'www.'+site].some(host=>origin==='https://'+host) &&
      !(process.env.WA_TEST_DIR && /^http:\/\/127\.0\.0\.1:\d+$/.test(origin))) return 403
  let data
  try { data=JSON.parse(raw) } catch {return 400}
  if (!data || typeof data !== 'object') return 400
  const {kind,placement,page,view,browser}=data
  if (!['view','click'].includes(kind) || !types.includes(placement) ||
    typeof view!=='string' || !id.test(view) || typeof browser!=='string' ||
    (kind==='click' ? !id.test(browser) : browser!=='') ||
    typeof page!=='string' || !/^\/[/\p{L}\p{M}\p{N}_.%() -]{0,239}$/u.test(page) ||
    page.includes('..') || page.includes('//') ||
    (page.slice(1).includes('/') && !/^\/(?:(?:ar|tr)\/)?(?:(?:blog|guides|universities|accommodations|programs|event)\/[^/]+|[^/]+)$/.test(page))) return 400
  const now = Date.now()
  if (second!==Math.floor(now/1000)) { second=Math.floor(now/1000);burst=0 }
  if (++burst>80) return 429
  const day = new Date(now+10800000).toISOString().slice(0,10)
  if (today!==day) {
    const dir = process.env.WA_TEST_DIR || path.join(os.homedir(),'.wa-metrics',site)
    await fs.mkdir(dir,{recursive:true,mode:0o700})
    const target = path.join(dir,day+'.jsonl')
    const old = new Date(now+10800000-34*86400000).toISOString().slice(0,10)
    for(const name of await fs.readdir(dir)) {
      if(/^\d{4}-\d\d-\d\d\.jsonl$/.test(name) && name.slice(0,10)<old) await fs.unlink(path.join(dir,name)).catch(()=>{})
    }
    const size = await fs.stat(target).then(s=>s.size,e=>{if(e.code==='ENOENT')return 0;throw e})
    filename=target;bytes=size;today=day
  }
  const line=JSON.stringify([page,view,browser,placement])+'\n'
  bytes+=Buffer.byteLength(line)
  if(bytes>12*1024*1024)return 429
  await fs.appendFile(filename,line,{mode:0o600})
  return 204
}
module.exports = record
