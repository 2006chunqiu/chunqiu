'use strict';

// This studio has no upload or permanent storage. Each sheet keeps its own brush history.
(() => {
  const dialog=$('#studio');
  const canvas=$('#hand'),pen=canvas.getContext('2d');
  const guide=$('#guide').getContext('2d');
  const print=$('#postcard'),card=print.getContext('2d');
  const field=$('#inscription');
  const sheets=[[],[]];
  const photos=[$('#blossoms'),$('#maples')];
  const note=$('#studio-note');
  let page=0,trace=true,active,frame,bounds;
  function strokes() {
    const sheet=sheets[page];
    return sheet.slice(sheet.lastIndexOf(null)+1);
  }
  function updateTools(){
    const count=strokes().length;
    $('#undo').disabled=!sheets[page].length;
    $('#clear').disabled=!count;
    note.textContent=count?'字迹已收进花笺，可继续书写或添加落款。':'沿着淡墨写，慢行笔重，快行笔轻。';
  }
  function paintBase() {
    guide.clearRect(0,0,1000,1000);
    guide.globalAlpha=.095;
    if(trace)guide.drawImage(atelier.model(page),64,64,872,872);
    guide.globalAlpha=.24;
    guide.strokeStyle='#a56546';
    guide.setLineDash([10,9]);
    guide.lineWidth=1.6;
    guide.beginPath();
    guide.moveTo(500,0);guide.lineTo(500,1000);guide.moveTo(0,500);guide.lineTo(1000,500);
    guide.moveTo(0,0);guide.lineTo(1000,1000);guide.moveTo(1000,0);guide.lineTo(0,1000);
    guide.stroke();
  }
  function choose(i) {
    page=i;
    active=null;
    dialog.dataset.model=i?'autumn':'spring';
    $$('#models button').forEach((btn,j)=>btn.setAttribute('aria-pressed',i===j));
    paintBase();
    redraw();
    animate($('.copybook'),[{opacity:.3,transform:'translateY(6px)'},{opacity:1,transform:'none'}],360);
  }
  function open(){
    dialog.showModal();
    choose(Number(state.season==='autumn'));
    document.fonts.ready.then(schedule);
  }
  $('#copy-ink').onclick=$('#practice').onclick=open;
  $$('#models button').forEach((btn,i)=>btn.onclick=()=>choose(i));
  $('#model-switch').onclick=e=>{
    trace=!trace;
    e.currentTarget.setAttribute('aria-pressed',trace);
    e.currentTarget.textContent=trace?'隐藏字帖':'显示字帖';
    paintBase();
  };
  $('#undo').onclick=()=>{
    sheets[page].pop();
    redraw();
  };
  $('#clear').onclick=()=>{
    if(strokes().length)sheets[page].push(null);
    redraw();
  };
  // Interpolate the nib size and angle at small intervals. A quick flick leaves a dry edge.
  function stamp(x,y,r,tilt) {
    pen.fillStyle='#211f1c';
    pen.beginPath();
    pen.ellipse(x,y,r*.84,r*1.11,tilt,0,2*Math.PI);
    pen.fill();
  }
  function line(a,b){
    const len=Math.hypot(b.x-a.x,b.y-a.y);
    const steps=Math.max(1,Math.ceil(len/Math.min(4,Math.max(1,b.r*.21))));
    for(let j=1;j<=steps;j++){
      const u=j/steps,r=a.r+(b.r-a.r)*u;
      const x=a.x+(b.x-a.x)*u,y=a.y+(b.y-a.y)*u;
      stamp(x,y,r,a.angle+(b.angle-a.angle)*u);
    }
    if(len>4&&b.r<22) {
      const dx=(a.y-b.y)/len,dy=(b.x-a.x)/len;
      pen.strokeStyle='#302c2488';
      pen.lineWidth=1.3;
      for(const sign of [-1.13,1.23]){
        pen.beginPath();pen.moveTo(a.x+dx*a.r*sign,a.y+dy*a.r*sign);
        pen.lineTo(b.x+dx*b.r*sign,b.y+dy*b.r*sign);pen.stroke();
      }
    }
  }
  function redraw(){
    pen.clearRect(0,0,1000,1000);
    strokes().forEach(stroke=>stroke.forEach((point,i)=>{
      if(!i)stamp(point.x,point.y,point.r,point.angle);
      else line(stroke[i-1],point);
    }));
    updateTools();
    schedule();
  }
  function sample(e){
    const pressure=e.pointerType==='pen'?Math.max(.1,e.pressure):.52;
    return {x:(e.clientX-bounds.left)*1000/bounds.width,y:(e.clientY-bounds.top)*1000/bounds.height,
      t:e.timeStamp,r:8+pressure*23,angle:-.48,pressure};
  }
  canvas.addEventListener('touchmove',e=>{
    if(e.cancelable && active)e.preventDefault();
  },{passive:false});
  canvas.addEventListener('pointerdown',e=>{
    if(active||!e.isPrimary||e.button!==0)return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    bounds=canvas.getBoundingClientRect();
    const p=sample(e);
    active={id:e.pointerId,points:[p]};
    sheets[page].push(active.points);
    stamp(p.x,p.y,p.r,p.angle);
    schedule();
  });
  function extend(e) {
    const p=sample(e);
    const last=active.points.at(-1);
    const dx=p.x-last.x,dy=p.y-last.y,d=Math.hypot(dx,dy);
    if(d<1.4)return;
    const speed=d/Math.max(1,p.t-last.t);
    const target=(9+36/(1+.32*speed))*(.4+1.2*p.pressure);
    const f=1-Math.exp(-d/31);
    p.r=last.r+(target-last.r)*f;
    p.angle=last.angle*.72+(.5*Math.atan2(dy,dx)-.49)*.28;
    line(last,p);
    active.points.push(p);
  }
  canvas.addEventListener('pointermove',e=>{
    if(active?.id!==e.pointerId)return;
    const batch=e.getCoalescedEvents?.();
    if(batch?.length)batch.forEach(extend);
    else extend(e);
    schedule();
  });
  function lift(e){
    if(active?.id!==e.pointerId)return;
    if(e.type==='pointerup')extend(e);
    active=null;
    updateTools();
    schedule();
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,lift);
  dialog.onclose=()=>{active=null;};
  field.addEventListener('input',schedule);
  function schedule(){
    if(!dialog.open || frame)return;
    frame=requestAnimationFrame(()=>{frame=0;renderCard();});
  }
  // Cache photo and paper at export resolution. Updating the live brush only
  // repaints the inscription area, even on a high refresh-rate touch display.
  let background=-1;
  function renderCard(){
    const W=print.width,H=print.height,img=photos[page];
    const paper=page?'#f6efe2':'#f6f5ec';
    if(background!==page){
      card.fillStyle=paper;
      card.fillRect(0,0,W,H);
      card.fillStyle='#292b26';
      card.font='76px Chunqiu, serif';
      card.fillText('春秋',105,140);
      card.font='32px Georgia,serif';
      card.fillText(page?'A U T U M N':'S P R I N G',W-330,130);
      card.save();
      card.beginPath();card.arc(720,775,532,0,2*Math.PI);card.clip();
      if(img.naturalWidth) {
        const height=page?1110:1366;
        const width=img.naturalWidth/img.naturalHeight*height;
        card.drawImage(img,720-width*(page?.53:.56),page?220:218,width,height);
        background=page;
      }
      card.restore();
    }
    card.fillStyle=paper;
    card.fillRect(0,1320,W,H-1320);
    card.drawImage(strokes().length?canvas:atelier.model(page),424,1335,575,575);
    const words=Array.from(field.value.trim()||'一季一会').slice(0,10);
    card.fillStyle='#352c24';
    card.font='44px "STZhongsong", "Songti SC", serif';
    card.textAlign='center';
    words.forEach((c,i)=>card.fillText(c,1170,1430+48*i));
    const y=1456+words.length*48;
    card.fillStyle='#a63826';
    card.fillRect(1130,y,80,80);
    card.fillStyle=paper;
    card.font='60px Chunqiu,serif';
    card.fillText(page?'秋':'春',1170,y+61);
    card.textAlign='start';
  }
  photos.forEach(img=>img.addEventListener('load',schedule));
  $('#download').onclick=async()=>{
    try {
      await photos[page].decode();
      renderCard();
      const blob=await new Promise(done=>print.toBlob(done,'image/png'));
      if(!blob)throw new Error('PNG');
      const link=document.createElement('a');
      link.download='春秋花笺-'+(page?'秋':'春')+'.png';
      link.href=URL.createObjectURL(blob);
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      note.textContent='花笺已生成，尺寸为 1440 × 2016 像素。';
    }catch {note.textContent='未能生成花笺，请等照片加载完成后再试。';}
  };
})();