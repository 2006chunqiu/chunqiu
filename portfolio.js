'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const cover = $('#cover');
const pages = $('#pages');
const catalog = $('#catalog');
const comparison = $('#compare-view');
const nav = $('#navigate');
const menu = $('#menu');
const tabs = $$('[role=tab]');
const panes = $$('.pane');
const twoDigits = value => String(value).padStart(2, '0');

const tools = 'https://2006chunqiu.github.io/vibe-tools/';
const projects = [
  {
    name:'个人作品集网站', en:'Personal Portfolio',
    desc:'把五个实战项目收进一个深色作品集。从这里可以打开待办、笔记、番茄钟和天气工具，手机和电脑都能用。',
    stack:['React','TypeScript','Tailwind'], url:tools, hint:'点选工具，切换作品'
  },{
    name:'待办清单 · 进阶版', en:'Task Flow',
    desc:'按截止日期、优先级和分类安排任务。清单很长时可以搜索、筛选和排序，勾掉一项就能看到完成率变化。',
    stack:['Zustand','date-fns','LocalStorage'], url:tools+'#/todo', hint:'勾选任务，查看进度'
  },{
    name:'Markdown 笔记', en:'Markdown Studio',
    desc:'左边写，右边看排版。支持 GFM 语法、代码高亮、全文搜索和快捷编辑，笔记自动保存在本地。',
    stack:['react-markdown','Prism','LocalStorage'], url:tools+'#/notes', hint:'试写 # 标题或 **加粗**'
  },{
    name:'番茄钟计时器', en:'Focus Timer',
    desc:'专注 25 分钟，休息 5 分钟。可以自定义时长、开启通知和提示音，也能回看今天和这周的专注记录。',
    stack:['Notification API','Web Audio','LocalStorage'], url:tools+'#/pomodoro', hint:'试试开始与暂停'
  },{
    name:'天气查询应用', en:'Weather Now',
    desc:'搜索城市或按位置查看当前天气与未来七天预报。常去的城市可以收藏，出门前切换查看。',
    stack:['Open-Meteo API','Geolocation','LocalStorage'], url:tools+'#/weather', hint:'示例天气 · 切换城市'
  },{
    name:'智能通知系统', en:'Smart Notify',
    desc:'我独立完成了从需求梳理到部署上线的整个过程。这里用示例通知展示分类浏览，进入实际系统需登录。',
    stack:['Codex','AI 辅助开发','Web'], url:'http://218.197.118.44:8848', hint:'示例通知 · 按类别筛选'
  },{
    name:'重描 Repaint', en:'Repaint',
    desc:'借画家的眼睛重新看照片。浏览器先读光与色，DeepSeek 写画稿，图像模型再落笔。',
    stack:['DeepSeek','图像模型','浏览器端'], url:'https://2006chunqiu.github.io/repaint/', hint:'拖动对照花与叶'
  }
];
const chapters = {
  spring: { label:'卷一', title:'春日生长', intro:'生长中的我', entry:'走进春天', first:'sp-about', icon:'blossom' },
  autumn: { label:'卷二', title:'秋日沉淀', intro:'沉淀下来的我', entry:'走进秋天', first:'au-gpa', icon:'maple' }
};
const other = season => season === 'spring' ? 'autumn' : 'spring';
const seasonOf = tab => tab.startsWith('au-') ? 'autumn' : 'spring';
const selected = {spring:chapters.spring.first, autumn:chapters.autumn.first};
let state;
let feedbackTimer;
let gradeFrame;
let clockHandle;

function feedback(message) {
  const status = $('#feedback');
  status.textContent = message;
  status.classList.add('visible');
  clearTimeout(feedbackTimer);
  feedbackTimer = setTimeout(() => status.classList.remove('visible'), 2400);
}

function animate(el, frames, duration = 520, delay = 0) {
  if (reduced.matches || !el.animate) return;
  el.getAnimations().forEach(a => a.cancel());
  el.animate(frames, {duration, delay, fill:'backwards', easing:'cubic-bezier(.18,.7,.18,1)'});
}
function reveal(el, dx=0, dy=14, delay=0) {
  animate(el, [{opacity:0, transform:'translate('+dx+'px,'+dy+'px)'},{opacity:1,transform:'translate(0,0)'}], 540, delay);
}

// Deep links remain compatible with the previous edition. Tabs take precedence over a season.
function readRoute() {
  const query = new URLSearchParams(location.search);
  const season = (query.get('view') || query.get('season')) === 'autumn' ? 'autumn' : 'spring';
  let tab = query.get('tab');
  if (!panes.some(p => p.id === tab)) tab = ['spring','autumn'].includes(query.get('view')) ? chapters[season].first : '';
  const n = Number(query.get('proj'));
  const valid = Number.isInteger(n) && n > 0 && n <= projects.length;
  if (valid) tab = 'sp-work';
  return {season:tab ? seasonOf(tab) : season, tab, project:valid ? n-1 : 0};
}
function urlFor(next) {
  const url = new URL(location.href);
  ['view','season','proj','tab'].forEach(key => url.searchParams.delete(key));
  if (next.tab === 'sp-work') url.searchParams.set('proj',next.project+1);
  else if (next.tab) url.searchParams.set('tab',next.tab);
  else if (next.season === 'autumn') url.searchParams.set('season','autumn');
  return url.pathname + url.search + url.hash;
}

function navigate(tab, {season,project,replace=false,focus=true}={}) {
  const next = {
    tab, season:tab ? seasonOf(tab) : season || state.season,
    project: project ?? state.project
  };
  if (next.tab === state.tab && next.season === state.season && next.project === state.project) return;
  const url = urlFor(next);
  history[replace ? 'replaceState' : 'pushState'](null, '', url);
  render(next,focus);
}
function changeSeason(season) {
  if (state.season === season) return;
  navigate(state.tab ? selected[season] : '', {season});
}
function enter() {
  navigate(chapters[state.season].first);
}
function showProject(index) {
  navigate('sp-work', {project:(index + projects.length) % projects.length,replace:state.tab === 'sp-work',focus:false});
}
function playGrade() {
  if (reduced.matches) { $('#grade').textContent = '4.1'; return; }
  const start = performance.now();
  function tick(time) {
    const t = Math.max(0,Math.min(1,(time-start)/1050));
    $('#grade').textContent = (4.1 * (1-Math.pow(1-t,3))).toFixed(1);
    if (t<1) gradeFrame = requestAnimationFrame(tick);
  }
  gradeFrame = requestAnimationFrame(tick);
}

function render(next,focus=false) {
  const before = state;
  motion.prepare(before,next);
  state = next;
  const {tab,season,project} = next;
  const chapter = chapters[season];
  const changedPage = before?.tab !== tab || before?.season !== season;
  if (tab) selected[season] = tab;
  root.dataset.season = season;
  root.dataset.view = tab ? 'pages' : 'cover';
  root.toggleAttribute('data-project',tab==='sp-work');
  $('meta[name=theme-color]').content = season === 'spring' ? '#f5f4ed' : '#f6f0e5';

  $('#title').textContent = chapter.title;
  $('#english').textContent = season;

  $('#intro').textContent = chapter.intro;
  $('#enter span').textContent = chapter.entry;
  cover.hidden = !!tab;
  pages.hidden = !tab;
  $('#return').hidden = !tab;
  $('#scroll').hidden = !!tab;
  $$('.seasons button').forEach(btn => btn.setAttribute('aria-pressed', btn.dataset.season === season));
  const activeNav = !tab ? 'home' : ['sp-work','au-contact'].includes(tab) ? tab : season === 'spring' ? 'sp-about' : 'au-ach';
  $$('#navigate a').forEach(a => {
    if (a.dataset.go === activeNav) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  $$('.tabs').forEach(list => list.hidden = list.id !== season + '-tabs');
  tabs.forEach(t => {
    const active = t.getAttribute('aria-controls') === tab;
    t.setAttribute('aria-selected',active);
    t.tabIndex = active ? 0 : -1;
  });
  panes.forEach(p => p.hidden = p.id !== tab);
  const title = !tab ? chapter.title : tab === 'sp-work' ? projects[project].name : $('#'+tab+' h2').textContent;
  document.title = title + ' · 春秋';
  if (changedPage) {
    cancelAnimationFrame(gradeFrame);
    pages.scrollTop = 0;
    if (tab) {


      if (tab === 'au-gpa') playGrade();
      if (focus) $('#'+tab).focus({preventScroll:true});
    } else {

      if (focus) $('#title').focus({preventScroll:true});
    }
    if (before && before.season !== season) ambience.accent();
  }
  if (tab === 'sp-work') {
    renderProject(project);
  }
  if (tab !== 'sp-work' || project !== 3) pauseClock();
  motion.finish(before,next);
}

function setMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded',open);
  menu.setAttribute('aria-label',open?'收起导航':'打开导航');
}
menu.addEventListener('click', () => {
  const open = !nav.classList.contains('open');
  setMenu(open);
  if (open) $('#navigate a').focus({preventScroll:true});
});
document.addEventListener('focusin', e => {
  if (!$('#header').contains(e.target)) setMenu(false);
});
document.addEventListener('click',e => {
  if (!e.target.closest('#menu')) setMenu(false);
  const link = e.target.closest('[data-go]');
  if (!link || e.ctrlKey || e.shiftKey || e.metaKey || e.altKey) return;
  e.preventDefault();
  const target = link.dataset.go;
  if (catalog.open) catalog.close();
  if (Number(target)) {
    showProject(Number(target)-1);
    $('#sp-work').focus({preventScroll:true});
  } else navigate(target==='home'?'':target);
});
window.addEventListener('popstate',() => {
  setMenu(false);
  $$('dialog[open]').forEach(d=>d.close());
  render(readRoute(),true);
});
$('.seasons').addEventListener('click',e => {
  const btn=e.target.closest('button');
  if (btn) changeSeason(btn.dataset.season);
});
$('#enter').onclick = $('#scroll').onclick = enter;

tabs.forEach(t => {
  const id=t.getAttribute('aria-controls');
  const pane=$('#'+id);
  t.id=id+'-label';
  pane.setAttribute('role','tabpanel');
  pane.setAttribute('aria-labelledby',t.id);
  pane.tabIndex=-1;
  t.addEventListener('click',()=>navigate(id,{focus:false}));
});

function switchTab(direction) {
  const group = $$('#'+state.season+'-tabs button');
  const index = group.indexOf($('#'+state.tab+'-label'));
  const target = group[(index + direction + group.length) % group.length];
  target.click();
  target.focus({preventScroll:true});
}
const modalOpen = () => !!$('dialog[open]') || nav.classList.contains('open');
const editing = el => el.closest('input,textarea,select,[contenteditable]');
window.addEventListener('keydown',e => {
  if (e.ctrlKey||e.altKey||e.metaKey||e.defaultPrevented||$('dialog[open]')) return;
  if (e.key==='Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); return; }
  if (editing(e.target) || modalOpen()) return;
  if (['ArrowLeft','ArrowRight'].includes(e.key)) {
    e.preventDefault();
    const dir=e.key==='ArrowLeft'?-1:1;
    if (!state.tab || e.target.closest('.seasons')) changeSeason(dir===1?'autumn':'spring');
    else if (state.tab==='sp-work' && !e.target.closest('.tabs')) showProject(state.project+dir);
    else switchTab(dir);
  } else if (!state.tab && ['ArrowDown','PageDown'].includes(e.key)) {
    e.preventDefault(); enter();
  } else if (state.tab && e.key==='Escape') navigate('');
});

// Gallery and miniatures
projects.forEach((project,index)=>{
  const dot=document.createElement('button');
  dot.setAttribute('aria-label','查看'+project.name);
  dot.title=project.name;
  dot.onclick=()=>showProject(index);
  $('#dots').append(dot);
  const item=document.createElement('li');
  const entry=document.createElement('button');
  entry.dataset.go=index+1;
  const number=document.createElement('em');
  number.textContent=twoDigits(index+1);
  entry.append(number,project.name);
  item.append(entry);
  $('#catalog ol').append(item);
});
function renderProject(i) {
  const project=projects[i];
  $('#project-id').textContent=twoDigits(i+1)+' / '+twoDigits(projects.length)+'　·　'+project.en;
  $('#project-title').textContent=project.name;
  $('#project-desc').textContent=project.desc;
  $('#tech').replaceChildren(...project.stack.map(tech=>{
    const tag=document.createElement('span');
    tag.textContent=tech;
    return tag;
  }));
  $('#visit').href=project.url;
  $('#visit span').textContent=i===5?'打开系统':'打开项目';
  $('#demo-tip').textContent=project.hint;
  $$('.demo').forEach((demo,j)=>demo.hidden=i!==j);
  ['#dots button','#catalog li button'].forEach(selector=> {
    $$(selector).forEach((el,j)=>{
      if (i===j) el.setAttribute('aria-current','true');
      else el.removeAttribute('aria-current');
    });
  });
}
$('#prev').onclick=()=>showProject(state.project-1);
$('#next').onclick=()=>showProject(state.project+1);
$('#directory').onclick=()=>{
  catalog.showModal();
  $('#catalog li [aria-current]').focus();
};
catalog.addEventListener('click',e=>{
  const rect=catalog.getBoundingClientRect();
  if (e.target===catalog && (e.clientY<rect.top || e.clientY>rect.bottom || e.clientX<rect.left || e.clientX>rect.right)) catalog.close();
});
$$('dialog').forEach(dialog=>{
  dialog.querySelector('.close').onclick=()=>dialog.close();
});

function updateList() {
  const count=$$('.tasks input:checked').length;
  $('.tasks progress').value=count;
  $('#completed').textContent=count+' / 3';
}
$('.tasks').onchange=updateList;
updateList();

function markdown() {
  // Construct only text and fixed elements, never execute input as HTML.
  const lines=$('.notebook textarea').value.split('\n');
  $('#result').replaceChildren(...lines.map(line=>{
    const title=line.startsWith('# ');
    const el=document.createElement(title?'h3':'div');
    const parts=(title?line.slice(2):line).split(/(\*\*.+?\*\*)/g);
    for (const part of parts) {
      if (part.startsWith('**') && part.length>4 && part.endsWith('**')) {
        const bold=document.createElement('b');
        bold.textContent=part.slice(2,-2);
        el.append(bold);
      } else el.append(part);
    }
    if (!line) el.append(document.createElement('br'));
    return el;
  }));
}
$('.notebook textarea').oninput=markdown;
markdown();

let remaining=1500;
function drawClock() {
  $('.timer strong').textContent=twoDigits(Math.floor(remaining/60))+':'+twoDigits(remaining%60);
}
function pauseClock() {
  clearInterval(clockHandle);
  clockHandle=null;
  $('#start').textContent=remaining<1500 && remaining>0?'继续':'开始';
}
$('#start').onclick=()=>{
  if (clockHandle) return pauseClock();
  if (!remaining) remaining=1500;
  drawClock();
  const end=Date.now()+remaining*1000;
  $('#start').textContent='暂停';
  clockHandle=setInterval(()=>{
    remaining=Math.max(0,Math.ceil((end-Date.now())/1000));
    drawClock();
    if (!remaining) {pauseClock();feedback('专注结束，休息一会儿吧。');}
  },250);
};
$('#reset').onclick=()=>{remaining=1500;pauseClock();drawClock();};

function choices(selector,action) {
  const buttons=$$(selector);
  buttons.forEach((element,index)=>{
    element.onclick=()=>{
      buttons.forEach(btn=>btn.setAttribute('aria-pressed',btn===element));
      action(index,element.textContent);
    };
  });
  buttons[0].onclick();
}
choices('.weather button',(i,city)=>{
  $('.weather strong').textContent=[22,26,19][i]+'°C';
  $('.weather p').textContent=city+'　晴　'+['15° – 24°','17° – 28°','13° – 21°'][i];
});
choices('.notices button',(i,type)=>{
  $$('.notices p').forEach(p=>p.hidden=i!==0 && !p.textContent.startsWith(type));
});
$('.repaint input').oninput=e=>$('.repaint').style.setProperty('--compare',e.target.value+'%');
choices('#process button',i=>{
  $('#note').textContent=[
    '先确认谁会用，想解决什么问题，再划清这次要做的范围。',
    '把需求拆成小任务，借助 Codex 做出可以运行的第一版。',
    '逐段读代码，调整结构，给容易出错的地方补上测试。',
    '部署后再走一遍实际流程，确认可用，继续迭代。'
  ][i];
  reveal($('#note'),0,7);
});

async function copy(text,success) {
  try {await navigator.clipboard.writeText(text);}
  catch {
    const field=document.createElement('textarea');
    field.value=text;
    field.style.cssText='position:fixed;inset:0;opacity:0';
    const previous=document.activeElement;
    document.body.append(field);
    field.select();
    let ok=false;
    try {ok=document.execCommand('copy');} catch {}
    field.remove();
    previous?.focus({preventScroll:true});
    if (!ok) { window.prompt('请手动复制',text);return; }
  }
  feedback(success);
}
$('#copy').onclick=()=>copy($('.email').textContent.trim(),'邮箱已复制');
$('#share-project').onclick=()=>copy(new URL('?proj='+(state.project+1),location.href).href,'作品链接已复制');

// Spring/autumn scrubbing. The real range input supports arrows and assistive technology.
const slider=$('#compare-view input');
$('#compare').onclick=()=>{
  root.classList.add('comparing');
  setPair(!!state.tab);
  comparison.showModal();
  slider.focus();
};
slider.oninput=()=>{
  root.style.setProperty('--split',slider.value+'%');
  slider.setAttribute('aria-valuetext','春 '+slider.value+'%，秋 '+(100-Number(slider.value))+'%');
};
slider.oninput();
comparison.addEventListener('close',()=>{
  root.classList.remove('comparing');
  $('#compare').focus({preventScroll:true});
});


// Change the source pair, keeping the comparison split at the same position.
function setPair(inner) {
  const images=$$('.duo img');
  images.forEach((img,i)=>{
    img.src='assets/'+(i?'autumn':'spring')+(inner?'-page.jpg':'-hero.jpg');
    reveal(img,0,0);
  });
  $('#pair').textContent=inner?'切换到封面花叶':'切换到内页风景';
  $('#pair').onclick=()=>setPair(!inner);
}

const motion=(()=>{
  const moon=$('#moon'),dial=$('.dial input'),scene=$('#scene');
  const passage=$('#passage'),[hero,inner]= $$('#passage img');
  const {clamp}=atelier;
  const index=season=>Number(season==='autumn');
  const bend=t=>t*t*(3-2*t);
  const ease=t=>1-Math.pow(1-t,3);
  const lerp=(a,b,f)=>a+(b-a)*f;
  const effects=new Map();
  function stop(key) {
    cancelAnimationFrame(effects.get(key));
    effects.delete(key);
  }
  function play(key,ms,paint,after) {
    stop(key);
    if(reduced.matches) {paint(1);after?.();return;}
    const start=performance.now();
    const tick=now=>{
      const t=clamp((now-start)/ms);
      paint(t);
      if(t===1){effects.delete(key);after?.();}
      else effects.set(key,requestAnimationFrame(tick));
    };
    tick(start);
  }
  let amount=0,origin,activeDrag,hold,held=false,skipClick=false;
  function progress(n,preview=false){
    amount=clamp(n);
    const pct=Math.round(amount*100);
    dial.value=pct;
    dial.setAttribute('aria-valuetext','春 '+(100-pct)+'%，秋 '+pct+'%');
    $('.dial').style.setProperty('--mix',pct+'%');
    if(!state.tab && preview) {
      moon.classList.add('mixing');
      atelier.mix(amount,origin);
    } else moon.classList.remove('mixing');
  }
  function settle(season,instant) {
    const from=amount,to=index(season);
    stop('season');
    if(instant||Math.abs(from-to)<.004||state.tab||reduced.matches){
      progress(to);
      origin=null;
      return;
    }
    play('season',340+Math.abs(to-from)*690,t=>{
      progress(lerp(from,to,bend(t)),true);
    },()=>{progress(to);origin=null;});
  }
  function commit(value){
    const season=value>=.5?'autumn':'spring';
    if (season===state.season)settle(season);
    else changeSeason(season);
  }
  let lastNote=-1;
  function preview(value,y){
    stop('season');
    origin={type:'drag',y:clamp(y)};
    progress(value,true);
    const note=Math.floor(amount*6);
    if(note!==lastNote) {lastNote=note;ambience.accent(amount);}
  }
  let tuning=false;
  dial.addEventListener('pointerdown',()=>{tuning=true;stop('season');});
  dial.addEventListener('input',()=>{
    if(tuning) preview(+dial.value/100,.5);
    else commit(+dial.value>=50?1:0);
  });
  function releaseDial() {
    if(!tuning)return;
    tuning=false;
    commit(amount);
  }
  dial.addEventListener('change',releaseDial);
  window.addEventListener('pointerup',releaseDial);
  dial.addEventListener('pointercancel',()=>{tuning=false;settle(state.season);});
  dial.addEventListener('keydown',e=>{
    if(['ArrowLeft','ArrowRight','Home','End','ArrowUp','ArrowDown'].includes(e.key)){
      e.preventDefault();
      commit(['ArrowRight','ArrowUp','End'].includes(e.key)?1:0);
    }
  });
  moon.addEventListener('click', e=>{
    if((skipClick && e.detail) || held){skipClick=false;return;}
    const r=moon.getBoundingClientRect();
    origin={type:'tap',x:e.detail?clamp((e.clientX-r.left)/r.width):.5,y:e.detail?clamp((e.clientY-r.top)/r.height):.5,reverse:!!index(state.season)};
    gust(r.left+r.width*origin.x,r.top+r.height*origin.y,12);
    changeSeason(other(state.season));
  });
  moon.oncontextmenu=e=>e.preventDefault();

  // Expand the same crop from the circle to the screen. The second exposure
  // dissolves to the inner photo, then rolls back to reveal the text.
  let opening=0, geometry;
  function setup(season) {
    const i=index(season), img=i?$('#maples'):$('#blossoms');
    if(!img.naturalWidth)return false;
    const r=moon.getBoundingClientRect();
    if(!r.width)return false;
    const vw=innerWidth,vh=innerHeight;
    const scale=i?1.065:1.285;
    const ratio=img.naturalWidth/img.naturalHeight;
    const full=Math.max(vh,vw/ratio);
    geometry={vw,vh,cx:r.left+r.width/2,cy:r.top+r.height/2,r:r.width/2,
      start:r.width*scale,
      sx:r.left+r.width*((1-ratio)*(i?.59:.67)*scale+(1-scale)*.5),
      sy:r.top+r.height*(1-scale)*(i?.5:.05),
      ex:(vw-full*ratio)*.5,ey:(vh-full)*.48,full};
    hero.src=img.src;
    inner.src=$$('.scene-img')[i].src;
    hero.style.width=full*ratio+'px';
    hero.style.height=full+'px';
    hero.style.filter='saturate(.77) contrast(.93)';
    inner.style.cssText='width:100%;height:100%;object-fit:cover;filter:saturate(.73)';
    return true;
  }
  function through(v,peek=false) {
    const g=geometry;
    if(!g)return;
    passage.hidden=false;
    opening=v;
    const t=clamp(v*2);
    const zoom=lerp(g.start/g.full,1,t);
    let x=lerp(g.sx,g.ex,t),y=lerp(g.sy,g.ey,t);
    const cx=lerp(g.cx,g.vw*.5,t),cy=lerp(g.cy,g.vh*.5,t);
    const radius=lerp(g.r,Math.hypot(g.vw,g.vh)*.506,t);
    const left=Math.max(0,cx-radius), top=Math.max(0,cy-radius);
    const right=Math.min(g.vw,cx+radius),bottom=Math.min(g.vh,cy+radius);
    const w=parseFloat(hero.style.width);
    const coverScale=Math.max(zoom,(right-left)/w,(bottom-top)/g.full);
    x=clamp(x,right-w*coverScale,left);
    y=clamp(y,bottom-g.full*coverScale,top);
    hero.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+coverScale+')';
    inner.style.opacity=peek?0:bend(clamp((v-.31)/.33));
    if(v<=.5) {

      passage.style.clipPath='circle('+radius+'px at '+cx+'px '+cy+'px)';
      passage.style.opacity=1;
    } else {
      const f=bend((v-.5)*2);
      passage.style.clipPath='inset(0 0 0 '+(f*100)+'%)';
      passage.style.opacity=1-clamp((f-.73)/.27);
      inner.style.transform='scale('+(1+.09*(1-f))+') translateX('+(f*4)+'%)';
    }
  }
  function hidePassage(){
    stop('door');
    passage.hidden=true;
    inner.style.transform='';
    geometry=null;
    opening=0;
    held=false;
  }
  function returnGate(){
    const at=opening;
    play('door',440,t=>through(at*(1-ease(t)),true),hidePassage);
  }
  function openGate(){
    const at=opening;
    play('door',1200-at*1000,t=>through(lerp(at,1,t)),hidePassage);
  }
  // Inner tabs get a travelling rule and an actual change of view inside the photo.
  const views=[
    [[.49,.44,1.02],[.06,.18,1.42],[.87,.95,1.23],[.5,.4,1]],
    [[.73,.48,1.03],[.35,.45,1.32],[.99,.83,1.23],[.16,.64,1.18]]
  ];
  let oldFrame,oldDemo;
  function placeRule(){
    const current=$('.tabs [aria-selected="true"]');
    if(!current)return;
    const parent=current.parentElement;
    let rule=parent.querySelector('.active-line');
    if(!rule){
      rule=document.createElement('i');
      rule.className='active-line';
      rule.setAttribute('aria-hidden','true');
      parent.append(rule);
    }
    rule.style.width=current.offsetWidth+'px';
    rule.style.left=0;
    rule.style.transform='translateX('+current.offsetLeft+'px)';
  }
  addEventListener('resize',placeRule);
  function turn(next,direction) {
    const i=index(next.season);
    const no=panes.findIndex(p=>p.id===next.tab)%4;
    const [x,y,z]=views[i][no];
    scene.style.setProperty('--fx',x*100+'%');
    scene.style.setProperty('--fy',y*100+'%');
    scene.style.setProperty('--zoom',z);
    const upcoming=$$('#'+next.season+'-tabs button')[(no+1)%4];
    $('#following').textContent='下一页　'+upcoming.textContent;
    scene.setAttribute('aria-label','下一页，'+upcoming.textContent);
    scene.onclick=()=>switchTab(1);
    scene.querySelectorAll('.slat').forEach(s=>s.remove());
    if(oldFrame && scene.offsetWidth && !reduced.matches) {
      for(let k=0;k<4;k++){
        const slat=document.createElement('div');
        slat.className='slat';
        const photo=oldFrame.cloneNode(true);
        slat.append(photo);
        const a=25*k,b=75-25*k;
        const edge=(direction>0?'inset(0 '+b+'% 0 '+(a+25)+'%)':'inset(0 '+(b+25)+'% 0 '+a+'%)');
        slat.style.clipPath='inset(0 '+b+'% 0 '+a+'%)';
        scene.append(slat);
        const animation=slat.animate([{clipPath:slat.style.clipPath},{clipPath:edge}],{duration:570,delay:direction>0?k*62:(3-k)*62,fill:'both',easing:'cubic-bezier(.5,0,.18,1)'});
        animation.onfinish=()=>slat.remove();
      }
    }
    oldFrame=null;
    placeRule();
  }
  function prepare(before,next){
    if (!before)return;
    if(before.tab!==next.tab || before.season!==next.season) {
      clearTimeout(hold);
      if(!before.tab && next.tab && !reduced.matches && !geometry)setup(before.season);
      if(before.tab && next.tab && before.tab!=='sp-work' && !reduced.matches){
        const photo=$$('.scene-img')[index(before.season)];
        const style=getComputedStyle(photo);
        oldFrame=new Image();
        oldFrame.src=photo.src;
        for(const prop of ['objectPosition','transform','transformOrigin','filter'])oldFrame.style[prop]=style[prop];
      }
    }
    if(before.tab==='sp-work'&&next.tab==='sp-work'&&before.project!==next.project&&!reduced.matches) {
      const node=$$('.demo')[before.project];
      oldDemo=node.cloneNode(true);
      oldDemo.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
      oldDemo.inert=true;
      oldDemo.setAttribute('aria-hidden','true');
      oldDemo.classList.remove('demo');
      oldDemo.classList.add('departing');
    }
  }
  function finish(before,next) {
    const changed=before?.season!==next.season;
    if(changed || before?.tab!==next.tab){
      settle(next.season,!before || !!before.tab || !!next.tab);
      if(!next.tab){
        if(opening>0 && !held)hidePassage();
        atelier.write(index(next.season),reduced.matches);
        moon.setAttribute('aria-label',(next.season==='spring'?'春日白花':'秋日枫叶')+'。轻点换季，左右拖动预览，长按看原图');
        reveal($('.verse'),0,-16,160);
        reveal($('.eyebrow'),0,10,275);
        reveal($('#enter'),0,12,345);
        if(before?.tab)animate($('.window'),[{clipPath:'circle(0% at 50% 50%)'},{clipPath:'circle(80% at 50% 50%)'}],900);
        if(!before)animate($('.window'),[{opacity:.36,clipPath:'circle(9% at 50% 50%)'},{opacity:1,clipPath:'circle(59% at 50% 50%)'}],1280);
      } else {
        const dir=before?.tab && panes.findIndex(p=>p.id===before.tab)>panes.findIndex(p=>p.id===next.tab)?-1:1;
        const entering=geometry && !before?.tab;
        if(entering)openGate();
        const start=entering?590:30;
        turn(next,dir);
        if(next.tab!=='sp-work'){
          $$('#'+next.tab+' > *').forEach((el,i)=>reveal(el,dir*15,12,start+i*63));
        }else {
          reveal($('.project-info'),0,14,start);
          reveal($('#demos'),22,0,start+120);
        }
      }
    }
    if(next.tab==='sp-work'){
      $$('#dots button').forEach((button,i)=>{button.textContent=twoDigits(i+1);});
      if(before?.tab==='sp-work'&&before.project!==next.project) flipProject(before.project,next.project);
    }
  }
  function flipProject(old,n) {
    if(reduced.matches)return;
    const dir=(n-old+projects.length)%projects.length<=3?1:-1;
    const area=$('#demo-area');
    area.querySelectorAll('.departing').forEach(el=>el.remove());
    if(oldDemo){
      const outgoing=oldDemo;
      oldDemo=null;
      area.append(outgoing);
      const leave=outgoing.animate([{transform:'none',opacity:1},{transform:'translateX('+(-dir*90)+'%) rotateY('+(-dir*42)+'deg)',opacity:0}],{duration:490,fill:'both',easing:'cubic-bezier(.3,0,.2,1)'});
      leave.onfinish=()=>outgoing.remove();
    }
    animate($$('.demo')[n],[{opacity:0,transform:'translateX('+dir*75+'%) rotateY('+dir*28+'deg)'},{opacity:1,transform:'none'}],640,50);
    $$('#project-name > *, #tech').forEach((el,i)=>reveal(el,25*dir,0,i*55));
  }
  $$('#dots button').forEach((button,i)=>{
    const label=()=>$('#dots').dataset.label=projects[i].name;
    const clear=()=>$('#dots').dataset.label='';
    button.onpointerenter=e=>{if(e.pointerType!=='touch')label();};
    button.onpointerleave=clear;
    button.onfocus=label;
    button.onblur=clear;
  });
  catalog.addEventListener('toggle',()=>{
    if(catalog.open)$$('#catalog li').forEach((li,i)=>reveal(li,0,14,i*35));
  });
  document.querySelectorAll('details').forEach(el=>el.addEventListener('toggle',()=>{
    if(el.open)reveal(el.querySelector('p'),0,-12);
  }));
  // A single pointer drives the dial, the aperture or a sheet. Interactive examples
  // keep all their native gestures, including text selection and slider dragging.
  function cancelPress() { clearTimeout(hold);hold=0; }
  function endPeek() {
    if(held) {held=false;returnGate();}
  }
  function startPress(e) {
    if(!e.target.closest('.moon'))return;
    hold=setTimeout(()=>{
      if(!activeDrag || activeDrag.axis || state.tab || !setup(state.season))return;
      held=true;
      skipClick=true;
      activeDrag.axis='look';
      play('door',670,x=>through(bend(x)*.50,true));
    },410);
  }
  function restoreSheet(el) {
    if (!el)return;
    const transform=el.style.transform;
    el.style.transform='';
    el.style.opacity='';
    if(!reduced.matches && transform) el.animate([{transform},{transform:'none'}],{duration:410,easing:'cubic-bezier(.18,.8,.14,1)'});
    el.classList.remove('caught');
  }
  let blockedUntil=0;
  document.addEventListener('pointerdown',e=>{
    if(!e.isPrimary) { cancelPress();return; }
    skipClick=false;
    if (e.button!==0 || modalOpen() || !e.target.closest('main') || editing(e.target))return;
    if(e.target.closest('a,button:not(#moon):not(#scene):not(#copy-ink),summary,label'))return;
    const sheet=state.tab==='sp-work'?$('#demos'):state.tab?$('#'+state.tab):null;
    if(sheet && e.pointerType==='mouse' && !e.target.closest('#demos,#scene,.paging'))return;
    if(geometry)hidePassage();
    activeDrag={startX:e.clientX,startY:e.clientY,prevX:e.clientX,time:e.timeStamp,v:0,axis:null,
      tab:state.tab,season:state.season,el:e.target,scroll:pages.scrollTop,id:e.pointerId,sheet};
    startPress(e);
  });
  document.addEventListener('pointermove',e=>{
    const d=activeDrag;
    if(!d||d.id!==e.pointerId||held||state.tab!==d.tab)return;
    const dx=e.clientX-d.startX,dy=e.clientY-d.startY;
    if(!d.axis) {
      if(Math.hypot(dx,dy)<9)return;
      cancelPress();
      if(Math.abs(dx)>Math.abs(dy)*1.17)d.axis='x';
      else if(Math.abs(dy)>Math.abs(dx)*1.17)d.axis='y';
      if(!d.axis)return;
      if(d.axis==='x' || !state.tab){
        d.el.setPointerCapture?.(d.id);
        skipClick=true;
      }
      if(d.axis==='y' && !state.tab && !reduced.matches)setup(state.season);
      if(d.axis==='x' && !state.tab)stop('season');
    }
    const speed=(e.clientX-d.prevX)/Math.max(5,e.timeStamp-d.time);
    d.v=d.v*.4+speed*.6;
    d.prevX=e.clientX;d.time=e.timeStamp;
    if(d.axis==='x' && !state.tab) {
      const distance=Math.min(innerWidth*.52,moon.clientWidth*.78);
      const pct=clamp(Math.abs(dx)/distance);
      preview(index(d.season)?1-pct:pct,(e.clientY-moon.getBoundingClientRect().top)/moon.clientHeight);
      if(!reduced.matches) $('.signature').style.translate=clamp(dx*.066,-18,18)+'px 0';
      if(Math.abs(dx-(d.flowerX||0))>52){gust(e.clientX,e.clientY,2,clamp(speed,-2,2));d.flowerX=dx;}
    } else if(d.axis==='x' && d.sheet && !reduced.matches) {
      const s=clamp(dx/innerWidth,-1,1);
      d.sheet.classList.add('caught');
      d.sheet.style.transform='perspective(1100px) translateX('+(clamp(dx*.44,-150,150))+'px) rotateY('+s*26+'deg) rotateZ('+s*3+'deg)';
      d.sheet.style.opacity=1-Math.abs(s)*.45;
    } else if(d.axis==='y'&&!state.tab && geometry) {
      through(.44*clamp(-dy/Math.max(135,innerHeight*.43)));
    }
  },{passive:true});
  // A committed horizontal page turn must not start a native fling.
  pages.addEventListener('touchmove',e=>{
    if(e.cancelable && activeDrag?.axis==='x' && e.touches.length===1)e.preventDefault();
  },{passive:false});
  function endDrag(e) {
    const d=activeDrag;
    if(!d||d.id!==e.pointerId)return;
    activeDrag=null;
    cancelPress();
    $('.signature').style.translate='';
    if(d.sheet)restoreSheet(d.sheet);
    if(d.axis==='look'){endPeek();return;}
    if(e.type==='pointercancel' || d.tab!==state.tab || d.season!==state.season) {
      if(d.axis==='x'&&!state.tab)settle(state.season);
      if(d.axis==='y' && !state.tab && geometry) returnGate();
      return;
    }
    const dx=e.clientX-d.startX,dy=e.clientY-d.startY;
    const quick=Math.abs(d.v)>.38 && e.timeStamp-d.time<100 && d.v*dx>0;
    if(d.axis==='x'){
      const flick=Math.abs(dx)>34 && quick;
      if(!state.tab) {
        const travel=Math.abs(amount-index(d.season));
        const advance=flick || (travel>=.38 && !(d.v*dx<0&&Math.abs(d.v)>.32));
        commit(advance?1-index(d.season):index(d.season));
      } else if(flick||Math.abs(dx)>Math.min(innerWidth*.14,90)){
        blockedUntil=performance.now()+280;
        if(state.tab==='sp-work')showProject(state.project+(dx<0?1:-1));
        else switchTab(dx<0?1:-1);
      }
    }else if(d.axis==='y'&&!state.tab) {
      if(dy < -Math.min(innerHeight*.12,82))enter();
      else if(geometry)returnGate();
    }
  }
  window.addEventListener('pointerup',endDrag);
  window.addEventListener('pointercancel',endDrag);
  window.addEventListener('click',e=>{
    if(e.detail && ((performance.now()<blockedUntil&&e.target.closest('#scene')) || (skipClick&&e.target.closest('#copy-ink'))))e.stopImmediatePropagation();
  },true);
  let touch;
  document.addEventListener('touchstart',e=>{
    touch=null;
    if(!state.tab||e.touches.length!==1||modalOpen()||pages.scrollTop>0||editing(e.target)||!e.target.closest('#pages'))return;
    touch=e.touches[0];
  },{passive:true});
  document.addEventListener('touchend',e=>{
    if(!touch||!state.tab||modalOpen())return;
    const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;
    touch=null;
    if(dy>85 && dy>Math.abs(dx)*1.5 && pages.scrollTop<=0)navigate('');
  },{passive:true});
  addEventListener('blur',()=>{
    cancelPress();
    if(activeDrag?.sheet) restoreSheet(activeDrag.sheet);
    activeDrag=null;
    if(!state.tab && geometry)hidePassage();
    settle(state.season,true);
  });
  let wheel=0,last=0,rest,lock=0;
  window.addEventListener('wheel',e=>{
    const now=performance.now();
    if (modalOpen()||e.ctrlKey||editing(e.target)||activeDrag||now<lock)return;
    const horizontal=Math.abs(e.deltaX)>Math.abs(e.deltaY)*1.45;
    const delta=(horizontal?e.deltaX:e.deltaY)*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);
    if(now-last>180||Math.sign(wheel)!==Math.sign(delta))wheel=0;
    last=now;
    wheel+=delta;
    if(horizontal) {
      if(Math.abs(wheel)>64){
        const dir=wheel>0?1:-1;
        if(!state.tab)changeSeason(other(state.season));
        else if(state.tab==='sp-work')showProject(state.project+dir);
        else switchTab(dir);
        lock=now+650;wheel=0;
      }
      return;
    }
    if(!state.tab && delta>0) {
      clearTimeout(rest);
      if(wheel>66) {wheel=0;lock=now+480;enter();}
      else if(!reduced.matches) {
        stop('door');
        if(!geometry)setup(state.season);
        through(clamp(wheel/66)*.19);
        rest=setTimeout(()=>{if(!state.tab && geometry&&!held)returnGate();},220);
      }
    } else if(state.tab && delta<0 && pages.scrollTop<=0 && wheel< -92) {
      wheel=0;lock=now+420;navigate('');
    } else if(pages.scrollTop>0)wheel=0;
  },{passive:true});

  const wind=$('#wind'),air=wind.getContext('2d');
  let drift=[],gustFrame,prev=0;
  const maple=new Path2D('M0 -12 L2 -5 6 -8 5 -2 10 -4 8 1 12 2 3 6 4 8 0 6 -1 12 -1 6 -5 8 -4 5 -12 2 -8 0 -10 -5 -5 -3 -6 -8 -2 -5Z');
  const petal=new Path2D('M0 10 C-4 6 -10 -6 -3 -9 Q-1 -10 0 -7 Q5 -11 6 -5 Q7 2 0 10Z');
  function gust(x,y,count,v=0) {
    if(reduced.matches || state.tab)return;
    if(wind.width!==innerWidth || wind.height!==innerHeight) {
      wind.width=innerWidth;wind.height=innerHeight;
    }
    for(let j=0;j<count;j++){
      const angle=Math.random()*Math.PI*2, speed=Math.random()*110+35;
      drift.push({x,y,vx:Math.cos(angle)*speed+v*55,vy:Math.sin(angle)*speed-60,
        tilt:angle,phase:Math.random()*6.28,size:.35+Math.random()*.6,
        age:0,life:1.7+Math.random()*1.8,fall:index(state.season)});
    }
    if(drift.length>64)drift.splice(0,drift.length-64);
    if(!gustFrame){prev=performance.now();gustFrame=requestAnimationFrame(fly);}
  }
  function fly(now){
    const dt=Math.min(.055,(now-prev)/1000);prev=now;
    air.clearRect(0,0,wind.width,wind.height);
    if(state.tab||reduced.matches||document.hidden)drift=[];
    drift=drift.filter(d=>{
      d.age+=dt;
      if(d.age>d.life||d.y>innerHeight+22)return false;
      const phase=d.phase+d.age*3;
      d.vx+=(Math.cos(phase)*107-d.vx*1.75)*dt;
      d.vy+=(146-d.vy*1.63)*dt;
      d.x+=dt*d.vx;d.y+=dt*d.vy;d.tilt+=dt*(1.25+Math.sin(phase));
      air.save();air.translate(d.x,d.y);air.rotate(d.tilt);air.scale(d.size,d.size*Math.cos(phase*.76));
      air.globalAlpha=.86*clamp((d.life-d.age)*1.13);
      air.fillStyle=d.fall?(Math.cos(phase)<0?'#a33d21':'#c06230'):'#fffef3';
      air.strokeStyle=d.fall?'#81331d70':'#a8a28caa';
      air.lineWidth=.85;
      const shape=d.fall?maple:petal;
      air.fill(shape);air.stroke(shape);
      air.beginPath();air.moveTo(0,8);air.lineTo(0,-4);air.stroke();
      air.restore();
      return true;
    });
    gustFrame=drift.length?requestAnimationFrame(fly):0;
  }
  let lastDust=0,skyFrame;
  cover.addEventListener('pointermove',e=>{
    if(reduced.matches || e.pointerType!=='mouse' || activeDrag)return;
    const x=e.clientX/innerWidth-.5,y=e.clientY/innerHeight-.5;
    cancelAnimationFrame(skyFrame);
    skyFrame=requestAnimationFrame(()=>{
      moon.style.setProperty('--px',-x*18+'px');
      moon.style.setProperty('--py',-y*15+'px');
      const shadow=$('#shade');
      shadow.style.setProperty('--sx',x*20+'px');
      shadow.style.setProperty('--sy',y*18+'px');
    });
    if(e.target.closest('#moon') && Math.hypot(e.movementX,e.movementY)>8 && e.timeStamp-lastDust>185){
      lastDust=e.timeStamp;gust(e.clientX,e.clientY,1,clamp(e.movementX*.04,-2,2));
    }
  });
  cover.addEventListener('pointerleave',()=>{
    moon.style.removeProperty('--px');moon.style.removeProperty('--py');
  });
  cover.addEventListener('click',e=>{
    if(!skipClick && !e.target.closest('button') && !state.tab){
      gust(e.clientX,e.clientY,6);ambience.accent(e.clientX/innerWidth);
    }
  });

  return {prepare,finish};
})();

$('#audio').onclick=async()=>{
  const btn=$('#audio');
  try {
    const on=await ambience.toggle();
    btn.setAttribute('aria-pressed',on);
    btn.title=on?'关闭环境音乐':'开启环境音乐';
    btn.setAttribute('aria-label',btn.title);
    feedback(on ? (state.tab ? '已开启环境音乐' : '已开启环境音乐，拖动圆窗听琴音') : '已关闭环境音乐');
  } catch {feedback('此浏览器暂时无法播放环境音乐');}
};
render(readRoute());
