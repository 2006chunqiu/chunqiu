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
    stack:['DeepSeek','图像模型','浏览器端'], url:'https://2006chunqiu.github.io/repaint/', hint:'拖动查看春秋示意图'
  }
];
const chapters = {
  spring: { label:'卷一', title:'春日生长', intro:'我是春秋，在设计与代码之间，边学边做。', entry:'走进春天', first:'sp-about', icon:'blossom' },
  autumn: { label:'卷二', title:'秋日沉淀', intro:'回看这一年的收获，也期待你的来信。', entry:'走进秋天', first:'au-gpa', icon:'maple' }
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
  state = next;
  const {tab,season,project} = next;
  const chapter = chapters[season];
  const changedPage = before?.tab !== tab || before?.season !== season;
  if (tab) selected[season] = tab;
  root.dataset.season = season;
  root.dataset.view = tab ? 'pages' : 'cover';
  root.toggleAttribute('data-project',tab==='sp-work');
  $('meta[name=theme-color]').content = season === 'spring' ? '#faf5e9' : '#fff2db';
  $('#chapter').textContent = chapter.label;
  $('#title').textContent = chapter.title;
  $('#english').textContent = season;
  $('.eyebrow use').setAttribute('href','#'+chapter.icon);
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
      const delta = panes.findIndex(p=>p.id===tab) - panes.findIndex(p=>p.id===before?.tab);
      reveal($('#'+tab),before?.tab ? Math.sign(delta)*26 : 0,before?.tab ? 0 : 22);
      if (tab === 'au-gpa') playGrade();
      if (focus) $('#'+tab).focus({preventScroll:true});
    } else {
      $$('.hero-copy > *').forEach((el,i) => reveal(el,0,12,i*55));
      if (focus) $('#title').focus({preventScroll:true});
    }
    if (before && before.season !== season) ambience.accent();
    if (before && !before.tab && tab) {
      if (season === 'spring') {
        rings(innerWidth*.61,innerHeight*.78);
        animate($('.current'), [
          {opacity:0,transform:'translate(-16%,100%)'},
          {opacity:.85,offset:.35},
          {opacity:0,transform:'translate(0,-75%)'}
        ],1150);
      } else scatter();
    }
  }
  if (tab === 'sp-work') {
    renderProject(project);
    if (!changedPage) {
      const direction = (project - before.project + projects.length) % projects.length === 1 ? 1 : -1;
      reveal($('#project-name'),direction*16,0);
      reveal($('#demo-area'),direction*25,0);
    }
  }
  if (tab !== 'sp-work' || project !== 3) pauseClock();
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

let lastWheel=0, sum=0;
window.addEventListener('wheel',e=>{
  if (modalOpen() || e.ctrlKey || editing(e.target) || Math.abs(e.deltaX)>Math.abs(e.deltaY)) return;
  const now=performance.now();
  if (now-lastWheel>200) sum=0;
  lastWheel=now;
  if (state.tab && (pages.scrollTop>1 || e.deltaY>=0)) {sum=0;return;}
  sum+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);
  if (!state.tab && sum>45) {sum=0;enter();}
  else if (state.tab && sum < -85) {sum=0;navigate('');}
},{passive:true});

let gesture;
window.addEventListener('touchstart',e => {
  gesture=null;
  if (modalOpen() || e.touches.length!==1 || editing(e.target) || e.target.closest('header,footer,dialog')) return;
  gesture={x:e.touches[0].clientX,y:e.touches[0].clientY,scroll:pages.scrollTop};
},{passive:true});
window.addEventListener('touchend',e => {
  if (!gesture || modalOpen()) return;
  const {x,y,scroll}=gesture;
  gesture=null;
  const dx=e.changedTouches[0].clientX-x;
  const dy=e.changedTouches[0].clientY-y;
  if (Math.abs(dx)>58 && Math.abs(dx)>Math.abs(dy)*1.45) {
    if (!state.tab) changeSeason(other(state.season));
    else if (state.tab==='sp-work') showProject(state.project+(dx<0?1:-1));
    else switchTab(dx<0?1:-1);
  } else if (Math.abs(dy)>Math.abs(dx)*1.4) {
    if (!state.tab && dy< -58) enter();
    else if (state.tab && !scroll && pages.scrollTop<=0 && dy>85) navigate('');
  }
},{passive:true});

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

function rings(x,y) {
  if (reduced.matches) return;
  for(let i=0;i<3;i++){
    const ring=document.createElement('span');
    ring.className='ripple';
    ring.style.cssText='left:'+x+'px;top:'+y+'px;animation-delay:'+i*.22+'s;animation-fill-mode:both';
    $('#air').append(ring);
    setTimeout(()=>ring.remove(),2600);
  }
}
function leaf() {
  const el=document.createElement('b');
  const inner=document.createElement('i');
  const size=9+Math.random()*13;
  el.style.cssText='left:'+(15+Math.random()*101)+'%;width:'+size+'px;height:'+size+'px;animation-duration:'+(14+Math.random()*15)+'s;animation-delay:-'+Math.random()*21+'s';
  inner.style.animationDelay=-Math.random()*8+'s';
  el.append(inner);
  $('#air').append(el);
  return el;
}
function scatter() {
  if(reduced.matches) return;
  for(let i=0;i<15;i++){
    const el=leaf();
    el.style.animationDuration=(1.5+Math.random()*1.7)+'s';
    el.style.animationDelay=Math.random()*.5+'s';
    setTimeout(()=>el.remove(),4000);
  }
}
if (!reduced.matches) for (let i=0;i<12;i++) leaf();
cover.addEventListener('click',e=>{
  if (e.target.closest('button,a') || e.clientY<innerHeight*.64) return;
  rings(e.clientX,e.clientY);
  ambience.accent(e.clientX/innerWidth);
});
const art=$('.painting');
cover.addEventListener('pointermove',e=>{
  if (reduced.matches || e.pointerType!=='mouse') return;
  art.style.setProperty('--x',(0.5-e.clientX/innerWidth)*11+'px');
  art.style.setProperty('--y',(0.5-e.clientY/innerHeight)*8+'px');
});
cover.addEventListener('pointerleave',()=>{art.style.removeProperty('--x'); art.style.removeProperty('--y');});
$('#audio').onclick=async()=>{
  const btn=$('#audio');
  try {
    const on=await ambience.toggle();
    btn.setAttribute('aria-pressed',on);
    btn.title=on?'关闭环境音乐':'开启环境音乐';
    btn.setAttribute('aria-label',btn.title);
    feedback(on ? (state.tab ? '已开启环境音乐' : '已开启环境音乐，轻点湖面听琴音') : '已关闭环境音乐');
  } catch {feedback('此浏览器暂时无法播放环境音乐');}
};
render(readRoute());
