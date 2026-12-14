import { HOUSE_COST, HOUSE_SIZE, MAX_HOUSES, population, populationLimit, populationMessage, canDismissPeasant,
  PEASANT_COST, spendableGold, YIELD, INDUSTRY_BONUS, workers, remaining, tripTicks, loaded, lumberPrice,
  refundableHire, opening, loadSize, perMinute, industryCost, forecast } from './frontier.js';
import { keepName, timeToTurn } from './lineup.js';

const $=id=>document.getElementById(id);
const log='<i class="timber" aria-hidden="true"></i>';
const coin='<i class="coin" aria-hidden="true"></i>';
const jobs=['gold','lumber'];
const names=['Gold mine','Sawmill'];
const roles=['miner','woodcutter'];
const change=(el,value)=>{if(el.textContent!==String(value))el.textContent=value;};
const hide=(el,hidden)=>{if(el.hidden!==hidden)el.hidden=hidden;};
const disable=(el,disabled)=>{if(el.disabled!==disabled)el.disabled=disabled;};
const need=(cost,gold,lumber)=>[cost.gold>gold&&(cost.gold-gold)+' gold',
  cost.lumber>lumber&&(cost.lumber-lumber)+' lumber'].filter(Boolean).join(' and ');

export function price(gold,lumber=0){
  return '<span class="price"><span title="'+gold+' gold">'+coin+gold+'</span>'+
    (lumber?'<span title="'+lumber+' lumber">'+log+lumber+'</span>':'')+'</span>';
}
export function purchase(id,leader,cost){
  const wood=lumberPrice(id);
  return '<span class="'+(spendableGold(leader)<cost?'short':'')+'">'+coin+cost+'</span>'+
    '<span class="wood '+(leader.lumber<wood?'short':'')+'">'+log+wood+'</span>';
}

function terms(gold,lumber){
  return '<span class="trade-terms">'+price(gold,lumber)+'<small class="income"></small></span>';
}

// Each peasant keeps a distinct route. Compare rounded totals so the preview
// matches the change in the wallet, even after a series of reassignments.
function workPlan(l,job,full){
  const rate=perMinute(l,job),cost=industryCost(l,job);
  const upgrade=cost?perMinute({...l,industry:{...l.industry,[job]:l.industry[job]+1}},job)-rate:0;
  const hire=full?0:perMinute({...l,peasants:[...l.peasants,{job}]},job)-rate;
  return {rate,cost,upgrade,hire,count:workers(l,job)};
}

function workRow(job,i){
  const steps=[1,2,3].map(()=>'<i></i>').join('');
  return '<section class="work-site" data-resource="'+job+'" aria-labelledby="'+job+'-site">'+
    '<h3 id="'+job+'-site">'+names[i]+'</h3>'+
    '<div class="load-line"><span class="load"></span><span class="ranks">'+steps+'</span></div>'+
    '<div class="staffing"><button data-shift="'+jobs[1-i]+'" aria-label="Move one '+roles[i]+' to the '+names[1-i].toLowerCase()+'">−</button>'+
    '<span><strong id="'+job+'-count"></strong> <span class="role"></span></span>'+
    '<button data-shift="'+job+'" aria-label="Move a peasant to the '+names[i].toLowerCase()+'">+</button></div>'+
    '<button data-hire="'+job+'">Hire '+roles[i]+terms(PEASANT_COST)+'</button>'+
    '<button data-industry="'+job+'"></button>'+
    '<small class="due"></small></section>';
}

export function initWorkforce({order,match,visit,confirmAction}){
  $('funding-guide').textContent='You start with 300 gold, 100 lumber, one house and no peasants. Each peasant and each troop in your formation uses one place. Later waves and summons cost no extra places. Open Houses or the keep (K) to build up to '+MAX_HOUSES+' houses. Each new house costs '+HOUSE_COST.gold+' gold and '+HOUSE_COST.lumber+' lumber and adds '+HOUSE_SIZE+' places. Hire peasants for '+PEASANT_COST+' gold each. The keep reserves the cost of your first hire. A miner delivers '+YIELD.gold+' gold and a woodcutter delivers '+YIELD.lumber+' lumber about every 20 seconds. Use + or − to switch jobs after delivery. Upgrades add '+INDUSTRY_BONUS+' per trip for each worker at that site.';
  for(const id of ['keep','forge']){
    $(id+'-wave').insertAdjacentHTML('beforebegin','<span class="wood-stock">'+log+'<b id="'+id+'-wood"></b> lumber</span>');
  }
  $('economy').querySelector('.treasury').outerHTML='<button id="homeland" title="Visit your base (B)"><span>My base</span><small id="population"></small></button>';
  const rows=$('mines');
  rows.id='harvest';
  rows.innerHTML=jobs.map((job,i)=>
    '<button data-assign="'+job+'"><span class="stock">'+(i?log:coin)+'<b id="'+job+'"></b></span>'+
    '<span class="production"><b></b><small></small></span><strong>+</strong></button>'
  ).join('');
  $('homeland').onclick=()=>controls.atBase?$('keep').click():visit();
  $('sites').insertAdjacentHTML('beforeend','<button data-work="village" aria-haspopup="dialog"><span><b id="village-label"></b><small id="village-count"></small></span></button>');
  function openHousing(){
    $('keep').click();
    if(!$('build-house').disabled)$('build-house').focus({preventScroll:true});
  }
  $('village-count').closest('button').onclick=openHousing;
  for(const [i,job] of jobs.entries()){
    const site=$('sites').children[i],button=rows.children[i];
    site.innerHTML='<span><b></b><small></small></span>';
    site.dataset.assign=job;
    button.onclick=site.onclick=()=>{
      if(!match().muster.leaders[0].peasants.length)$('keep').click();
      else order('assign',{job});
    };
    $('keep-panel').querySelector(i?'.wood-stock':'.gold-stock').insertAdjacentHTML('beforeend',
      '<small id="'+job+'-rate" title="Estimated production per minute at current staffing"></small>');
  }
  // Keep the marching orders and purse in sight on either page of the keep.
  $('keep-panel').querySelector('.banner form').before($('keep-wave'));
  $('keep-layout').insertAdjacentHTML('afterbegin',
    '<section id="crew" aria-label="Houses and peasants">'+
    '<div id="housing">'+
      '<div class="house-badge"><i aria-hidden="true"></i><div><b id="house-count"></b><small id="free-places"></small></div></div>'+
      '<div id="house-places"><strong>Population <span id="used-places"></span></strong><small id="residents"></small></div>'+
      '<button id="build-house"><span>Build house <b>+'+HOUSE_SIZE+'</b></span>'+price(HOUSE_COST.gold,HOUSE_COST.lumber)+'</button>'+
    '</div>'+
    '<div class="work-yard">'+jobs.map(workRow).join('')+'</div>'+
    '<div class="crew-foot"><p id="crew-note" role="status"></p><button id="refund-worker">Undo hire · +'+PEASANT_COST+'g</button>'+
    '<button id="dismiss-worker" hidden>Dismiss peasant</button></div></section>');
  const content=$('keep-panel').querySelector('.building-content');
  content.insertAdjacentHTML('beforebegin',
    '<nav id="keep-pages" aria-label="Keep orders">'+
      '<button aria-controls="crew" id="crew-page">Peasants &amp; houses</button>'+
      '<button aria-controls="expansion" id="keep-page">Keep upgrades</button>'+
    '</nav>');
  function showPage(upgrades){
    $('crew').hidden=upgrades;
    $('expansion').hidden=!upgrades;
    $('crew-page').setAttribute('aria-pressed',!upgrades);
    $('keep-page').setAttribute('aria-pressed',upgrades);
    content.scrollTop=0;
  }
  $('crew-page').onclick=()=>showPage(false);
  $('keep-page').onclick=()=>showPage(true);
  $('keep-panel').insertAdjacentHTML('beforeend',
    '<div id="forecast" title="Current stock plus deliveries before your next march. Excludes bridge income and future purchases.">'+
    '<span><span>At your </span>march <b id="march-eta"></b></span>'+
    jobs.map((job,i)=>'<span class="'+(i?'wood':'gold')+'-stock">'+(i?log:coin)+'<b id="'+job+'-total"></b><small id="'+job+'-gain"></small></span>').join('')+'</div>');
  const controls={refresh,refreshKeep,showPage,openHousing};
  const sites=jobs.map(job=>$('crew').querySelector('[data-resource="'+job+'"]'));
  $('refund-worker').title='Available until this peasant delivers a load or the first wave marches.';
  $('crew').onclick=e=>{
    const b=e.target.closest('button');
    if(!b)return;
    const {hire,industry,shift}=b.dataset;
    if(b.id==='build-house')order('house');
    else if(b.id==='dismiss-worker'){
      const worker=match().muster.leaders[0].peasants.at(-1);
      confirmAction('Dismiss a '+roles[jobs.indexOf(worker.job)]+'?',
        'Your newest peasant leaves permanently. This frees one place without a gold refund.',
        'Dismiss',()=>order('dismissPeasant'));
    }
    else if(b.id==='refund-worker')order('refundPeasant');
    else order(hire?'hire':industry?'industry':'assign',{job:hire||industry||shift});
  };
  let planKey='',plans;
  function refreshKeep(){
    const s=match(),l=s.muster.leaders[0],size=l.peasants.length;
    const transfers=l.peasants.filter(p=>p.job!==p.site).length;
    const used=population(l),limit=populationLimit(l),full=used>=limit,max=l.houses>=MAX_HOUSES;
    const troops=used-size,build=$('build-house'),budget=spendableGold(l);
    const schedule=[l.keep,l.industry.gold,l.industry.lumber,full,...l.peasants.map(p=>p.job)].join('/');
    const changed=schedule!==planKey;
    if(changed){
      plans=jobs.map(job=>workPlan(l,job,full));
      planKey=schedule;
    }
    change($('house-count'),l.houses+(l.houses===1?' house':' houses'));
    change($('free-places'),full?'Full':(limit-used)+' free');
    change($('used-places'),used+' / '+limit);
    change($('residents'),size+(size===1?' peasant':' peasants')+' · '+troops+(troops===1?' troop':' troops'));
    $('housing').classList.toggle('full',full);
    const houseNeed=!max&&need(HOUSE_COST,budget,l.lumber);
    disable(build,max||!!houseNeed);
    hide(build.querySelector('.price'),max);
    change(build.firstElementChild.firstChild,max?'All houses built':'Build house ');
    hide(build.querySelector('b'),max);
    const costs=build.querySelectorAll('.price span');
    costs[0].classList.toggle('short',budget<HOUSE_COST.gold);
    costs[1].classList.toggle('short',l.lumber<HOUSE_COST.lumber);
    const title=max?'All houses built':'Build a house for '+HOUSE_COST.gold+' gold and '+HOUSE_COST.lumber+' lumber. '+
      (houseNeed?'Need '+houseNeed+'.':'Raise the population limit from '+limit+' to '+(limit+HOUSE_SIZE)+'.');
    if(build.title!==title){build.title=title;build.setAttribute('aria-label',title);}
    hide($('dismiss-worker'),!canDismissPeasant(l,opening(s)));
    hide($('refund-worker'),!opening(s)||!refundableHire(l));
    let note=!size?'The keep reserves '+PEASANT_COST+' gold for your first hire.':
      transfers?transfers+(transfers===1?' peasant will switch':' peasants will switch')+' after delivery.':
      limit-used===1&&!max?'One place left. Build a house for '+HOUSE_SIZE+' more.':
      'Use − and + to switch jobs after delivery.';
    if(full&&max)note=populationMessage(l);
    else if(full)note=houseNeed?'Build a house. Need '+houseNeed+'.':populationMessage(l);
    else if(!max&&build.matches(':hover,:focus-visible')){
      note=houseNeed?'Need '+houseNeed+' to build.':'A new house raises your population limit to '+(limit+HOUSE_SIZE)+'.';
    }
    const ticks=Math.round(timeToTurn(s)*10),income=forecast(l,ticks);
    change($('march-eta'),'in '+Math.ceil(ticks/10)+'s');
    for(const [i,job] of jobs.entries()){
      const row=sites[i],level=l.industry[job],amount=loadSize(l,job);
      const plan=plans[i],n=plan.count;
      change($(job+'-total'),Math.min(99999,l[job]+income[job]).toLocaleString('en-US'));
      change($(job+'-gain'),'(+'+Math.min(99999-l[job],income[job])+')');
      change($(job+'-rate'),'+'+plan.rate+'/min');
      change($(job+'-count'),n);
      change(row.querySelector('.role'),roles[i]+(n===1?'':'s'));
      change(row.querySelector('.load'),amount+' '+job+' per trip');
      const shifts=row.querySelectorAll('[data-shift]');
      disable(shifts[0],!n);
      disable(shifts[1],n===size);
      const hire=row.querySelector('[data-hire]'),up=row.querySelector('[data-industry]');
      disable(hire,full||l.gold<PEASANT_COST);
      if(changed){
        change(hire.querySelector('.income'),full?'Full':'+'+plan.hire+'/min');
        hire.setAttribute('aria-label','Hire '+roles[i]+' for '+PEASANT_COST+' gold. '+
          (full?'Population full.':'Adds '+plan.hire+' '+job+' per minute.'));
      }
      hire.querySelector('.price span').classList.toggle('short',l.gold<PEASANT_COST);
      if(!full&&hire.matches(':hover,:focus-visible')){
        note=hire.disabled?'Need '+(PEASANT_COST-l.gold)+' more gold to hire.':
          'First load in '+Math.ceil(tripTicks(job,size)/10)+'s · '+job+' income rises to '+(plan.rate+plan.hire)+'/min.';
      }
      const {cost}=plan,locked=level>=l.keep;
      disable(up,!cost||locked||budget<cost.gold||l.lumber<cost.lumber);
      const key=level+'/'+locked;
      if(up.dataset.state!==key){
        up.dataset.state=key;
        Array.from(row.querySelectorAll('.ranks i')).forEach((pip,k)=>pip.classList.toggle('lit',k<level));
        row.querySelector('.ranks').title='Level '+level+' of 3';
        up.innerHTML=!cost?'Fully upgraded':(locked?'Need '+keepName(level+1):
          'Upgrade +'+INDUSTRY_BONUS+'/trip')+terms(cost.gold,cost.lumber);
        up.title=!cost?'Maximum yield':locked?'Upgrade the keep to unlock this level':
          'Increase every load to '+(amount+INDUSTRY_BONUS)+' '+job+' for '+cost.gold+' gold and '+cost.lumber+' lumber';
      }
      if(changed)up.setAttribute('aria-label',names[i]+'. '+up.title+
        (cost?'. Adds '+plan.upgrade+' '+job+' per minute with current staffing.':''));
      if(cost){
        if(changed)change(up.querySelector('.income'),n?'+'+plan.upgrade+'/min':'Idle');
        const prices=up.querySelectorAll('.price span');
        prices[0].classList.toggle('short',budget<cost.gold);
        prices[1].classList.toggle('short',l.lumber<cost.lumber);
        if(!full&&up.matches(':hover,:focus-visible')){
          const missing=need(cost,budget,l.lumber);
          note=locked?'Upgrade to '+keepName(level+1)+' for the next '+names[i].toLowerCase()+' improvement.':
            missing?'Need '+missing+' to upgrade the '+names[i].toLowerCase()+'.':
            !n?'A '+roles[i]+' will bring back '+(amount+INDUSTRY_BONUS)+' '+job+' per trip.':
            names[i]+' · '+amount+' → '+(amount+INDUSTRY_BONUS)+' per load · '+(plan.rate+plan.upgrade)+' '+job+'/min';
        }
      }
    }
    change($('crew-note'),note);
  }
  let previous='';
  function refresh(s,atBase){
    const l=s.muster.leaders[0],size=l.peasants.length;
    const used=population(l),limit=populationLimit(l);
    // A queued change affects the next job only. Show the ETA and amount
    // from workers on the road, even if all of them have new orders.
    if(atBase){
      let gold=0,lumber=0;
      for(const p of l.peasants)if(loaded(p)){
        if(p.site==='gold')gold+=loadSize(l,p.site);
        else lumber+=loadSize(l,p.site);
      }
      const drop=l.delivery;
      const amounts=(g,w)=>[g&&g+' gold',w&&w+' lumber'].filter(Boolean).join(' · ');
      const caption=drop&&s.muster.tick-drop.tick<12?'Delivered  +'+amounts(drop.gold,drop.lumber):
        gold||lumber?'Returning  ·  '+amounts(gold,lumber):
        !size?'Hire your first peasant at the keep · '+PEASANT_COST+' gold':'Resources count on return to the keep';
      if($('preview-label').textContent!==caption)$('preview-label').textContent=caption;
    }
    for(const [i,job] of jobs.entries()){
      let eta=Infinity,count=0;
      l.peasants.forEach((p,j)=>{
        if(p.site!==job&&p.job!==job)return;
        const ticks=remaining(p,j)+(p.site===job?0:tripTicks(job,j));
        if(ticks<eta){eta=ticks;count=1;}
        else if(ticks===eta)count++;
      });
      const button=rows.children[i],status=button.querySelector('small');
      const amount=count*loadSize(l,job),when=' in '+Math.ceil(eta/10)+'s';
      change(status,count?'+'+amount+when:'Idle');
      if($('keep-panel').open){
        const idle=used<limit?'First trip takes '+Math.ceil(tripTicks(job,size)/10)+'s':'No deliveries';
        change(sites[i].querySelector('.due'),count?'Next +'+amount+' '+job+when:idle);
      }
    }
    if($('keep-panel').open)refreshKeep();
    const key=[l.gold,l.lumber,workers(l,'gold'),size,atBase,l.industry.gold,l.industry.lumber,used,limit].join('/');
    if(key===previous)return;
    previous=key;
    controls.atBase=atBase;
    const stock=l.lumber.toLocaleString('en-US');
    change($('keep-wood'),stock);
    change($('forge-wood'),stock);
    $('homeland').title=atBase?'Hire peasants and build houses (K)':'Visit your base (B)';
    change($('homeland').querySelector('span'),atBase?'Peasants':'My base');
    change($('population'),'Pop. '+used+'/'+limit);
    change($('village-label'),l.houses+(l.houses===1?' House':' Houses'));
    change($('village-count'),'Pop. '+used+'/'+limit);
    $('homeland').classList.toggle('full',used===limit);
    const village=$('village-count').closest('button');
    village.dataset.houses=l.houses;
    village.classList.toggle('full',used===limit);
    for(const [i,job] of jobs.entries()){
      const button=rows.children[i],site=$('sites').children[i],n=workers(l,job);
      change($(job),l[job]);
      const label=n+' '+(i?'cutter':'miner')+(n===1?'':'s');
      change(button.querySelector('.production b'),label);
      button.classList.toggle('unstaffed',n===0);
      site.title=button.title=size?'Send one peasant to the '+names[i].toLowerCase()+' on their next trip':
        'Open the keep to hire a '+roles[i]+' for '+PEASANT_COST+' gold';
      button.setAttribute('aria-label',l[job]+' '+job+', '+label+', +'+loadSize(l,job)+' per delivery. '+button.title);
      change(site.querySelector('b'),names[i]+['',' I',' II',' III'][l.industry[job]]);
      change(site.querySelector('small'),size?label+(n<size?'  +':''):'Hire '+roles[i]);
      disable(site,size>0&&n===size);
      disable(button,size>0&&n===size);
    }
  }
  return controls;
}
