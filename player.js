'use strict';
const mediaBase=location.protocol==='file:'||location.hostname==='localhost'?'../../IslandQuest/media/':(window.ISLAND_RELEASE?.media||'media/');
function asset(url){return url&&url.replace(/^media[/]/,mediaBase)}
const routes={
 q01:['run door q02','look toward door q02','home toward door q02'],
 q02:['key q03','up stoneHint key q03','tree stoneHint key q03'],
 q03:['chest q04','scope behind chest q04','porthole behind chest q04'],
 q04:['hello map q05','map q05'],
 q05:['lamp moon q06','water moon q06','moon q06'],
 q06:['words q07','glow words q07','glow words q07'],
 q07:['scan q08','grammarS follow scan q08','grammarIng follow scan q08'],
 q08:['plan q09','distance plan q09','distance plan q09'],
 q09:['q10','worry q10','worry q10'],
 q10:['dock island end','morning island end','radar island end']
};
const labels={beach:'The lighthouse',run:'Follow me!',look:'The signal',home:'One more flash',toward:'Up the hill',door:'The locked door',up:'Above the door',tree:'Behind the tree',stoneHint:'Maya remembers',key:'Under the stone',scope:'The telescope',porthole:'The round window',behind:'Behind the chest',chest:'A new friend',hello:'Hello, Robo!',map:'The sleeping map',lamp:'By the lantern',water:'A warning from Robo',moon:'In the moonlight',glow:'Robo’s glowing eyes',words:'A secret message',grammarS:'Which verb?',grammarIng:'Which verb?',follow:'An instruction',scan:'Robo scans the island',distance:'Listen to the numbers',plan:'What should we do?',worry:'Listen to Maya',dock:'Into the fog',morning:'The morning plan',radar:'Scanning the sea',island:'The hidden island'};
const $=id=>document.getElementById(id),stage=$('stage'),panel=$('panel'),bar=$('controls');
const voice=new Audio(),pool=new Map(),order=[[],[0,1,2],[2,0,1],[1,2,0],[0,1],[0,1,2],[1,0,2],[0,2,1],[2,1,0],[2,0,1],[0,1,2]];
const speaker='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9h4l5-4v14l-5-4H3ZM15 8q4 4 0 8M18 5q7 7 0 14"/></svg>';
let epoch=0,active=null,here='',phase='',help=false,silent=false,trail=[],hideTimer,feedbackTimer,queue=[],clickLock=false;
// aid = watching with help: caption-free clips from help/clean, preparation cards, captions, slow repeat
let aid=false,caps='both',cue=-1,slow=-1,lastScene='',ready=false;
function stopSound(){voice.onended=null;voice.onerror=null;voice.pause();clearTimeout(feedbackTimer)}
function say(file,finish){
 stopSound();let id=epoch,done=false;
 function stop(){if(done||id!==epoch)return;done=true;clearTimeout(feedbackTimer);if(finish)finish()}
 if(!file||silent){if(finish)feedbackTimer=setTimeout(stop,1600);return}
 voice.src=asset(file);voice.onended=stop;voice.onerror=()=>{if(finish)feedbackTimer=setTimeout(stop,1450)}
 voice.play().catch(()=>{if(id===epoch&&finish)feedbackTimer=setTimeout(stop,1800)})
 if(finish)feedbackTimer=setTimeout(stop,11500)
}
function dots(n){$('dots').innerHTML=Array.from({length:10},(_,i)=>'<i class="'+(i<n?'done':i===n&&phase==='ask'?'now':'')+'"></i>').join('');$('dots').setAttribute('aria-label',n+' of 10 answered')}
function clearEvents(){
 ++epoch;stopSound();clearTimeout(hideTimer);clickLock=false
 if(active){active.onended=active.onplaying=active.ontimeupdate=active.onerror=active.onpause=active.onplay=null;active.pause()}
 for(const el of stage.querySelectorAll('video'))if(el!==active){el.pause();el.remove()}
 bar.hidden=true;$('back').disabled=!trail.length;slow=cue=-1;stage.classList.remove('aid')
}
function overlay(html,cover=false){
 panel.className=(help?'help ':'')+(cover?'cover':'');panel.innerHTML=html;panel.inert=false;stage.classList.add('menu')
}
function warm(k){
 if(!labels[k]||pool.has(k))return
 let a=document.createElement('video');a.playsInline=true;a.preload='auto';a.src=mediaBase+(aid?'help/clean/':'')+k+'.mp4';a.muted=silent;a.dataset.scene=k;pool.set(k,a);a.load()
}
function releaseExcept(keys){
 for(const [key,v] of pool)if(!keys.includes(key)){pool.delete(key);v.removeAttribute('src');v.load()}
}
function opening(){
 releaseExcept(aid?[]:['beach'])
 clearEvents();trail=[];here='';phase='home';dots(0);$('back').disabled=true;$('status').textContent='10 choices · English with Hebrew support';
 overlay('<div class="kind">The Navon Crew &nbsp; / &nbsp; Episode 1</div><h1>The Lost<br><em>Island</em></h1><p>The Map That Wasn’t There</p><div class="modes" dir="rtl"><button class="gold" id="easy">🌱 עם עזרה<i>הכנה בעברית, מילים וכתוביות גדולות</i></button><button id="begin">▶ רגיל<i>הסרט כמו שהוא, בלי עצירות</i></button></div>',true)
 $('begin').onclick=()=>start(false);$('easy').onclick=()=>start(true);aid=false;warm('beach')
}
function start(withHelp){help=withHelp;aid=withHelp;if(aid)releaseExcept([]);go('beach q01')}
function go(path){queue=path.split(' ');advance()}
function advance(){const k=queue.shift();if(k==='end')return ending();if(qs[k])return ask(k);if(aid&&prep[k]&&!ready)return prepare(k);ready=false;play(k)}
function showControls(){bar.classList.add('show');clearTimeout(hideTimer);if(active&&!active.paused)hideTimer=setTimeout(()=>bar.classList.remove('show'),1450)}
function time(t){return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')}
function prepare(k){
 clearEvents();here=k;phase='prep';warm(k);$('status').textContent=labels[k]
 const p=prep[k];
 overlay('<div class="kind" dir="rtl">לפני שצופים</div><h2 dir="rtl" class="intro">'+p.he+'</h2><div id="words">'+p.words.map((w,i)=>'<button data-word="'+i+'"><span class="pic">'+(words[w][0]==='*'?'<img alt="" src="'+mediaBase+'help/words/'+w+'.jpg">':words[w][0])+'</span><b>'+w+'</b><span dir="rtl">'+words[w][1]+'</span></button>').join('')+'</div><button class="gold" id="watch" dir="rtl">▶ לסרטון</button>')
 const cards=[...panel.querySelectorAll('[data-word]')];
 const speak=(i,next)=>{cards.forEach((c,j)=>c.classList.toggle('on',i===j));say('media/help/words/'+p.words[i]+'.mp3',()=>{cards[i].classList.remove('on');if(next&&cards[i+1])speak(i+1,true)})}
 cards.forEach((c,i)=>c.onclick=()=>speak(i,false));$('watch').onclick=()=>play(k);speak(0,true)
}
function caption(){
 if(!aid||phase!=='play'||!active)return
 const list=cues[here]||[],t=active.currentTime
 if(slow>=0&&(!list[slow]||t>=list[slow][1]||t<list[slow][0]-.4)){slow=-1;active.playbackRate=1;$('again-slow').classList.remove('on')}
 const i=list.findIndex(c=>t>=c[0]-.05&&t<c[1]),key=i+caps+slow;if(cue===key)return;cue=key
 const c=list[i],box=$('cap');box.replaceChildren();if(!c||caps==='off'&&slow<0)return
 const en=document.createElement('p'),he=document.createElement('p');en.dir='ltr';he.dir='rtl';he.className='he'
 if(c[2]){const who=document.createElement('b');who.className=c[2].toLowerCase();who.textContent=c[2]+': ';en.append(who)}
 en.append(c[3]);he.textContent=c[4];box.append(en);if(caps==='both'||slow>=0)box.append(he)
}
function repeatSlow(){
 if(phase!=='play')return
 const list=cues[here]||[],t=active.currentTime;let i=-1;list.forEach((c,j)=>{if(t>=c[0])i=j})
 if(i<0)return
 if(i>0&&t-list[i][0]<.8&&slow<0)i--
 slow=i;cue=-1;active.playbackRate=.7;active.currentTime=Math.max(0,list[i][0]);$('again-slow').classList.add('on');if(active.paused)active.play().catch(showControls);caption()
}
const capNames={both:'אנגלית ועברית',en:'אנגלית בלבד',off:'בלי כתוביות'};
function showCaps(){$('caps').textContent='💬 '+capNames[caps];cue=-1;caption()}
$('caps').onclick=()=>{caps={both:'en',en:'off',off:'both'}[caps];showCaps()};$('again-slow').onclick=repeatSlow;
function play(k){
 clearEvents();here=k;lastScene=k;$('cap').replaceChildren();if(aid)stage.classList.add('aid');phase='loading';const id=epoch,old=active;
 warm(k);let v=pool.get(k);pool.delete(k);active=v;v.muted=silent;v.style.opacity=0;v.style.zIndex=2;
 if(old)old.style.zIndex=1
 stage.insertBefore(v,bar);panel.inert=true;stage.classList.remove('menu');
 $('status').textContent=labels[k]+'  ·  '+trail.length+' / 10';dots(trail.length)
 let seen=false,failed=false
 function retry(broken=false){
  if(id!==epoch||failed)return
  failed=true;phase='retry';v.pause();bar.hidden=true
  overlay('<h2>'+(broken?'This scene could not load.':'Ready to continue?')+'</h2><button class="gold" id="resume">▶ Continue</button><p dir="rtl">לחצו להמשך הסרטון</p>')
  $('resume').onclick=()=>play(k)
 }
 function show(){
  if(seen||failed||id!==epoch)return;seen=true;phase='play'
  v.style.transition='opacity .20s ease-out';v.style.opacity=1;panel.classList.add('closed');bar.hidden=false;if(aid){v.playbackRate=1;$('again-slow').classList.remove('on');showCaps();requestAnimationFrame(function tick(){if(id===epoch&&phase==='play'){caption();requestAnimationFrame(tick)}})}
  if(old)setTimeout(()=>{if(old!==active)old.remove()},280)
  $('pause').textContent='Pause'
  const next=queue[0]
  if(qs[next]){const a=new Audio();a.preload='auto';a.src=asset(qs[next].voice)}
  else warm(next)
 }
 v.onplaying=()=>{if(v.requestVideoFrameCallback)v.requestVideoFrameCallback(show);else requestAnimationFrame(show);setTimeout(show,120)}
 v.ontimeupdate=()=>{if(id!==epoch||!v.duration)return;caption();if(v.currentTime>0)show();$('seek').value=1000*v.currentTime/v.duration;$('clock').textContent=time(v.currentTime)+' / '+time(v.duration)}
 v.onended=()=>{if(id===epoch&&v.ended)advance()}
 v.onpause=()=>{if(!v.ended){$('pause').textContent='Play';showControls()}}
 v.onplay=()=>{$('pause').textContent='Pause';if(seen)showControls()}
 v.onclick=toggle;v.onerror=()=>retry(true)
 if(v.error)return retry(true)
 v.play().catch(e=>retry(e.name!=='NotAllowedError'))
 setTimeout(()=>{if(id===epoch&&!seen)retry(true)},10000)
}
function ask(k){
 clearEvents();phase='ask';here=k
 const q=qs[k],n=+k.slice(1);dots(n-1);$('status').textContent='Question '+n+' of 10'
 let cards=order[n].map((i,j)=>{
 const a=q.answers[i];return '<div class="option"><button class="pick" data-answer="'+i+'"><b>'+String.fromCharCode(65+j)+'</b>'+a.en+'<small dir="rtl">'+a.he+'</small></button><button class="hear" data-hear="'+i+'" aria-label="Listen to option '+String.fromCharCode(65+j)+'">'+speaker+'</button></div>'
 }).join('')
 overlay('<div class="kind">'+(q.kind==='story'?'Your choice':q.kind)+' &nbsp; · &nbsp; '+n+' / 10</div><h2>'+q.ask.en+'<small dir="rtl">'+q.ask.he+'</small></h2>'+(q.detail.en?'<div class="extra">'+q.detail.en+(q.detail.he?'<small dir="rtl">'+q.detail.he+'</small>':'')+'</div>':'')+'<div id="answers">'+cards+'</div><div class="tools"><button id="listen" class="listen">'+speaker+' Listen</button><button id="help">עזרה בעברית</button>'+(aid&&lastScene?'<button id="rewatch" dir="rtl">🐢 לא הבנתי, לראות שוב</button>':'')+'</div>'+(q.note?'<div id="hint">'+q.note+'</div>':''))
 $('help').onclick=()=>{help=!help;panel.classList.toggle('help',help)}
 $('listen').onclick=()=>say(q.voice)
 if($('rewatch'))$('rewatch').onclick=()=>{ready=true;go(lastScene+' '+k)}
 for(let el of panel.querySelectorAll('[data-hear]'))el.onclick=()=>say(q.answers[+el.dataset.hear].audio)
 for(let el of panel.querySelectorAll('[data-answer]'))el.onclick=()=>choose(+el.dataset.answer)
 const starts=routes[k].map(path=>path.split(' ')[0]);releaseExcept(starts);starts.forEach(warm)
 say(q.voice)
}
function choose(i){
 if(phase!=='ask'||clickLock)return;clickLock=true;const k=here,q=qs[k],a=q.answers[i],path=routes[k][i];stopSound();trail.push({k,i});dots(trail.length)
 releaseExcept(path.split(' '))
 if(!q.yes)return go(path)
 phase='feedback';const id=++epoch
 const right=a.ok===true;let msg=right?q.yes.en:('You chose “'+a.en+'”.'),he=right?q.yes.he:'בחרתם באפשרות ״'+a.he+'״'
 overlay('<div class="kind">'+(right?'Correct!':'Watch the clue')+'</div><h2>'+msg+'<small dir="rtl">'+he+'</small></h2><button id="continue" class="gold">Continue ▶</button>')
 const resume=()=>{if(id===epoch)go(path)}
 $('continue').onclick=resume
 if(right)say(q.yes.audio,resume)
 else say(a.audio,resume)
}
function ending(){
 clearEvents();phase='end';here='end';dots(10);$('status').textContent='Episode complete'
 const score=trail.filter(({k,i})=>qs[k].answers[i].ok).length
 overlay('<div class="kind">Episode complete · 10 / 10</div><h2>The island is calling!</h2><p>'+score+' of 6 clues solved on this path</p><div class="tools"><button id="other">Try a different ending</button><button id="again">Play again</button></div>',true)
 if(parent!==window){
 const btn=document.createElement('button');btn.className='gold';btn.textContent='לחידון הסיום ולרעיונות';
 btn.onclick=()=>parent.postMessage('lost-island:quiz',location.protocol==='file:'?'*':location.origin);
 panel.querySelector('.tools').before(btn)
 }
 $('again').onclick=opening;$('other').onclick=previous
}
function previous(){if(!trail.length)return;const prev=trail.pop();ask(prev.k)}
function toggle(){if(phase!=='play')return;if(active.paused)active.play().catch(showControls);else active.pause()}
$('seek').oninput=e=>{if(phase==='play'&&active.duration)active.currentTime=active.duration*(e.target.value/1000)}
$('pause').onclick=toggle;$('home').onclick=opening;$('back').onclick=previous
$('mute').onclick=()=>{silent=!silent;active.muted=silent;voice.muted=silent;$('mute').textContent=silent?'Unmute':'Sound'}
if(!stage.requestFullscreen)$('expand').style.display=$('full').style.display='none'
$('expand').onclick=$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():stage.requestFullscreen()
stage.onpointermove=showControls
document.addEventListener('keydown',e=>{
 if(e.repeat)return
 if(phase==='ask'){let j='123'.indexOf(e.key);if(j<0)j='abc'.indexOf(e.key.toLowerCase());if(j>=0&&j<order[+here.slice(1)].length)choose(order[+here.slice(1)][j])}
 if(e.code==='Space'&&!['BUTTON','INPUT'].includes(e.target.tagName)){e.preventDefault();toggle()}
})
opening()

