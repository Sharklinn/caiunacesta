export function origem(query){
  const rede=new URLSearchParams(query).get('utm_source')?.trim().toLowerCase()
  return !rede?'direto':['youtube','tiktok','facebook','instagram'].includes(rede)?rede:'outra'
}
export const numero=v=>'#'+String(v).padStart(3,'0')
// Leva direto à loja. Registra o clique só quando há um endpoint (vitrine local).
// Troca o ID de rastreamento da Amazon pelo da rede de origem, quando houver um.
export function comOrigem(url,loja,rede,rastreio={}){
  const tag=loja==='Amazon'&&rastreio.amazon?.[rede]
  if(!url||!tag)return url
  const u=new URL(url)
  if(!u.searchParams.has('tag'))return url
  u.searchParams.set('tag',tag)
  return u.href
}
export function destino(a,p,rede,nav=navigator,endpoint='/clique',rastreio={}){
  a.href=comOrigem(p.url,p.loja,rede,rastreio)??p.pagina
  a.rel=(p.url?'sponsored ':'')+'nofollow noreferrer'
  a.textContent='Ver na '+p.loja
  a.setAttribute?.('aria-label',`Ver ${p.nome} na ${p.loja}`)
  if(!endpoint)return
  function medir(){
    const body=JSON.stringify({id:p.id,rede})
    if(!nav.sendBeacon?.(endpoint,body))
      fetch(endpoint,{method:'POST',body,keepalive:true}).catch(()=>{})
  }
  a.onclick=medir
  a.onauxclick=e=>{if(e.button===1)medir()}
}
const normalizar=s=>s.normalize('NFD').replace(/\p{M}/gu,'').trim().toLowerCase()
export function filtrar(lista,{busca='',categoria='',faixa='',loja=''}){
  const q=normalizar(busca).replace(/^(?:video|achado)?\s*(?:n[oº°]\.?)?\s*#?\s*0*/,'')
  const so=/^\d+$/.test(q) // número procura só o código do vídeo, não "3M" no nome
  return lista.filter(p=>(!q||String(p.video)===q||!so&&normalizar(p.nome).includes(q))&&
    (!categoria||p.categoria===categoria)&&(!loja||loja===p.loja)&&
    (!faixa||(faixa==='mais'?p.preco>10000:p.preco<=Number(faixa)*100)))
}
const brl=c=>(c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
const data=d=>d.split('-').reverse().slice(0,2).join('/')
const compacto=n=>n.toLocaleString('pt-BR',{notation:'compact',maximumFractionDigits:1})
export const rotuloNumero=v=>'achado nº '+String(v).padStart(3,'0')

const $=s=>document.querySelector(s)
// Monta um card. A foto é o elemento principal; sem foto (ou se ela falhar), o card vira
// um cartão tipográfico com o número grande, sem buraco nem ícone genérico.
function card(p,{rede,endpoint,rastreio,destaque=false}){
  const el=$('#tpl-card').content.firstElementChild.cloneNode(true)
  const q=s=>el.querySelector(s)
  const foto=q('.foto'),img=q('.foto img')
  foto.dataset.num=String(p.video).padStart(3,'0')
  // Sem foto: se o produto tem uma ficha (medida ou nota da página da loja), ela vira o
  // destaque do card; senão, o número do achado. Para trocar por foto, basta preencher
  // "imagem" e "alt" no catalogo.json.
  const semFoto=()=>{
    img.remove();el.classList.add('sem-foto')
    if(!p.ficha)return
    el.classList.add('com-ficha')
    const f=document.createElement('div');f.className='ficha'
    for(const [cls,txt] of [['ficha-grande',p.ficha.grande],['ficha-leg',p.ficha.legenda],['ficha-loja',p.loja.toLowerCase()]]){
      const s=document.createElement('span');s.className=cls;s.textContent=txt;f.append(s)}
    foto.append(f)
  }
  if(p.imagem){
    if(p.imagem.startsWith('img/')){
      const b=p.imagem.replace('-800.webp',''),v=p.versao?'?v='+p.versao:''
      img.srcset=`${b}-400.webp${v} 400w, ${b}-800.webp${v} 800w`
      img.sizes=destaque?'(min-width: 52rem) 34rem, 92vw':'(min-width: 52rem) 16rem, 46vw'
    }
    img.src=p.imagem+(p.versao?'?v='+p.versao:'')
    img.alt=p.alt
    img.width=800;img.height=800
    if(p.credito){const c=document.createElement('span');c.className='credito';c.textContent='foto: '+p.credito;foto.append(c)}
    if(destaque){img.loading='eager';img.fetchPriority='high'}else img.loading='lazy'
    img.onload=()=>img.classList.add('ok')
    img.onerror=semFoto
    if(img.complete&&img.naturalWidth)img.classList.add('ok')
  }else semFoto()
  q('.num').textContent=rotuloNumero(p.video)
  q('.nome').textContent=p.nome
  q('.nome').title=p.nome
  q('.desc').textContent=p.descricao
  if(p.detalhe)q('.detalhe').innerHTML='<b>Olho no detalhe:</b> '
  q('.detalhe').append(p.detalhe??'')
  if(!p.detalhe)q('.detalhe').remove()
  q('.loja').textContent=p.loja
  q('.loja').dataset.loja=p.loja.toLowerCase()
  q('.preco').textContent=p.exibirPreco?brl(p.preco):'preço na loja'
  if(p.exibirPreco)q('.preco').title=`Preço conferido em ${data(p.precoConferido)}. Pode mudar.`
  if(p.prova){
    const pv=q('.prova')
    // Nota arredondada para baixo (4,95 vira 4,9): nunca mostrar mais do que a loja mostra.
    const nota=Math.floor(p.prova.nota*10)/10
    pv.innerHTML='<span aria-hidden="true">★</span> '
    pv.append(`${nota.toLocaleString('pt-BR',{minimumFractionDigits:1})} · ${compacto(p.prova.qtd)} ${p.prova.rotulo}`)
    pv.setAttribute('aria-label',`Nota ${p.prova.nota.toLocaleString('pt-BR')} de 5, ${p.prova.qtd.toLocaleString('pt-BR')} ${p.prova.rotulo} na ${p.loja}`)
  }else q('.prova').remove()
  const a=q('.ir'),alvo=p.url??p.pagina
  if(alvo){
    destino(a,p,rede,navigator,endpoint,rastreio)
    a.target='_blank'
    a.innerHTML=`<span>Ver na ${p.loja}</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 11 11 5M6 5h5v5"/></svg>`
  }else{
    const b=document.createElement('button')
    b.className='ir';b.type='button';b.textContent='Prévia'
    b.onclick=()=>{$('#demo h2').textContent=rotuloNumero(p.video)+' · '+p.nome;$('#demo p').textContent='Produto de demonstração, ainda sem link.';$('#demo').showModal()}
    a.replaceWith(b)
  }
  if(destaque)el.classList.add('grande')
  return el
}

// Link direto com ?achado=: decide antes de os dados chegarem que o destaque não aparece,
// para a área reservada a ele não sumir depois (layout shift).
if(typeof document!=='undefined'&&new URLSearchParams(location.search).get('achado'))
  document.documentElement.dataset.busca=''
function alternador(atual){
  const nav=document.createElement('nav')
  nav.setAttribute('aria-label','Dados de teste (só local)')
  nav.style.cssText='position:fixed;bottom:12px;left:50%;transform:translateX(-50%);z-index:9;display:flex;gap:2px;padding:3px;background:#e5e5e5;border-radius:10px;font:12px system-ui'
  for(const [v,t] of [['','Demo'],['pior','Pior caso'],['vazio','Vazio'],['um','Um'],['cem','120']]){
    const a=document.createElement('a')
    const q=new URLSearchParams(location.search);v?q.set('dados',v):q.delete('dados')
    a.href='?'+q;a.textContent=t
    a.style.cssText=`padding:5px 9px;border-radius:8px;color:#111;text-decoration:none;${(atual??'')===v?'background:#fff':''}`
    nav.append(a)
  }
  document.body.append(nav)
}
// Regra de agrupamento: com foto oficial (imagem + alt), vai para a grade de cards grandes;
// sem foto, vai para a lista lateral. Para a Amazon subir para a grade, basta preencher
// "imagem" e "alt" no catalogo.json.
export const temFoto=p=>Boolean(p.imagem&&p.alt?.trim())
export function agrupar(lista){
  const fotos=[],semFoto=[]
  for(const p of lista)(temFoto(p)?fotos:semFoto).push(p)
  return {fotos,semFoto}
}
// Linha da lista sem foto: número, nome, dado real em destaque, prova social e botão.
function linha(p,{rede,endpoint,rastreio}){
  const el=$('#tpl-linha').content.firstElementChild.cloneNode(true)
  const q=s=>el.querySelector(s)
  q('.linha-num').textContent=String(p.video).padStart(3,'0')
  q('.linha-num').setAttribute('aria-label','achado número '+p.video)
  q('.linha-nome').textContent=p.nome
  const dado=q('.linha-dado')
  if(p.ficha){const b=document.createElement('b');b.textContent=p.ficha.grande;dado.append(b,' '+p.ficha.legenda)}
  else dado.textContent=p.descricao
  if(p.prova){
    const nota=Math.floor(p.prova.nota*10)/10
    q('.linha-prova').innerHTML='<span aria-hidden="true">★</span> '
    q('.linha-prova').append(`${nota.toLocaleString('pt-BR',{minimumFractionDigits:1})} · ${compacto(p.prova.qtd)} ${p.prova.rotulo}`)
    q('.linha-prova').setAttribute('aria-label',`Nota ${p.prova.nota.toLocaleString('pt-BR')} de 5, ${p.prova.qtd.toLocaleString('pt-BR')} ${p.prova.rotulo} na ${p.loja}`)
  }else q('.linha-prova').remove()
  const a=q('.linha-ir')
  if(p.url??p.pagina){
    destino(a,p,rede,navigator,endpoint,rastreio)
    a.target='_blank'
    a.innerHTML=`<span>Ver na ${p.loja}</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 11 11 5M6 5h5v5"/></svg>`
  }else a.remove()
  return el
}

async function iniciar(){
  const rede=origem(location.search)
  const endpoint=document.body.dataset.cliques||''
  // break-ui: só na vitrine local (endpoint de cliques presente), troca os dados na origem.
  const dados=endpoint&&new URLSearchParams(location.search).get('dados')
  if(endpoint)alternador(dados)
  const [lista,rastreio]=await Promise.all([
    fetch(dados?`fixtures/${dados}.json`:'catalogo.e1afb08828.json').then(r=>r.json()),
    fetch('rastreio.790c184d6d.json').then(r=>r.ok?r.json():{}).catch(()=>({}))])
  const ctx={rede,endpoint,rastreio}
  const plural=n=>`${n} ${new Intl.PluralRules('pt-BR').select(n)==='one'?'achado':'achados'}`
  const {fotos,semFoto}=agrupar(lista)
  if(!lista.length){
    document.documentElement.classList.add('cesta-vazia','carregado')
    $('#categorias').hidden=true
    $('#sem-foto').hidden=true
    const v=$('#vazio');v.hidden=false
    v.innerHTML='A cesta tá vazia agora. <b>Volta daqui a pouco</b> que achadinho novo cai toda semana.'
    return
  }
  const [dia,...resto]=fotos
  const destaque=$('#destaque')
  const ul=document.createElement('ul');ul.className='grade-destaque'
  if(dia)ul.append(card(dia,{...ctx,destaque:true}));destaque.append(ul)
  if(!dia)document.documentElement.classList.add('sem-destaque')
  // Montados uma vez; filtrar só reordena e esconde (sem recriar imagens nem pular layout).
  const cards=new Map(fotos.map(p=>[p.id,card(p,ctx)]))
  const linhas=new Map(semFoto.map(p=>[p.id,linha(p,ctx)]))
  const grade=$('#grade'),listaSem=$('#lista-sem-foto')
  // interrupt-ui: tudo fica montado na ordem do catálogo e o filtro só liga e desliga hidden.
  // Reinserir nós reiniciaria a animação de entrada do zero no meio do caminho.
  grade.append(...cards.values());listaSem.append(...linhas.values())
  let categoria='',todos=false
  const LIMITE=8
  const verMais=$('#ver-mais')
  verMais.onclick=()=>{todos=true;mostrar();listaSem.querySelectorAll('.linha:not([hidden])')[LIMITE]?.querySelector('a')?.focus()}
  const input=$('#q'),limpar=$('#limpar')
  function mostrar(){
    const busca=input.value.trim()
    const ativo=Boolean(busca||categoria)
    const achados=ativo?filtrar(lista,{busca,categoria}):lista
    const g=agrupar(achados)
    const naGrade=ativo?g.fotos:resto
    const naGradeIds=new Set(naGrade.map(p=>p.id)),naListaIds=new Set(g.semFoto.map(p=>p.id))
    for(const [id,el] of cards)el.hidden=!naGradeIds.has(id)
    // Lista longa (break-ui): sem busca, mostra os 8 primeiros e um botão para o resto.
    let mostrados=0
    for(const [id,el] of linhas){
      const entra=naListaIds.has(id)&&(ativo||todos||mostrados<LIMITE)
      if(entra)mostrados++
      el.hidden=!entra
    }
    const sobra=g.semFoto.length-mostrados
    verMais.hidden=sobra<=0
    verMais.textContent=`Ver mais ${sobra} ${sobra===1?'achado':'achados'} sem foto`
    destaque.hidden=ativo||!dia
    if(!ativo)delete document.documentElement.dataset.busca
    limpar.hidden=!busca
    $('.lista').hidden=naGrade.length===0
    $('#sem-foto').hidden=g.semFoto.length===0
    $('#vazio').hidden=achados.length>0
    $('#contagem').textContent=g.fotos.length?plural(g.fotos.length)+' com foto':''
    $('#contagem-sem').textContent=g.semFoto.length?plural(g.semFoto.length):''
    $('#titulo-lista').textContent=ativo?'Achei aqui':'Tá na cesta'
    for(const b of document.querySelectorAll('#categorias button'))b.setAttribute('aria-pressed',String(b.value===categoria))
  }
  for(const cat of ['',...new Set(lista.map(p=>p.categoria))]){
    const b=document.createElement('button')
    b.type='button';b.value=cat;b.textContent=cat||'Tudo'
    b.onclick=()=>{categoria=cat;mostrar()}
    $('#categorias').append(b)
  }
  input.oninput=mostrar
  $('.busca').onsubmit=e=>{e.preventDefault();input.blur()}
  limpar.onclick=()=>{input.value='';mostrar();input.focus()}
  const pedida=new URLSearchParams(location.search).get('achado')
  if(pedida)input.value=pedida
  mostrar()
  document.documentElement.classList.add('carregado')
  // Entrada única (choreograph): o achado do dia lidera, a primeira fileira vem logo atrás.
  // A lista sem foto não entra: ela é apoio e já aparece pronta.
  if(!pedida){
    const [g1,g2]=[...grade.children].filter(el=>!el.hidden)
    const elenco=[[ul.firstElementChild,0,10],[g1,60,6],[g2,100,6]]
    for(const [el,atraso,sobe] of elenco){
      if(!el)continue
      el.style.setProperty('--atraso',atraso+'ms');el.style.setProperty('--sobe',sobe+'px')
      el.classList.add('entrada')
      el.addEventListener('animationend',()=>el.classList.remove('entrada'),{once:true})
    }
  }
}
if(typeof document!=='undefined')iniciar().catch(()=>{const v=document.querySelector('#vazio');v.hidden=false;v.textContent='Não deu pra carregar a cesta agora. Tenta recarregar a página.'})
