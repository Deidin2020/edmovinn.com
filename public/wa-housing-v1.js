(() => {
  if (window.__waContactReady) return
  window.__waContactReady = true
  const inn = document.querySelector('script[src*="wa-housing"]') !== null
  const optedOut = () => navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true
  const token = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), x => x.toString(16).padStart(2, '0')).join('')
  const day = () => new Date(Date.now() + 10800000).toISOString().slice(0,10)
  const visible = el => el && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden'
  // Only a public content slug or a route category is sent. Never send query strings or account IDs.
  function pageName() {
    let p
    try { p = decodeURIComponent(location.pathname).replace(/\/+$/, '') || '/' } catch { return '/other' }
    const match = p.match(/^\/(?:(ar|tr)\/)?([^/]+)(?:\/([^/]+))?$/u)
    if (!match) return p === '/' ? p : '/other'
    const [,lang,section,slug] = match
    if (/^(dashboard|booking|my-bookings|auth|profile|favorites|reset-password|login|signup|wizard)$/.test(section)) return '/' + section
    if (slug && !/^(guides|accommodations|blog|programs|universities|event)$/.test(section)) return '/other'
    if (!slug && !/^(ar|tr|guides|accommodations|blog|programs|universities|faq|contact|about-us|discover|privacy|terms|our-story|choosing-major|almeqdad-the-muslim-millionaire-camp|privacy-policy|terms-condition|partners|contact-us)$/.test(section)) return '/other'
    return /^[/\p{L}\p{M}\p{N}_.%() -]{1,240}$/u.test(p) ? p : '/other'
  }
  let visit, anchor, lastPath, timer, prompt, user, lastDay
  function dailyBrowser() {
    const date = day()
    if (lastDay !== date) {
      lastDay = date
      user = token()
      try {
        const saved = localStorage.getItem('wa.daily')
        if (saved && saved.startsWith(date + '.') && saved.length === 35) user = saved.slice(11)
        else localStorage.setItem('wa.daily', date + '.' + user)
      } catch { /* fall back to this document */ }
    }
    return user
  }
  function send(kind, placement) {
    if (optedOut() || !visit) return
    const data = {kind, placement, page: visit.page, view: visit.id, browser: kind === 'click' ? dailyBrowser() : ''}
    fetch('/wa-events', {method:'POST', body:JSON.stringify(data), credentials:'omit', referrerPolicy:'no-referrer',
      headers:{'Content-Type':'application/json'}, keepalive:true, cache:'no-store'}).catch(() => {})
  }
  function dismiss() {
    clearTimeout(timer)
    prompt?.remove()
    prompt = null
    anchor?.classList.remove('wa-offer')
  }
  let shown = false
  try { shown = !!sessionStorage.getItem('wa.helpSeen') } catch {}
  function offer() {
    if (shown || !visible(anchor) || innerHeight < 430 || document.hidden ||
        document.querySelector('dialog[open], [aria-modal="true"], .modal.show, input:focus, textarea:focus, select:focus') ||
        /^\/(dashboard|auth|booking|profile|my-bookings|reset-password|wizard)/.test(location.pathname)) return
    const ar = anchor.dir === 'rtl', tr = document.documentElement.lang === 'tr' || anchor.title.includes('yazın')
    const copy = ar
      ? [inn?'تبحث عن سكن طلابي؟':'تحتاج مساعدة في اختيار الجامعة؟',inn?'اسألنا عن الغرف المتاحة والأسعار ومواعيد السكن.':'اسألنا عن التخصصات والرسوم وشروط القبول.','تواصل عبر واتساب','إغلاق']
      : tr ? ['Öğrenci yurdu mu arıyorsunuz?','Uygun odalar ve fiyatlar hakkında bilgi alın.','WhatsApp’tan yazın','Kapat']
      : [inn?'Looking for student housing?':'Need help choosing a university?',inn?'Ask us about room availability, prices and move-in dates.':'Ask us about courses, tuition fees and entry requirements.','Chat on WhatsApp','Close']
    const card = document.createElement('aside')
    card.className = 'wa-help'
    card.dir = anchor.dir
    card.innerHTML = '<button type="button">×</button><strong></strong><p></p><a target="_blank" rel="noopener noreferrer" data-whatsapp="teaser"></a>'
    const [close, title, body, action] = card.children
    close.setAttribute('aria-label',copy[3])
    close.onclick = dismiss
    card.onkeydown = e => { if (e.key === 'Escape') { dismiss(); anchor.focus() } }
    const icon = anchor.querySelector('svg')
    if (icon) {title.append(icon.cloneNode(true));action.append(icon.cloneNode(true))}
    title.append(copy[0]);body.textContent=copy[1];action.append(copy[2],ar?'←':'→');action.href=anchor.href
    document.body.append(card)
    prompt = card
    anchor.classList.add('wa-offer')
    shown = true
    try { sessionStorage.setItem('wa.helpSeen','1') } catch {}
  }
  function sync() {
    const el = document.querySelector('[data-whatsapp="floating"]')
    if (anchor !== el || lastPath !== location.pathname) {
      dismiss()
      if (lastPath !== location.pathname) visit = null
      lastPath = location.pathname
      anchor = el
      if (anchor && !shown) timer = setTimeout(offer,15000)
    }
    if (prompt && (prompt.dir !== anchor.dir || document.querySelector('dialog[open],.modal.show,[aria-modal="true"]'))) dismiss()
    if (visit && visit.day !== day()) visit=null
    if (!visit && !document.hidden && visible(el) && !optedOut()) {
      visit = {page:pageName(),id:token(),day:day()}
      send('view','floating')
    }
  }
  function click(e) {
    if (!e.isTrusted || (e.type === 'auxclick' && e.button !== 1)) return
    const a = e.target.closest?.('a[href]')
    if (!a || !/^(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com|www\.whatsapp\.com)$/.test(a.hostname) && a.protocol !== 'whatsapp:') return
    try {
      sync()
      if (!visit && !optedOut()) visit = {page:pageName(),id:token(),day:day()}
      const place = a.dataset.whatsapp || (a.closest('footer')?'footer':a.closest('header,nav')?'header':'inline')
      send('click',place)
    } finally {
      shown = true
      try { sessionStorage.setItem('wa.helpSeen','1') } catch {}
      // Keep the link in the document until its native navigation has started.
      setTimeout(dismiss,0)
    }
  }
  let queued=false
  function queue() {
    if (!queued) { queued=true; requestAnimationFrame(()=>{queued=false;sync()}) }
  }
  document.addEventListener('click',click,true)
  document.addEventListener('auxclick',click,true)
  document.addEventListener('visibilitychange',queue)
  window.addEventListener('pageshow',queue)
  window.addEventListener('popstate',queue)
  window.addEventListener('scroll',()=>{
    if (!shown && scrollY > 100 && scrollY >= (document.documentElement.scrollHeight-innerHeight)*.5) offer()
  },{passive:true})
  new MutationObserver(queue).observe(document.body,{childList:true,subtree:true})
  queue()
})()
