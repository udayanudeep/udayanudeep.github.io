const one = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const root = document.documentElement;
const theme = one('.theme select');
const system = matchMedia('(prefers-color-scheme:dark)');
theme.value = root.dataset.theme || 'system';
function applyTheme(){
  root.dataset.theme = theme.value;
  root.classList.toggle('night',theme.value === 'dark' || (theme.value === 'system' && system.matches));
}
theme.onchange = () => {
  applyTheme();
  try { localStorage.theme = theme.value } catch {}
};
system.addEventListener('change',applyTheme);
applyTheme();

const clock = new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Kolkata',hour:'numeric',minute:'2-digit'});
function localTime(){ one('time').textContent = 'Hyderabad, IN · ' + clock.format(new Date()) }
localTime();
setInterval(localTime,15000);

const links = all('nav a, header .dark');
function highlight(){
  const active = window.scrollY + innerHeight >= root.scrollHeight-2 ? links.at(-1) :
    links.filter(link => one(link.hash).getBoundingClientRect().top <= one('header').offsetHeight+40).at(-1);
  for(const link of links){
    if(link === active) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }
}
addEventListener('scroll',highlight,{passive:true});
addEventListener('resize',highlight);
highlight();

const steps = all('.stages button');
function showStep(selected){
  for(const step of steps) step.setAttribute('aria-pressed',step===selected);
  one('.pipeline p').textContent = selected.dataset.text;
}
for(const step of steps) step.onclick = () => showStep(step);
showStep(steps[0]);

const modal = one('dialog');
one('.preview').onclick = event => {
  if(!modal.showModal) return;
  event.preventDefault();
  modal.showModal();
  one('dialog section').scrollTop = 0;
};
one('dialog button').onclick = () => modal.close();
modal.onclick = event => { if(event.target === modal) modal.close() };
one('#copy').onclick = async () => {
  const output = one('output');
  try{
    await navigator.clipboard.writeText(one('.email').textContent.trim());
    output.textContent = 'Email copied';
  }catch{
    const range = document.createRange();
    range.selectNodeContents(one('.email'));
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    output.textContent = 'Address selected. Use Copy.';
  }
  setTimeout(()=>output.textContent='',3000);
};

if(!matchMedia('(prefers-reduced-motion:reduce)').matches && 'IntersectionObserver' in window){
  const observer = new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(!isIntersecting) continue;
      observer.unobserve(target);
      if(target.tagName !== 'B'){
        target.animate([{opacity:.3,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:450,easing:'ease-out'});
        continue;
      }
      const node = target.firstChild;
      const total = Number(node.data.replaceAll(',',''));
      const start = performance.now();
      function tick(now){
        const t = Math.min(1,Math.max(0,(now-start)/850));
        node.data = Math.round(total*(1-(1-t)**3)).toLocaleString('en-US');
        if(t < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }
  });
  all('.stats b,.block h2,.cards a,.cases>div,.certs').forEach(el=>observer.observe(el));
}

// Keep the portfolio available even when GitHub limits anonymous API requests.
const feed = one('#feed');
const user = 'udayanudeep';
const api = 'https://api.github.com/';
async function github(path){
  const response = await fetch(api+path,{signal:AbortSignal.timeout(9000)});
  if(!response.ok) throw Error('GitHub unavailable');
  return response.json();
}
async function activity(){
  const repos = await github('users/'+user+'/repos?sort=pushed&per_page=4');
  for(const repo of repos){
    const row = document.createElement('div');
    const link = document.createElement('a');
    link.href = repo.html_url;
    link.textContent = repo.name + ' ↗';
    const update = document.createElement('small');
    update.textContent = 'Updated ' + new Date(repo.pushed_at).toLocaleDateString('en-GB',{dateStyle:'medium'});
    row.append(link,update);
    feed.append(row);
    github('repos/'+repo.full_name+'/commits?author='+user+'&per_page=1').then(([commit])=>{
      if(!commit) return;
      const contribution = document.createElement('a');
      contribution.href = commit.html_url;
      contribution.textContent = commit.commit.message.split('\n')[0];
      contribution.title = 'View commit on GitHub';
      row.insertBefore(contribution,update);
    }).catch(()=>{});
  }
}
activity().catch(()=>feed.textContent='Recent activity is available on GitHub.');
