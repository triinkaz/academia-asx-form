const $ = s => document.querySelector(s)
const display = $('#tela'), notice = $('#aviso'), menu = $('#menu'), nav = $('#etapas')
const next = $('#proximo'), back = $('#voltar')
const endpoint = 'https://dx7jrk4m9e.execute-api.sa-east-1.amazonaws.com/respostas'
const invite = location.hash.slice(1)
const enc = new TextEncoder(), dec = new TextDecoder()
const ids = Array.from({length:34},(_,i)=>String(i+1).padStart(2,'0'))
const sections = [
  ['Objetivos de venda','O que precisa mudar nas vendas?', 'Respostas curtas são suficientes. Se algo ainda estiver em discussão, deixe em branco ou escreva “a definir”.',0,3],
  ['Produtos e marca','Como apresentar a ASX?', 'Escolha dois modelos para a primeira turma. Use os nomes da linha e os diferenciais que a equipe já pode comunicar.',3,6],
  ['Vendas na prática','Da dúvida à orientação', 'Responda só pelos públicos que conhece. Evite nomes ou dados de clientes. Se o material estiver pronto, indique onde encontrá-lo.',6,8],
  ['Primeira turma','Quem vai participar?', 'As quantidades podem ser aproximadas. Se a proposta fizer sentido, basta confirmar.',8,12],
  ['Avaliação e incentivos','Como reconhecer o aprendizado?', 'Ajude a definir como avaliar a turma, reconhecer o esforço e acompanhar os resultados.',12,15],
  ['Gestão e expansão','Como organizar a operação?', 'Indique as áreas responsáveis. Os números de expansão e de investimento podem ficar para depois.',15,19],
  ['Portal do aluno','O que o aluno precisa encontrar?', 'Pense em quem estuda entre atendimentos, na loja ou pelo celular.',19,21],
  ['Portal administrativo','Quem cuida do portal?', 'Diferencie as responsabilidades da ASX e as dos gestores de cada loja.',21,23],
  ['Trilhas de aprendizagem','Por onde começar?', 'Confirme as trilhas da primeira versão e como os participantes devem avançar.',23,25],
  ['Pontuação e prêmios','O que vale pontos?', 'Indique quais ações merecem pontos e como reconhecer os destaques.',25,27],
  ['Certificação e perfis','Como o aluno pode avançar?', 'Defina como validar o aprendizado e liberar outras trilhas para quem atua em mais de uma área.',27,29],
  ['Trabalhos práticos','Da entrega à avaliação', 'Indique como a turma vai compartilhar os trabalhos e quem acompanha cada entrega.',29,31],
  ['Decisões de lançamento','O que entra no lançamento?', 'Estas escolhas ajudam a separar as prioridades da primeira versão das próximas etapas.',31,34],
  ['Revisão','Confira suas respostas','Confira os pontos preenchidos e edite o que precisar. Você pode enviar só o que souber responder.',34,34]
]
const reviewStep=sections.length-1
const mobile=matchMedia('(max-width: 820px)')
const chevron='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>'
const tick='<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>'

const num=n=>String(n).padStart(2,'0')
const make=(tag,cls,text)=>{
  const e=document.createElement(tag)
  if(cls)e.className=cls
  if(text!==undefined)e.textContent=text
  return e
}
const btn=(label,cls,handler)=>{
  const e=make('button',cls,label);e.type='button';e.addEventListener('click',handler);return e
}
function addIcon(el,svg){el.insertAdjacentHTML('beforeend',svg)}
function randomId(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')}
let items=[], data={}, step=0, id, area='', storageKey, saved=true, loading=false, receipt='', editing=false
const msg=t=>{notice.textContent=t||'';notice.hidden=!t;if(t)notice.focus()}
$('.pular').onclick=e=>{e.preventDefault();$('#conteudo').focus()}
function openMenu(show){
  nav.classList.toggle('aberto',show)
  menu.setAttribute('aria-expanded',String(show))
}
menu.onclick=()=>openMenu(menu.getAttribute('aria-expanded')!=='true')
mobile.addEventListener('change',()=>openMenu(false))
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){openMenu(false);menu.focus()}})
window.addEventListener('hashchange',()=>location.reload())
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload()})
const d = n => data[n] ||= {choice:[], note:'', cases:{}}
function answer(n){
  const q=items[Number(n)-1], row=data[n]
  if(!row)return ''
  if(n==='07'){
    return q.cases.map(([tag],i)=>{
      const question=(row.cases[i+'q']||'').trim(),reply=(row.cases[i+'a']||'').trim()
      if(!question&&!reply)return ''
      return tag+'\nDúvida — '+(question||'A definir')+'\nOrientação — '+(reply||'A definir')
    }).filter(Boolean).join('\n\n')
  }
  const text=q.extra&&!row.choice.includes(q.extra)?'':row.note.trim()
  const choice=row.choice.join(', ')
  if(['09','13','15'].includes(n)&&choice==='Concordo')return 'De acordo com a sugestão. '+q.h+(n==='15'&&text?'\n'+text:'')
  if(n==='01'&&choice!=='Outra prioridade')return choice
  return [choice,text].filter(Boolean).join(' — ')
}
const count=()=>ids.filter(n=>answer(n)).length
const filled=i=>ids.slice(sections[i][3],sections[i][4]).every(n=>answer(n))
function save(){
  try{
    const content=receipt?{receipt}:{id,step,area,data,editing,version:3}
    sessionStorage.setItem(storageKey,JSON.stringify(content));saved=true
  }catch{saved=false}
}
function update(){
  const total=count()
  const label=total+' de '+ids.length+' respondidas'
  if($('#contagem').textContent!==label)$('#contagem').textContent=label
  nav.querySelectorAll('button').forEach((b,i)=>{
    b.classList.toggle('feita',i!==step&&i<reviewStep&&filled(i))
    if(i===step)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')
  })
  $('#estado').textContent=saved?'Rascunho salvo nesta aba':'Mantenha esta aba aberta'
  $('#estado').title='O rascunho fica neste navegador enquanto a aba estiver aberta. Só é enviado ao confirmar.'
  if(saved)$('#estado').insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M7 10V7a5 5 0 1 1 10 0v3M5 10h14v11H5zm7 4v3"/></svg>')
}
function change(){save();update()}
function entry(label,value,set,placeholder,max,rows=2,hideLabel=false){
  const wrap=make('label','entrada')
  wrap.append(make('span',hideLabel?'sr':'',label))
  const t=make('textarea')
  t.name='campo-'+display.querySelectorAll('textarea').length+'-'+step+'-'+randomId().slice(0,5)
  t.autocomplete='off';t.rows=rows;t.maxLength=max;t.spellcheck=true;t.value=value||''
  t.placeholder=placeholder.replace(/[.。]$/,'')+'…'
  t.addEventListener('input',()=>{set(t.value);change()})
  wrap.append(t);return wrap
}
function control(q){
  const row=d(q.n)
  const group=make('fieldset','questao')
  group.id='q'+q.n
  const title=make('legend')
  title.append(make('span','numero',q.n),make('span','texto',q.q))
  if(['18','19'].includes(q.n))title.lastChild.append(make('small','','Opcional'))
  group.append(title)
  if(q.n==='07'){
    q.cases.forEach(([tag,hint],i)=>{
      const box=make('div','caso'), pair=make('div','par')
      box.append(make('h3','',tag),make('p','ajuda','Exemplo — '+hint))
      const limit=i===3?250:600
      pair.append(entry('Dúvida mais comum',row.cases[i+'q'],v=>row.cases[i+'q']=v,'O que perguntam?',limit),
        entry('Orientação da ASX',row.cases[i+'a'],v=>row.cases[i+'a']=v,'Como responder?',limit))
      box.append(pair);group.append(box)
    })
    return group
  }
  const proposed=['09','13','15'].includes(q.n)
  if(q.n!=='01')group.append(make('p',proposed?'sugestao':'ajuda',q.h))
  const ph=({'02':'Resultado atual e meta, se houver','03':'Uma prática e uma dificuldade','04':'Modelo A, modelo B e para quem indicá-los','05':'Liste até três diferenciais','06':'Descreva algo que deve ser evitado','08':'Indique a pasta ou área responsável','10':'Ex. Começar em março e concluir antes da campanha','11':'Tempo por semana e possíveis limitações','12':'Grupos ou exceções','14':'Outras opções e quem pode ver','15':'Indique os destinatários ou ajustes','16':'Áreas e contato de trabalho','17':'Área e canal de atendimento','18':'Estimativa de pessoas e lojas','19':'Valor inicial e mensal, se definidos'})[q.n]||'Escreva sua resposta'
  const extra=entry(q.extra?q.ph:q.q,row.note,v=>row.note=v,q.extra?q.ph:ph,1600,q.n==='01'?1:2,true)
  const toggle=()=>{
    const pick=row.choice[0]
    extra.hidden=(q.extra&&!row.choice.includes(q.extra))||(q.n==='01'&&pick!=='Outra prioridade')||(['09','13'].includes(q.n)&&pick!=='Quero ajustar')
    if(extra.hidden)extra.querySelector('textarea').setCustomValidity('')
  }
  if(q.opts){
    const many=q.many||q.n==='14'
    const opts=make('div','opcoes '+(q.opts.length===3?'tres':''))
    for(const [i,option] of q.opts.entries()){
      const label=make('label','opcao')
      const input=make('input')
      input.type=many?'checkbox':'radio';input.name='escolha-'+q.n;input.value=option
      input.checked=row.choice.includes(option)
      const badge=make('span','seletor')
      badge.setAttribute('aria-hidden','true');if(many)addIcon(badge,tick)
      label.append(input,badge,make('span','',option))
      input.onchange=()=>{
        if(many&&input.checked&&q.exclusive){
          for(const other of opts.querySelectorAll('input:checked')){
            if(input!==other&&(q.exclusive.includes(option)||q.exclusive.includes(other.value)))other.checked=false
          }
        }
        row.choice=many?Array.from(opts.querySelectorAll('input:checked'),el=>el.value):[option]
        toggle();change()
      }
      opts.append(label)
    }
    group.append(opts);toggle()
  }
  group.append(extra)
  return group
}
function review(){
  const summary=make('section','revisao')
  const lbl=make('label','area','Qual é sua área? ')
  lbl.append(make('small','','Opcional'))
  const sel=make('select');sel.name='area'
  for(const s of ['','Marketing','Comercial','Treinamento','Direção','Outra área']){
    sel.add(new Option(s||'Prefiro não informar',s,false,s===area))
  }
  sel.onchange=()=>{area=sel.value;save()}
  lbl.append(sel);summary.append(lbl)
  for(const [i,[title,,,start,end]] of sections.slice(0,reviewStep).entries()){
    const box=make('section','resumo')
    const header=make('div','linha')
    const edit=btn('Editar','editar',()=>{editing=true;go(i)})
    edit.setAttribute('aria-label','Editar '+title)
    header.append(make('h3','',title),edit)
    box.append(header)
    for(const n of ids.slice(start,end)){
      const val=answer(n)
      box.append(make('strong','',n+'   '+items[+n-1].q),make('p',!val?'vazio':'',val||'Sem resposta'))
    }
    summary.append(box)
  }
  summary.append(make('p','privacidade','Ao enviar, suas respostas serão registradas para planejamento da Academia ASX. Não inclua senhas, listas de alunos ou dados de compradores.'))
  return summary
}
function moveTop(){
  window.scrollTo(0,0)
  const h=display.querySelector('h1')
  h.tabIndex=-1;h.focus({preventScroll:true})
}
function go(i,first=false){
  if(loading||receipt)return
  step=i
  if(step===reviewStep)editing=false
  openMenu(false);msg('')
  const [,title,hint,start,end]=sections[i]
  $('#passo').textContent=step===reviewStep?'Revisão final':'Etapa '+(i+1)+' de '+reviewStep
  $('.trilho').replaceChildren(...sections.slice(0,reviewStep).map((s,j)=>make('i',j<=step?'acesa':'')))
  const content=make('div','perguntas')
  content.append(make('h1','',title),make('p','orientacao',hint))
  if(step===reviewStep)content.append(review())
  else for(const q of items.slice(start,end))content.append(control(q))
  display.replaceChildren(content)
  back.hidden=step===0&&!editing
  back.textContent=editing?'Voltar à revisão':'Voltar'
  next.textContent=step===reviewStep?'Enviar respostas':(step===reviewStep-1||editing?'Revisar respostas':'Continuar')
  addIcon(next,chevron)
  change()
  if(!first)moveTop()
}
function finish(){
  $('footer').hidden=nav.hidden=menu.hidden=$('#andar').hidden=true
  msg('')
  const card=make('div','sucesso')
  const check=make('div','confirmado');addIcon(check,tick)
  card.append(check,make('h1','','Respostas recebidas'),make('p','orientacao','Obrigado por contribuir com a primeira turma da Academia ASX. Guarde o protocolo abaixo para identificar este envio.'),
    make('div','recibo',receipt),make('p','ajuda','Você já pode fechar esta página.'))
  display.replaceChildren(card)
  moveTop()
}
async function send(){
  if(loading||receipt)return
  if(!count()){msg('Responda pelo menos uma pergunta antes de enviar. Use “Editar” para voltar à seção desejada.');return}
  const answers=Object.fromEntries(ids.map(n=>[n,answer(n)]))
  const body=JSON.stringify({id,area,respostas:answers})
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),20000)
  loading=true
  msg('');next.textContent='Enviando…'
  document.querySelectorAll('button,select').forEach(b=>b.disabled=true)
  try{
    const response=await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json','x-convite':invite},
      body,referrerPolicy:'no-referrer',credentials:'omit',cache:'no-store',signal:abort.signal})
    if(response.status===403){msg('Este convite não está mais ativo. Confirme o link com a pessoa que enviou o formulário.');return}
    if(response.status===409){msg('A primeira versão deste envio já foi registrada. Para evitar duplicidade, confirme com a equipe antes de enviar alterações.');return}
    if([400,413].includes(response.status)){msg('Revise o tamanho e o conteúdo das respostas e tente novamente.');return}
    if(!response.ok)throw Error()
    const result=await response.json()
    if(!/^ASX-[A-F0-9]{16}$/.test(result.protocolo))throw Error()
    receipt=result.protocolo;data={};area=''
    try{sessionStorage.removeItem(storageKey)}catch{}
    save();finish()
  }catch{
    msg('Não conseguimos confirmar o envio. Verifique a conexão e tente novamente nesta aba. Ao repetir o mesmo envio, você não cria outra resposta.')
  }finally{
    clearTimeout(timer);loading=false
    document.querySelectorAll('button,select').forEach(b=>b.disabled=false)
    next.textContent='Enviar respostas';addIcon(next,chevron)
  }
}
function needText(i){
  const needsDetail=[['01','Outra prioridade'],['09','Quero ajustar'],['12','Alguns grupos'],['13','Quero ajustar'],['15','Quero ajustar'],
    ...items.filter(q=>q.extra).map(q=>[q.n,q.extra])]
  for(const [n,choice] of needsDetail){
    if(i!==reviewStep && !ids.slice(sections[i][3],sections[i][4]).includes(n))continue
    const v=data[n]
    if(v?.choice?.includes(choice) && !v.note.trim()){
      if(i===reviewStep){editing=true;go(sections.findIndex(s=>+n>s[3]&&+n<=s[4]))}
      const field=$('#q'+n+' textarea')
      field.setCustomValidity('Descreva sua escolha para que a equipe possa considerá-la.')
      field.addEventListener('input',()=>field.setCustomValidity(''),{once:true})
      field.reportValidity();field.focus();return true
    }
  }
  return false
}
next.onclick=()=>{if(needText(step))return;if(step===reviewStep)send();else go(editing?reviewStep:step+1)}
back.onclick=()=>go(editing?reviewStep:Math.max(0,step-1))
async function open(){
  if(!/^[A-Za-z0-9_-]{32}$/.test(invite))return false
  const hash=await crypto.subtle.digest('SHA-256',enc.encode('ASX/roteiro/v1/'+invite))
  const key=await crypto.subtle.importKey('raw',hash,'AES-GCM',false,['decrypt'])
  const response=await fetch('roteiro-v3.json',{credentials:'omit',cache:'no-cache'})
  if(!response.ok)throw Error()
  const list=await response.json()
  for(const blob of list){
    const b=Uint8Array.from(atob(blob),v=>v.charCodeAt(0))
    try{
      items=JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},key,b.slice(12))))
      return items.length===ids.length&&items.every((q,i)=>q.n===ids[i])
    }catch{}
  }
  return false
}
async function init(){
  try{
    if(!await open()){
      display.replaceChildren(make('h1','','Abra o link completo'),make('p','orientacao','Para responder ao questionário da Academia ASX, use o link completo enviado pela equipe, incluindo a parte depois do sinal #.'))
      return
    }
    const raw=await crypto.subtle.digest('SHA-256',enc.encode('aba/asx/'+invite))
    storageKey='asx-briefing-v1-'+Array.from(new Uint8Array(raw).slice(0,12)).join('-')
    id=randomId()
    try{
      const cached=JSON.parse(sessionStorage.getItem(storageKey)||'null')
      if(cached?.receipt&&/^ASX-[A-F0-9]{16}$/.test(cached.receipt)){
        receipt=cached.receipt;finish();return
      }
      if(cached?.id&&/^[a-f0-9]{32}$/.test(cached.id)&&cached.data&&sections[cached.step]){
        id=cached.id;data=cached.data;area=cached.area;step=cached.step;editing=cached.editing
        // A antiga revisão agora é o primeiro grupo de perguntas acrescentadas.
        if(cached.version===2)editing=false
        if(!cached.version){
          // Uma concordância anterior se refere à proposta que a pessoa leu.
          for(const q of items.filter(item=>item.legacy)){
            const prior=data[q.n]
            if(prior?.choice?.[0]==='Concordo'){
              prior.choice=['Quero ajustar']
              prior.note=[q.legacy,prior.note].filter(Boolean).join('\n')
            }
          }
          editing=false
        }
      }
    }catch{}
    nav.append(make('div','navintro','Planejamento da turma'))
    sections.forEach(([name],i)=>{
      const item=btn('','etapa',()=>{editing=false;go(i)})
      const marker=make('span','marcador')
      if(i!==reviewStep)marker.append(make('span','',num(i+1)))
      addIcon(marker,tick)
      item.append(marker,make('span','',name))
      if(i===reviewStep)item.classList.add('final')
      nav.append(item)
    })
    $('footer').hidden=nav.hidden=menu.hidden=$('#andar').hidden=false
    go(step,true)
  }catch{
    display.replaceChildren(make('h1','','Não foi possível abrir'),make('p','orientacao','Verifique a conexão e abra o convite em uma versão recente do navegador.'),btn('Tentar novamente','tentar',()=>location.reload()))
  }finally{
    display.removeAttribute('aria-busy')
  }
}
init()
