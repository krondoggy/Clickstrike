import { MAX_CREW, STARTING_CREW, PEASANT_COST, YIELD, workers, remaining, tripTicks, loaded, lumberPrice } from './frontier.js';

const $=id=>document.getElementById(id);
const log='<i class="timber" aria-hidden="true"></i>';
const coin='<i class="coin" aria-hidden="true"></i>';
const jobs=['gold','lumber'];
const names=['Gold mines','Forest'];

export function purchase(id,leader,cost){
  const wood=lumberPrice(id);
  return '<span class="'+(leader.gold<cost?'short':'')+'">'+coin+cost+'</span>'+
    '<span class="wood '+(leader.lumber<wood?'short':'')+'">'+log+wood+'</span>';
}

export function initWorkforce({order,match,visit}){
  $('funding-guide').textContent='Each Frontier keep starts with 300 gold, 100 lumber and four peasants. Press K to hire up to ten. Peasants leave when battle begins. Each carries '+YIELD.gold+' gold or '+YIELD.lumber+' lumber back to the keep. You can spend it once they arrive. The bars show the next delivery. Tap the mines, forest or + buttons to change one peasant’s next trip. Holding the bridge pays another 4 gold every 10 seconds. Recruits cost both resources. Promotions and research use gold.';
  $('economy').querySelector('.treasury').outerHTML='<button id="homeland" title="Visit your base (B)"><span>My base</span><small id="population"></small></button>';
  const rows=$('mines');
  rows.id='harvest';
  rows.innerHTML=jobs.map((job,i)=>
    '<button data-assign="'+job+'" aria-label="Move one peasant to '+names[i].toLowerCase()+'">'+
    '<span class="stock">'+(i?log:coin)+'<b id="'+job+'"></b></span>'+
    '<span class="production"><b></b><small></small></span><strong>+</strong></button>'
  ).join('');
  $('homeland').onclick=()=>controls.atBase?$('keep').click():visit();
  for(const [i,job] of jobs.entries()){
    const site=$('sites').children[i],button=rows.children[i];
    site.innerHTML='<span>'+names[i]+'<small></small></span>';
    site.dataset.assign=job;
    site.title=button.title='Send one peasant to the '+names[i].toLowerCase()+' on their next trip';
    button.onclick=site.onclick=()=>order('assign',{job});
  }
  $('keep-note').insertAdjacentHTML('beforebegin',
    '<section id="crew"><header><h3>Peasants</h3><strong id="staff"></strong></header>'+
    '<div class="work-jobs">'+jobs.map((job,i)=>'<div><b></b><small>+'+YIELD[job]+' '+job+' per return</small>'+
      '<button data-hire="'+job+'">Hire '+(i?'woodcutter':'miner')+' · '+PEASANT_COST+'g</button></div>').join('')+'</div>'+
    '<p id="crew-note" role="status"></p><button id="refund-worker">Refund last hire · +'+PEASANT_COST+'g</button></section>');
  const controls={refresh,refreshKeep};
  $('crew').onclick=e=>{
    const job=e.target.dataset.hire;
    if(!job&&e.target.id!=='refund-worker')return;
    if(order(job?'hire':'refundPeasant',job?{job}:{})){
      // Recalculate the upgrade button after spending gold in this dialog.
      controls.onChange();
    }
  };
  function refreshKeep(){
    const s=match(),l=s.muster.leaders[0],size=l.peasants.length;
    $('staff').textContent=size+' / '+MAX_CREW;
    $('refund-worker').hidden=s.status!=='preparation'||size===STARTING_CREW;
    $('crew-note').textContent=size===MAX_CREW?'Your keep is fully staffed.':l.gold<PEASANT_COST?
      'Need '+(PEASANT_COST-l.gold)+' more gold to hire.':'Peasants deliver their loads at the keep before switching jobs. A round trip takes about 20–23 seconds.';
    for(const [i,job] of jobs.entries()){
      const button=$('crew').querySelector('[data-hire="'+job+'"]');
      button.disabled=size===MAX_CREW||l.gold<PEASANT_COST;
      button.parentElement.querySelector('b').textContent=names[i]+' · '+workers(l,job);
    }
  }
  let previous='';
  function refresh(s,atBase){
    const l=s.muster.leaders[0],size=l.peasants.length;
    // A queued change affects the next job only. Show the ETA and amount
    // from workers on the road, even if all of them have new orders.
    let gold=0,lumber=0;
    for(const p of l.peasants)if(loaded(p)){
      if(p.site==='gold')gold+=YIELD.gold;
      else lumber+=YIELD.lumber;
    }
    if(atBase){
      const drop=l.delivery;
      const amounts=(g,w)=>[g&&g+' gold',w&&w+' lumber'].filter(Boolean).join(' · ');
      const caption=s.status==='preparation'?'Peasants leave with the first wave':
        drop&&s.muster.tick-drop.tick<12?'Delivered  +'+amounts(drop.gold,drop.lumber):
        gold||lumber?'Returning  ·  '+amounts(gold,lumber):'Resources count on return to the keep';
      if($('preview-label').textContent!==caption)$('preview-label').textContent=caption;
    }
    for(const [i,job] of jobs.entries()){
      let eta=Infinity,total=0,count=0;
      l.peasants.forEach((p,j)=>{
        if(p.site!==job)return;
        const ticks=remaining(p,j);
        if(ticks<eta){eta=ticks;total=tripTicks(job,j);count=1;}
        else if(ticks===eta)count++;
      });
      const button=rows.children[i],status=button.querySelector('small');
      button.style.setProperty('--progress',(total?Math.round((1-eta/total)*100):0)+'%');
      const text=s.status==='preparation'?'+'+YIELD[job]+' / trip':
        count?'+'+count*YIELD[job]+' in '+Math.ceil(eta/10)+'s':workers(l,job)?'Queued':'Idle';
      if(status.textContent!==text)status.textContent=text;
    }
    const key=[l.gold,l.lumber,workers(l,'gold'),size,atBase].join('/');
    if(key===previous)return;
    previous=key;
    controls.atBase=atBase;
    $('homeland').title=atBase?'Open the keep to hire peasants (K)':'Visit your base (B)';
    $('homeland').querySelector('span').textContent=atBase?'Peasants':'My base';
    $('population').textContent=size+'/'+MAX_CREW+(atBase?' · Hire':' peasants');
    for(const [i,job] of jobs.entries()){
      const button=rows.children[i],site=$('sites').children[i],n=workers(l,job);
      $(job).textContent=l[job];
      const label=n+' '+(i?'cutter':'miner')+(n===1?'':'s');
      button.querySelector('.production b').textContent=label;
      button.setAttribute('aria-label',l[job]+' '+job+', '+label+', +'+YIELD[job]+' per delivery. '+button.title);
      site.querySelector('small').textContent=label+(n<size?'  +':'');
      site.disabled=button.disabled=n===size;
    }
  }
  return controls;
}
