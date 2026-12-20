const $=id=>document.getElementById(id);
const icon=n=>`<svg class="i" aria-hidden="true"><use href="#${n}"/></svg>`;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const names=['森本 先生','高瀬 悠','水野 葵'];
const roles=['顧問','部長','部員'];
const menus=[['home','ホーム'],['book','引継ぎ書'],['poll','投票'],['calendar','カレンダー']];
const codes=['DEMO-T','DEMO-L','DEMO-M'];
const today=new Date();
const dateText=d=>`${d.getMonth()+1}月${d.getDate()}日（${'日月火水木金土'[d.getDay()]}）`;
let role=2,tab=0,abs,notices,items,vote,selected,toastTimer,active=false;
function toast(s){
 clearTimeout(toastTimer);$('toast').textContent=s;$('toast').hidden=false;
 $('toast').classList.remove('appear');void $('toast').offsetWidth;$('toast').classList.add('appear');
 toastTimer=setTimeout(()=>$('toast').hidden=true,3300);
}
function start(r=2){
 role=r;tab=0;active=true;vote=-1;selected=today.getDate();
 abs=[
 {id:3,name:'朝倉 凛',reason:'体調不良のため、自宅で休養します。'},
 {id:4,name:'岸本 蒼',reason:'通院の予約があるため欠席します。'}
 ];
 notices=[
 {title:'今日の練習は音楽室です',text:'16:00に集合してください。楽譜と飲み物を忘れずに。',from:'部長',time:'今日 08:15',read:[]},
 {title:'週末の本番について',text:'集合は正門前に8:30です。衣装と楽譜を持参してください。',from:'顧問',time:'昨日 17:40',read:[]},
 {title:'音楽室の施錠を確認してください',text:'最後に退出する人は、窓と扉の施錠をお願いします。',from:'顧問',time:'2日前',read:[0,1,2]}
 ];
 items=[
 ['音楽室の予約','毎月15日までに、翌月の希望日を顧問に提出します。','締切の3日前に部員へ希望日を確認します。'],
 ['練習メニューの作り方','試合前は実戦形式を増やし、最後の10分で振り返ります。',''],
 ['楽譜と衣装の管理','',''],
 ['コンクールの申込み手順','','']
 ];
 $('landing').hidden=$('enter').hidden=true;
 $('app').hidden=$('demoHead').hidden=false;
 render();window.scrollTo(0,0);
}
function exit(){
 active=false;abs=notices=items=null;
 $('app').hidden=$('demoHead').hidden=true;
 $('landing').hidden=$('enter').hidden=false;
 $('content').innerHTML='';$('toast').hidden=true;window.scrollTo(0,0);
}
$('demo').onclick=()=>start();
$('exit').onclick=()=>{location.href='/'};
$('brand').onclick=()=>{if(active){tab=0;render();window.scrollTo(0,0)}else location.href='/'};
function modal(title,body){
 $('modal').innerHTML=`<div class="between"><h2 id="modalTitle">${title}</h2><button class="close" aria-label="閉じる">${icon('close')}</button></div>${body}`;
 $('modal').querySelector('.close').onclick=()=>$('modal').close();
 $('modal').showModal();
}
$('enter').onclick=()=>{
 modal('部活コードで入室',`<p>役割別のデモコードを入力してください。</p>
 <form id="codeForm" novalidate><label for="code">部活コード</label>
 <input id="code" placeholder="例：DEMO-M" autocomplete="off" autocapitalize="characters" maxlength="24">
 <div id="codeError" class="error" role="alert"></div>
 <div class="info">${roles.map((r,i)=>`<div class="between"><span>${r}</span><b>${codes[i]}</b></div>`).join('')}</div>
 <button class="primary full">デモ部活に入室${icon('arrow')}</button></form>`);
 $('codeForm').onsubmit=e=>{
 e.preventDefault();let i=codes.indexOf($('code').value.trim().toUpperCase());
 if(i<0){$('codeError').textContent='上記のデモコードを正しく入力してください。';return}
 $('modal').close();start(i);
 };
};
function render(){
 $('roles').innerHTML=roles.map((r,i)=>`<button data-role="${i}" aria-pressed="${role===i}" class="${role===i?'active':''}">${r}</button>`).join('');
 $('hint').innerHTML=icon('info')+`<span><b>${names[role]}</b> として表示中。${[
 '全員の欠席理由を確認できます。部員に切り替えて違いを見てみましょう。',
 '欠席者の名前と人数を確認できます。他の人の理由は非公開です。',
 '欠席理由が見えるのは顧問と本人だけ。顧問に切り替えてみましょう。'
 ][role]}</span>`;
 $('tabs').innerHTML=menus.map(([i,t],n)=>`<button data-tab="${n}" class="${tab===n?'active':''}" ${tab===n?'aria-current="page"':''}>${icon(i)}${t}</button>`).join('');
 $('content').innerHTML=[home,book,poll,calendar][tab]();
 $('content').classList.remove('appear');void $('content').offsetWidth;$('content').classList.add('appear');
}
$('roles').onclick=e=>{
 const b=e.target.closest('[data-role]');if(!b)return;
 role=+b.dataset.role;render();
 $('roles').children[role].focus({preventScroll:true});
 toast(`${roles[role]}の表示に切り替えました`);
};
$('tabs').onclick=e=>{
 const b=e.target.closest('[data-tab]');if(!b)return;
 tab=+b.dataset.tab;render();
};
const done=()=>items.reduce((n,a)=>n+Number(!!a[1])+Number(!!a[2]),0);
const rate=()=>Math.round(done()/(items.length*2)*100);
const bar=p=>`<div class="track" role="progressbar" aria-label="記入率" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p}"><div class="fill" style="width:${p}%"></div></div>`;
function home(){
 const unread=notices.filter(n=>!n.read.includes(role)).length;
 return `<div class="metrics">
 <button class="metric" data-scroll="attendance"><div class="row">${icon('people')}今日の出欠</div><div class="value">${16-abs.length}<span>/ 16人</span></div><div class="small">欠席 ${abs.length}人</div></button>
 <button class="metric" data-scroll="news"><div class="row">${icon('bell')}未読の連絡</div><div class="value purple">${unread}<span>件</span></div><div class="small">連絡を見る →</div></button>
 <button class="metric" data-book="1"><div class="row">${icon('book')}引継ぎ書</div><div class="value">${rate()}<span>%</span></div>${bar(rate())}<div class="small">記入率</div></button></div>
 <div class="columns">
 <section class="panel" id="attendance">
 <div class="between paneltop"><div><h3>今日の出欠</h3><div class="small">${dateText(today)}・顧問含む16人</div></div><span class="tag ok">出席 ${16-abs.length}人</span></div>
 <div class="between" style="margin-bottom:12px"><b>欠席 ${abs.length}人</b><span class="small">${role===0?'詳細を表示中':'理由は限定公開'}</span></div>
 ${abs.map(a=>{
 const show=role===0||a.id===role;
 return `<div class="listrow"><div class="between"><div class="row"><span class="avatar">${a.name[0]}</span><span class="person">${a.name}${a.id===role?' <span class="tag">自分</span>':''}</span></div><span class="tag gray">欠席</span></div>
 <div class="detail ${show?'private':''}">${icon('lock')}<span>${show?esc(a.reason):'欠席理由は非公開'}</span></div></div>`;
 }).join('')}
 <div class="info row">${icon('lock')}<span>詳しい理由は顧問と送信者本人だけが確認できます。</span></div>
 </section>
 <section class="panel" id="news">
 <div class="between paneltop"><h3>部活からの連絡</h3><span class="tag">未読 ${unread}件</span></div>
 ${notices.map((n,i)=>{
 let read=n.read.includes(role);
 return `<button class="notice" data-notice="${i}"><div class="between small"><span>${read?'':`<span class="dot"></span>`}${n.from}から</span><span>${n.time}</span></div><b>${n.title}</b><p>${n.text}</p><div class="small purple" style="margin-top:7px">${read?'既読':'タップして既読にする'}</div></button>`;
 }).join('')}
 </section></div>`;
}
$('report').onclick=()=>{
 const old=abs.find(a=>a.id===role);
 modal(old?'欠席連絡を変更':'欠席連絡',`
 <p>${dateText(today)}・${names[role]}（${roles[role]}）</p>
 <form id="absenceForm" novalidate>
 <label for="reason">欠席理由 <span class="purple">必須</span></label>
 <textarea id="reason" rows="4" maxlength="200" placeholder="例：体調不良のため、本日の練習を欠席します。">${old?esc(old.reason):''}</textarea>
 <div id="absError" class="error" role="alert"></div>
 <div class="info row">${icon('lock')}<span>理由を読めるのは顧問とあなた本人だけです。ほかの人には欠席のみが表示されます。</span></div>
 <p style="margin-top:12px;font-size:12px">デモです。実際の個人情報は入力しないでください。</p>
 <button class="primary full">${old?'変更を保存':'欠席連絡を送信'}${icon('arrow')}</button>
 ${old?'<button type="button" id="cancelAbs" class="full">欠席を取り消す</button>':''}
 </form>`);
 $('absenceForm').onsubmit=e=>{
 e.preventDefault();const reason=$('reason').value.trim();
 if(!reason){$('absError').textContent='欠席理由を入力してください。';$('reason').focus();return}
 if(old)old.reason=reason;else abs.unshift({id:role,name:names[role],reason});
 $('modal').close();tab=0;render();toast(old?'欠席連絡を更新しました':'欠席連絡を送信しました');
 };
 if(old)$('cancelAbs').onclick=()=>{
 abs=abs.filter(a=>a.id!==role);$('modal').close();tab=0;render();toast('欠席を取り消しました');
 };
};
function book(){
 return `<section class="panel">
 <div class="between"><h3>引継ぎ書</h3><span class="tag">${done()} / ${items.length*2} 欄 記入済み</span></div>
 <div class="progress">${bar(rate())}<strong>${rate()}%</strong></div>
 <p class="small" style="margin-bottom:18px">${[
 '顧問は内容を確認できます。部長で記入、部員で回答を体験できます。',
 '前任者として、次の代に伝えたいことを記入してください。',
 '後任者として、先輩の引継ぎを読んで回答してください。'
 ][role]} 前任・後任の記入ごとに記入率が上がります。</p>
 ${items.map((a,i)=>`<article class="handover">
 <div class="between"><h3>${i+1}. ${a[0]}</h3><span class="tag ${a[2]?'ok':a[1]?'':'gray'}">${a[2]?'回答済み':a[1]?'回答待ち':'未記入'}</span></div>
 ${[1,2].map(j=>{
 let edit=role===j&&(j===1||!!a[1]);
 return `<div class="entry">
 <div class="small">${j===1?'前任の部長・高瀬 悠':'後任の部員・水野 葵'}</div>
 ${edit?`<form data-entry="${i}">
 <textarea aria-label="${a[0]}の${j===1?'引継ぎ':'回答'}" rows="2" maxlength="500" placeholder="${j===1?'手順や気をつけることを記入':'確認したことや質問を記入'}">${esc(a[j])}</textarea>
 <div class="error" role="alert"></div>
 <button class="${a[j]?'soft':'primary'}">${a[j]?'変更を保存':j===1?'引継ぎを保存':'回答を送信'}</button></form>`:
 `<p class="${a[j]?'':'small'}">${esc(a[j]||(j===2&&!a[1]?'前任者の記入を待っています':'まだ記入されていません'))}</p>`}
 </div>`;
 }).join('')}</article>`).join('')}
 </section>`;
}
$('content').onsubmit=e=>{
 const f=e.target.closest('[data-entry]');if(!f)return;
 e.preventDefault();let text=f.querySelector('textarea').value.trim();
 if(!text){f.querySelector('.error').textContent='内容を入力してください。';return}
 const before=rate();items[+f.dataset.entry][role]=text;
 const drafts=[...$('content').querySelectorAll('[data-entry]')].map(x=>[x.dataset.entry,x.querySelector('textarea').value]);
 render();
 drafts.forEach(([i,v])=>{if(i!==f.dataset.entry)$('content').querySelector(`[data-entry="${i}"] textarea`).value=v});
 const fill=$('content').querySelector('.fill');fill.style.width=before+'%';
 requestAnimationFrame(()=>requestAnimationFrame(()=>fill.style.width=rate()+'%'));
 toast(`保存しました。記入率 ${before}% → ${rate()}%`);
};
function poll(){
 const options=['土曜日 9:00〜','土曜日 14:00〜','日曜日 9:00〜'];
 const counts=[5,3,2].map((n,i)=>n+Number(vote===i));const total=counts.reduce((a,b)=>a+b);
 return `<section class="panel"><div class="between"><h3>次の自主練はいつにする？</h3><span class="tag">投票受付中</span></div>
 <p class="small" style="margin:10px 0 20px">参加できる時間を選んでください。1人1票・変更可</p>
 ${options.map((o,i)=>`<button class="poll ${vote===i?'chosen':''}" data-vote="${i}" aria-pressed="${vote===i}"><div class="between"><span>${vote===i?'✓ ':''}${o}</span><span>${counts[i]}票</span></div>${bar(Math.round(counts[i]/total*100))}</button>`).join('')}
 <p class="small" style="margin-top:16px">合計 ${total}票${vote>=0?' ・ 投票済み':''}</p></section>`;
}
function calendar(){
 const y=today.getFullYear(),m=today.getMonth(),last=new Date(y,m+1,0).getDate(),first=new Date(y,m,1).getDay();
 const events={};
 events[today.getDate()]='通常練習｜16:00〜18:00　音楽室';
 events[(today.getDate()+2)%last+1]='本番｜9:00〜12:00　市民ホール';
 events[(today.getDate()+6)%last+1]='部内ミーティング｜16:00〜17:00　多目的室';
 return `<div class="columns"><section class="panel"><h3>${y}年${m+1}月</h3>
 <div class="cal">${[...'日月火水木金土'].map(d=>`<span class="small">${d}</span>`).join('')}${'<span></span>'.repeat(first)}
 ${Array.from({length:last},(_,i)=>`<button data-day="${i+1}" class="${i+1===today.getDate()?'today ':''}${i+1===selected?'chosen ':''}${events[i+1]?'event':''}" aria-pressed="${i+1===selected}">${i+1}</button>`).join('')}</div>
 <div class="small" style="margin-top:15px">● 予定のある日</div></section>
 <section class="panel"><h3>${dateText(new Date(y,m,selected))}の予定</h3><div class="info">${events[selected]||'予定はありません。'}</div>
 <h3 style="margin:24px 0 12px">今月の予定</h3>
 ${Object.keys(events).map(d=>`<button class="notice" data-day="${d}"><span class="small">${m+1}月${d}日</span><b>${events[d]}</b></button>`).join('')}</section></div>`;
}
$('content').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.scroll){$(d.scroll).scrollIntoView({block:'start'});return}
 if(d.book){tab=1;render();return}
 if(d.notice!==undefined){
 const n=notices[+d.notice];if(!n.read.includes(role)){n.read.push(role);render();toast('既読にしました')}
 }
 if(d.vote!==undefined){vote=+d.vote;render();toast('投票を受け付けました')}
 if(d.day){selected=+d.day;render()}
};
start(2);
