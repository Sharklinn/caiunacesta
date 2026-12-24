import {ilustracao} from './pictos.mjs'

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
  const q=normalizar(busca).replace(/^(?:video|achado)?\s*#?\s*0*/,'')
  const so=/^\d+$/.test(q) // número procura só o código do vídeo, não "3M" no nome
  return lista.filter(p=>(!q||String(p.video)===q||!so&&normalizar(p.nome).includes(q))&&
    (!categoria||p.categoria===categoria)&&(!loja||loja===p.loja)&&
    (!faixa||(faixa==='mais'?p.preco>10000:p.preco<=Number(faixa)*100)))
}
const brl=c=>(c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
const data=d=>d.split('-').reverse().slice(0,2).join('/')

const $=s=>document.querySelector(s)
async function iniciar(){
  const rede=origem(location.search)
  const endpoint=document.body.dataset.cliques||''
  const lista=await (await fetch('catalogo.json')).json()
  const rastreio=await fetch('rastreio.json').then(r=>r.ok?r.json():{}).catch(()=>({}))
  const grid=$('#lista'),hero=$('#hero'),dialog=$('dialog')
  $('#amazon').hidden=!lista.some(p=>p.loja==='Amazon'&&p.url)
  $('#aviso').hidden=!lista.some(p=>!p.url&&!p.pagina)
  $('#faixa').hidden=!lista.some(p=>p.exibirPreco)
  $('#loja').hidden=new Set(lista.map(p=>p.loja)).size<2
  function card(p,destaque){
    const el=$('template').content.firstElementChild.cloneNode(true)
    const find=s=>el.querySelector(s)
    if(destaque)el.classList.add('destaque')
    find('.foto').innerHTML=ilustracao(p.arte)
    find('h2').textContent=numero(p.video)+' '+p.nome
    find('p').textContent=p.descricao
    find('.preco').textContent=p.exibirPreco?brl(p.preco)+' em '+data(p.precoConferido)+'. Pode mudar.':'Confira preço e frete na loja.'
    const alvo=p.url??p.pagina
    find('small').textContent=alvo?(p.url?'Link de afiliado · ':'Loja · ')+new URL(alvo).host:'Demonstração'
    const acao=document.createElement(alvo?'a':'button')
    if(alvo)destino(acao,p,rede,navigator,endpoint,rastreio)
    else{
      acao.textContent='Prévia '+p.loja
      acao.onclick=()=>{
        $('dialog h2').textContent=numero(p.video)+' '+p.nome
        $('dialog p').textContent='Produto de demonstração. Ainda não há link para este item na '+p.loja+'.'
        dialog.showModal()
      }
    }
    find('.comprar').prepend(acao)
    return el
  }
  let categoria=''
  function mostrar(){
    const filtros={busca:$('input').value.trim(),categoria,faixa:$('#faixa').value,loja:$('#loja').value}
    const ativo=Object.values(filtros).some(Boolean)
    for(const b of document.querySelectorAll('#categorias button'))b.setAttribute('aria-pressed',String(categoria===b.value))
    $('#limpar').hidden=!ativo
    hero.hidden=ativo
    $('#titulo').textContent=ativo?'Resultados':'Mais achados'
    const itens=ativo?filtrar(lista,filtros):lista.slice(1)
    grid.replaceChildren(...itens.map(p=>card(p)))
    if(!itens.length)grid.textContent='Nenhum achado por aqui. Tente outro nome ou o número do vídeo.'
  }
  for(const cat of ['',...new Set(lista.map(p=>p.categoria))]){
    const b=document.createElement('button')
    b.textContent=cat||'Todos'
    b.value=cat
    b.onclick=()=>{categoria=cat;mostrar()}
    $('#categorias').append(b)
  }
  function limpar(){
    categoria=''
    $('input').value=$('#loja').value=$('#faixa').value=''
    mostrar()
  }
  $('#limpar').onclick=limpar
  $('input').oninput=$('#loja').onchange=$('#faixa').onchange=mostrar
  const busca=new URLSearchParams(location.search).get('achado')
  if(busca)$('input').value=busca
  if(lista.length)hero.append(card(lista[0],true))
  mostrar()
}
if(typeof document!=='undefined')iniciar().catch(()=>$('#lista').textContent='Falha ao carregar o catálogo.')
