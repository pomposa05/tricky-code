/* Progressive enhancement. Data is read from the existing HTML; no rating or prediction is recalculated. */
(() => {
  'use strict';
  const q = (root, sel) => root.querySelector(sel);
  const qa = (root, sel) => [...root.querySelectorAll(sel)];
  const txt = n => n?.textContent.trim() || '';
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const fold = (label, nodes, extra = '', open = false) => {
    const d = el('details', 'ui-fold ' + extra);
    d.open = open;
    const s = el('summary', '', label), b = el('div', 'ui-foldbody');
    d.append(s, b);
    nodes.forEach(n => b.append(n));
    return d;
  };
  const wrapNodes = (nodes, label, extra = '', open = false) => {
    if (!nodes.length) return;
    const anchor = document.createComment('ui-fold');
    nodes[0].before(anchor);
    const d = fold(label, nodes, extra, open);
    anchor.replaceWith(d);
    return d;
  };
  const link = (label, hash, cls = '') => {
    const a = el('a', cls, label); a.href = hash; return a;
  };
  const views = qa(document, '.view');
  const home = views.find(v => v.dataset.id === 'home');
  const horses = views.filter(v => v !== home);
  const source = q(home, 'table');
  if (!source || !horses.length) return;
  const records = qa(source, 'tbody tr.hs').map((tr, order) => {
    const c = [...tr.cells], a = q(c[1], 'a');
    const id = a.hash.slice(1), view = horses.find(v => v.dataset.id === id);
    const scoreRow = qa(view, 'tr').find(r => txt(r.cells[0]).startsWith('独自採点'));
    const score = scoreRow?.cells[1];
    const rank = txt(score).match(/出走予定馬内(\d+)位/);
    const index = txt(c[7]).match(/^([\d.]+)\((\d+)\)$/);
    return {id,view,order,name:txt(a),mark:txt(c[0]),status:txt(q(c[1],'.tag')),
      age:txt(c[2]),weight:txt(c[3]),jockey:txt(c[4]),last:txt(c[5]),
      index:index?.[1] || txt(c[7]),indexRank:index?.[2],trend:txt(c[8]),
      course:txt(c[10]),distance:txt(c[11]),score:txt(q(score || tr,'b')),rank:rank?.[1],scoreNode:score};
  });
  const nav = q(document,'.chips');
  const menu = el('nav','ui-nav'); menu.setAttribute('aria-label','登録馬の切り替え');
  const homeLink = link('全馬一覧','#home','ui-home');
  const prev = link('‹','#home'), next = link('›','#home');
  prev.setAttribute('aria-label','前の馬'); next.setAttribute('aria-label','次の馬');
  const choose = el('select'); choose.setAttribute('aria-label','馬を選択');
  choose.append(new Option('全馬一覧（'+records.length+'頭）','home'));
  records.forEach(r => choose.append(new Option(r.name+' '+r.age+(r.status?'・'+r.status:''),r.id)));
  choose.addEventListener('change', () => { location.hash=choose.value; });
  menu.append(homeLink,prev,choose,next);
  nav.after(menu);
  function syncNav(){
    const id = location.hash.slice(1);
    const pos = records.findIndex(r => r.id === id);
    choose.value = pos < 0 ? 'home' : id;
    if (pos < 0) homeLink.setAttribute('aria-current','page'); else homeLink.removeAttribute('aria-current');
    prev.href = '#' + (pos <= 0 ? 'home' : records[pos-1].id);
    next.href = '#' + (pos === records.length-1 ? 'home' : records[pos+1].id);
    prev.setAttribute('aria-disabled', String(pos < 0));
    prev.tabIndex = pos < 0 ? -1 : 0;
  }
  addEventListener('hashchange',syncNav); syncNav();
  // Compact all-horse comparison, with an exact original table retained.
  const original = source.closest('.tbl'), section = original.closest('section');
  const controls=el('div','ui-actions'), label=el('label','','並べ替え'), sort=el('select','ui-select');
  sort.id='ui-sort'; label.htmlFor=sort.id;
  [['original','予想印・元の順序'],['score','独自採点（順位対象馬）'],['index','近走指数（小さい順）'],['trend','傾向スコア（高い順）']].forEach(([v,l])=>sort.append(new Option(l,v)));
  controls.append(label,sort); original.before(controls);
  const compare=el('div','ui-compare'), table=el('table'), cols=el('colgroup');
  for(let i=0;i<4;i++) cols.append(el('col'));
  const head=el('thead'), hr=el('tr');
  ['馬名・想定騎手','独自採点','近走指数','傾向点'].forEach(t=>{const th=el('th','',t);th.scope='col';hr.append(th);});
  head.append(hr);const body=el('tbody');table.append(cols,head,body);compare.append(table);original.before(compare);
  const number = v => Number.parseFloat(v);
  function render(){
    const ordered=[...records];
    if(sort.value==='score') ordered.sort((a,b)=>(Number(a.rank)||Infinity)-(Number(b.rank)||Infinity)||a.order-b.order);
    if(sort.value==='index') ordered.sort((a,b)=>(number(a.index)||Infinity)-(number(b.index)||Infinity)||a.order-b.order);
    if(sort.value==='trend') ordered.sort((a,b)=>number(b.trend)-number(a.trend)||a.order-b.order);
    body.replaceChildren();
    ordered.forEach(r=>{
      const tr=el('tr'), td=el('td'), row=el('div','ui-horsecell'), info=el('div');
      row.append(el('span','ui-mark',r.mark),info);
      info.append(link(r.name,'#'+r.id,'ui-horsename'),el('span','ui-meta',r.age+'・'+r.weight+'kg・'+r.jockey),el('span','ui-meta','中山 '+r.course+'・距離 '+r.distance));
      if(r.status) info.append(el('span','tag',r.status));
      td.append(row);tr.append(td);
      [[r.score||'—',r.rank?r.rank+'位':r.score?'順位外':''],[r.index,r.indexRank?r.indexRank+'位':''],[r.trend,'']].forEach(([v,s])=>{
        const cell=el('td');cell.append(el('span','ui-score',v));if(s)cell.append(el('small','',s));tr.append(cell);
      });body.append(tr);
    });
  }
  sort.addEventListener('change',render);render();
  compare.after(el('p','note','独自採点は出走予定馬内の順位、近走指数は登録馬内の順位（小さいほど速い）。傾向点は10年傾向への当てはめ。いずれも暫定評価。'));
  wrapNodes([original],'全14項目の詳細比較表');
  // Use one switchable factor panel at a time; retain all original tables and lists.
  qa(home,'.fgrid').forEach((grid,i)=>{
    const cards=qa(grid,':scope > .fcard'); if(!cards.length)return;
    const actions=el('div','ui-actions'), lab=el('label','','比較する項目'), sel=el('select','ui-select');
    sel.id='ui-factor-'+i;lab.htmlFor=sel.id;
    cards.forEach((card,j)=>sel.append(new Option(txt(q(card,'h3')),String(j))));
    actions.append(lab,sel);grid.before(actions);grid.classList.add('ui-single');
    const update=()=>cards.forEach((c,j)=>{c.hidden=j!==Number(sel.value);});
    sel.addEventListener('change',update);update();
    cards.forEach(card=>{
      const isAge=txt(q(card,'h3'))==='年齢';
      qa(card,'.tg').forEach(tg=>{
        const list=q(tg,'.hl'), heading=q(tg,'.th');
        if(isAge&&heading){
          const m=txt(heading).match(/\((\d+(?:\.\d+)?)%\)/);
          if(m){ const bar=el('div','ui-bar');bar.setAttribute('aria-hidden','true');const fill=el('span');fill.style.width=Math.min(100,Number(m[1]))+'%';bar.append(fill);heading.after(bar); }
        }
        if(list)wrapNodes([list],'該当馬 '+list.children.length+'頭');
      });
      if(isAge) card.prepend(el('p','ui-factor-guide','横棒：3着内率（2016〜2025年）'));
    });
  });
  qa(home,'section.blk > h3').filter(h=>txt(h).startsWith('全21頭')).forEach(h=>{
    const next=h.nextElementSibling;if(next)wrapNodes([h,next],txt(h));
  });
  // Build an overview from the existing horse data, without changing the original facts.
  records.forEach(r=>{
    const v=r.view, hero=q(v,'.hero'), sections=qa(v,':scope > section.blk');
    const sec = prefix => sections.find(s=>txt(q(s,'h2')).startsWith(prefix));
    const conclusion=sec('結論'), latest=sec('最新情報'), runs=sec('戦績'), indexSec=sec('近走の指数');
    if(!hero||!conclusion)return;
    const facts=q(hero,'dl.facts');
    if(facts){
      const remaining=qa(facts,':scope > div').slice(3);
      if(remaining.length){const more=el('dl','facts');remaining.forEach(n=>more.append(n));hero.after(fold('プロフィール・未確定情報',[more],'ui-profile'));}
    }
    const overview=el('div','ui-overview'), kpis=el('div','ui-kpis');
    function kpi(label,value,desc){const box=el('div','ui-kpi');box.append(el('span','',label),el('strong','',value),el('small','',desc));kpis.append(box);}
    kpi('独自採点',r.score||'—',r.rank?'出走予定馬内 '+r.rank+'位':r.score?'順位対象外':'データなし');
    kpi('近走指数',r.index,r.indexRank?'登録馬内 '+r.indexRank+'位・小さいほど速い':'小さいほど速い');
    kpi('傾向スコア',r.trend,'10年傾向の仮評価');
    overview.append(kpis);
    const insights=el('div','ui-insights');
    if(latest)[['評価材料','強み',''],['懸念材料','懸念材料','is-risk']].forEach(([key,title,cls])=>{
      const row=qa(latest,'tr').find(tr=>txt(tr.cells[0])===key);
      if(row){const item=el('div','ui-card ui-insight '+cls);item.append(el('b','',title),el('div','',txt(row.cells[1])));insights.append(item);}
    });
    if(insights.children.length)overview.append(insights);
    hero.after(overview);
    // Compact secondary assessment table; original text and score breakdown remain accessible.
    const h3=q(conclusion,'h3');
    if(h3){const nodes=[];for(let n=h3;n; n=n.nextElementSibling)nodes.push(n);wrapNodes(nodes,'適性評価・詳しい根拠');}
    if(indexSec){conclusion.after(indexSec);}
    if(runs){
      const h=qa(runs,'h3').find(x=>/^全\d+走/.test(txt(x)));
      if(h){const nodes=[];for(let n=h;n;n=n.nextElementSibling)nodes.push(n);wrapNodes(nodes,txt(h)+'の詳細成績');}
    }
    // Keep the conclusion, index graph and core course record visible; other long sections expandable.
    sections.filter(s=>![conclusion,indexSec,runs].includes(s)).forEach(s=>{
      const heading=txt(q(s,'h2'));wrapNodes([s],heading,'ui-section-fold');
    });
  });
  document.documentElement.classList.add('ui-ready');
})();
