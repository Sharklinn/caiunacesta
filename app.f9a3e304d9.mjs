// Vitrine Caiu na Cesta: monta os cards (com foto) e a lista (sem foto), busca e filtros.
import {buscar,maisParecido,trechos} from './js/busca.9dc5383879.mjs'
import {canal,origem,destino,agrupar} from './js/loja.1f5ec0931e.mjs'

const $=s=>document.querySelector(s)
const brl=c=>(c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
const compacto=n=>n.toLocaleString('pt-BR',{notation:'compact',maximumFractionDigits:1})
const plural=(n,um,varios)=>`${n} ${n===1?um:varios}`
const LIMITE_LISTA=8

// Nota arredondada para baixo (4,95 vira 4,9): nunca mostrar mais do que a loja mostra.
function prova(el,p){
  if(!p.prova)return el.remove()
  const nota=Math.floor(p.prova.nota*10)/10
  el.innerHTML='<span aria-hidden="true">★</span> '
  el.append(`${nota.toLocaleString('pt-BR',{minimumFractionDigits:1})} · ${compacto(p.prova.qtd)} ${p.prova.rotulo}`)
  el.setAttribute('aria-label',`Nota ${p.prova.nota.toLocaleString('pt-BR')} de 5, ${p.prova.qtd.toLocaleString('pt-BR')} ${p.prova.rotulo} na ${p.loja}`)
}
// Escreve o nome destacando o trecho que casou com a busca.
function marcar(el,nome,busca){
  el.replaceChildren()
  let i=0
  for(const [a,b] of trechos(nome,busca)){
    el.append(nome.slice(i,a))
    const m=document.createElement('mark');m.textContent=nome.slice(a,b);el.append(m)
    i=b
  }
  el.append(nome.slice(i))
}
function botao(a,p,ctx){
  if(!(p.url??p.pagina))return a.remove()
  destino(a,p,ctx.rede,navigator,ctx.endpoint,ctx.rastreio)
  a.innerHTML=`<span>Ver na ${p.loja}</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 11 11 5M6 5h5v5"/></svg>`
}

// Endereço próprio de cada achado, pelo nome (?achado=<slug>): dá pra abrir e compartilhar sem passar pela busca.
function endereco(p){
  const a=document.createElement('a')
  a.className='endereco';a.href='?achado='+encodeURIComponent(p.id);a.textContent=p.nome
  return a
}

// O detalhe que vale olhar antes de comprar (medida, limite, tamanho), quando houver.
function detalhe(el,p){
  if(!p.detalhe)return el.remove()
  el.innerHTML='<b>Olho no detalhe:</b> ';el.append(p.detalhe)
}

// Card com foto. Se a foto falhar, mostra a ficha (dado da loja) no lugar, sem buraco.
function card(p,ctx,grande=false){
  const el=$('#tpl-card').content.firstElementChild.cloneNode(true)
  const q=s=>el.querySelector(s)
  const foto=q('.foto'),img=q('img')
  const b=p.imagem.replace('-800.webp',''),v=p.versao?'?v='+p.versao:''
  if(p.imagem.startsWith('img/')){
    img.srcset=`${b}-400.webp${v} 400w, ${b}-800.webp${v} 800w`
    img.sizes=grande?'(min-width: 52rem) 16rem, 38vw':'(min-width: 52rem) 14rem, 46vw'
  }
  Object.assign(img,{src:p.imagem+v,alt:p.alt,width:800,height:800,loading:grande?'eager':'lazy'})
  if(grande)img.fetchPriority='high'
  img.onload=()=>img.classList.add('ok')
  img.onerror=()=>{img.remove();el.classList.add('sem-foto');foto.dataset.ficha=p.ficha?.grande??p.categoria}
  if(img.complete&&img.naturalWidth)img.classList.add('ok')
  if(p.credito){const c=document.createElement('span');c.className='credito';c.textContent='foto: '+p.credito;foto.append(c)}
  q('.nome').append(endereco(p))
  q('.nome').title=p.nome
  q('.desc').textContent=p.descricao
  detalhe(q('.detalhe'),p)
  prova(q('.prova'),p)
  q('.loja').textContent=p.loja
  q('.loja').dataset.loja=p.loja.toLowerCase()
  // Preço só com a data em que foi conferido; sem conferência, quem diz o preço é a loja.
  if(p.exibirPreco){
    const dia=p.precoConferido.split('-').reverse().slice(0,2).join('/')
    q('.preco').innerHTML=`${brl(p.preco)}<small>conferido em ${dia}</small>`
  }else q('.preco').textContent='preço na loja'
  botao(q('.ir'),p,ctx)
  if(grande)el.classList.add('grande')
  return el
}
// Linha da lista sem foto: dado real em destaque, nome, prova social e botão.
function linha(p,ctx){
  const el=$('#tpl-linha').content.firstElementChild.cloneNode(true)
  const q=s=>el.querySelector(s)
  const dado=q('.linha-dado')
  dado.textContent=p.ficha?.grande??p.categoria
  if(p.ficha?.legenda){const s=document.createElement('small');s.textContent=p.ficha.legenda;dado.append(s)}
  q('.linha-nome').append(endereco(p))
  q('.linha-leg').textContent=p.descricao
  detalhe(q('.linha-detalhe'),p)
  prova(q('.linha-prova'),p)
  botao(q('.linha-ir'),p,ctx)
  return el
}

// Brilho lima que segue o ponteiro no card (só mouse; no toque não existe hover).
function brilho(raiz){
  if(!matchMedia('(hover: hover) and (pointer: fine)').matches)return
  let alvo=null,x=0,y=0,quadro=0
  raiz.addEventListener('pointermove',e=>{
    alvo=e.target.closest('.card');if(!alvo)return
    const r=alvo.getBoundingClientRect();x=e.clientX-r.left;y=e.clientY-r.top
    quadro||=requestAnimationFrame(()=>{quadro=0;alvo?.style.setProperty('--mx',x+'px');alvo?.style.setProperty('--my',y+'px')})
  })
}

// Link dos vídeos: ?achado=<slug>. Links antigos com número viram slug em silêncio.
async function pedido(lista){
  const q=new URLSearchParams(location.search),v=q.get('achado')?.trim()
  if(!v)return null
  let slug=v
  if(/^\d+$/.test(v)){
    const legado=await fetch('legado.dce6dea06f.json').then(r=>r.ok?r.json():{}).catch(()=>({}))
    slug=legado[String(Number(v))]
    if(slug){q.set('achado',slug);history.replaceState(null,'','?'+q)}
  }
  return lista.find(p=>p.id===slug)??null
}

function medicao(endpoint){
  const rede=canal(location.search,document.referrer)
  let ativo=false,visitou=false,clicou=false
  const aviso=document.createElement('div')
  aviso.className='publi'
  const texto=document.createElement('span')
  texto.textContent='Podemos contar esta visita e saídas por origem, produto e loja para melhorar a vitrine? Sem cookies de medição. Detalhes no rodapé. '
  const sim=document.createElement('button'),nao=document.createElement('button')
  sim.textContent='Permitir'
  nao.textContent='Recusar'
  aviso.append(texto,sim,' ',nao)
  $('.publi').after(aviso)
  $('.combinado li:last-child').textContent='Privacidade · Com sua permissão nesta página, a Caiu na Cesta soma visitas e cliques por dia, origem, produto e loja com limpeza dos dias anteriores aos últimos 90 a cada evento. Usamos ChatGPT Sites e Cloudflare, que recebem o IP na conexão. O contador não o grava. Sem cookies de medição. Mude sua escolha acima ou fale conosco por DM. As lojas têm políticas próprias.'
  function enviar(evento){
    fetch(endpoint,{method:'POST',body:JSON.stringify({rede,...evento}),keepalive:true,
      credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'}).catch(()=>{})
  }
  function escolha(valor){
    ativo=valor
    sim.hidden=ativo
    nao.textContent=ativo?'Parar medição':'Recusar'
    nao.hidden=!ativo
    texto.textContent=ativo?'Medição ativa nesta página. ':'Medição desligada. '
    if(ativo&&!visitou){visitou=true;enviar({tipo:'visita'})}
  }
  sim.onclick=()=>escolha(true)
  nao.onclick=()=>escolha(false)
  return id=>{
    if(!ativo)return
    enviar({tipo:'saida',id,primeiro:!clicou})
    clicou=true
  }
}

async function iniciar(){
  const endpoint=document.body.dataset.cliques||''
  // Só na vitrine local: dados de teste do break-ui (?dados=pior|vazio|um|cem).
  const dados=endpoint==="/clique"&&new URLSearchParams(location.search).get('dados')
  if(dados)import('./js/dev.mjs').then(m=>m.alternador(dados))
  const [lista,rastreio]=await Promise.all([
    fetch(dados?`fixtures/${dados}.json`:'catalogo.dc49551057.json').then(r=>r.json()),
    fetch('rastreio.790c184d6d.json').then(r=>r.ok?r.json():{}).catch(()=>({}))])
  const ctx={rede:origem(location.search),endpoint,rastreio}
  if(endpoint.startsWith('https://'))ctx.endpoint=medicao(endpoint)
  // Antes de montar: link antigo resolve o slug sem pintar a vitrine inteira no meio.
  const alvo=await pedido(lista)
  const raiz=document.documentElement
  $('#contador-n').textContent=lista.length
  if(!lista.length){
    raiz.classList.add('cesta-vazia','carregado')
    const v=$('#vazio');v.hidden=false
    v.innerHTML='<p>A cesta tá vazia agora. <b>Volta daqui a pouco</b> que achadinho novo cai toda semana.</p>'
    return
  }
  const {fotos,semFoto}=agrupar(lista)
  const [dia,...resto]=fotos
  const destaque=$('#destaque'),ul=document.createElement('ul')
  ul.className='grade-destaque'
  if(dia)ul.append(card(dia,ctx,true))
  else raiz.classList.add('sem-destaque')
  destaque.append(ul)
  // Tudo montado uma vez, na ordem do catálogo: filtrar só liga e desliga "hidden"
  // (reinserir nós reiniciaria a animação de entrada no meio).
  const cards=new Map(fotos.map(p=>[p.id,card(p,ctx)]))
  const linhas=new Map(semFoto.map(p=>[p.id,linha(p,ctx)]))
  const grade=$('#grade'),listaSem=$('#lista-sem-foto')
  grade.append(...cards.values());listaSem.append(...linhas.values())
  brilho($('.principal'))

  const input=$('#q'),limpar=$('#limpar'),verMais=$('#ver-mais')
  let categoria='',todos=false
  const computador=matchMedia('(min-width: 52rem)')
  function mostrar(){
    const busca=input.value.trim(),ativo=Boolean(busca||categoria)
    const achados=ativo?buscar(lista,{busca,categoria}):lista
    const g=agrupar(achados),naGrade=ativo?g.fotos:resto
    const posicao=new Map(naGrade.map((p,i)=>[p.id,i]))
    // na busca, a grade segue a relevância (order), sem reinserir nós
    for(const [id,el] of cards){el.hidden=!posicao.has(id);el.style.order=ativo?posicao.get(id)??'':''}
    // no computador, o 4º card de cada 5 (na ordem em que aparece) é largo e quebra o ritmo das 3 colunas
    for(const [id,el] of cards)el.classList.toggle('larga',computador.matches&&posicao.get(id)%5===3)
    let mostrados=0
    const naLista=new Set(g.semFoto.map(p=>p.id))
    for(const [id,el] of linhas){
      const entra=naLista.has(id)&&(ativo||todos||mostrados<LIMITE_LISTA)
      if(entra)mostrados++
      el.hidden=!entra
    }
    const sobra=g.semFoto.length-mostrados
    verMais.hidden=sobra<=0
    verMais.textContent=`Ver mais ${plural(sobra,'achado','achados')}`
    for(const p of achados){
      const el=cards.get(p.id)??linhas.get(p.id)
      if(el)marcar(el.querySelector('.endereco'),p.nome,busca)
    }
    destaque.hidden=ativo||!dia
    if(!ativo)delete raiz.dataset.busca
    limpar.hidden=!busca
    $('#titulo-lista').innerHTML=ativo?'Achei aqui. <span>Pra ver de perto.</span>':'Tá na cesta. <span>Pra ver de perto.</span>'
    $('#contagem').textContent=g.fotos.length?plural(g.fotos.length,'achado','achados'):''
    $('#contador-n').textContent=ativo?`${achados.length} de ${lista.length}`:lista.length
    $('#contador-txt').textContent=ativo?'na cesta':'achados na cesta'
    vazio(achados.length===0,busca)
    for(const b of document.querySelectorAll('#categorias button'))b.setAttribute('aria-pressed',String(b.value===categoria))
  }
  // Sem resultado: sugere o mais parecido, com um botão que já faz a busca.
  function vazio(sim,busca){
    const v=$('#vazio');v.hidden=!sim
    if(!sim)return
    const p=busca&&maisParecido(lista,busca)
    v.innerHTML='<span class="plim-vazio" aria-hidden="true"></span><p></p>'
    const t=v.querySelector('p')
    t.append(busca?`Não achei “${busca}” na cesta.`:'Nada nessa categoria ainda.')
    if(p){
      const b=document.createElement('button');b.type='button';b.className='sugestao'
      b.textContent=`Será que é ${p.nome}?`
      b.onclick=()=>{input.value=p.nome;categoria='';mostrar();input.focus()}
      t.append(' ',b)
    }
  }
  for(const cat of ['',...new Set(lista.map(p=>p.categoria))]){
    const b=document.createElement('button')
    b.type='button';b.value=cat;b.textContent=cat||'Tudo'
    b.onclick=()=>{categoria=cat;mostrar()}
    $('#categorias').append(b)
  }
  computador.addEventListener('change',mostrar)
  input.oninput=mostrar
  $('.busca').onsubmit=e=>{e.preventDefault();input.blur()}
  limpar.onclick=()=>{input.value='';mostrar();input.focus()}
  verMais.onclick=()=>{todos=true;mostrar();listaSem.querySelectorAll('.linha:not([hidden])')[LIMITE_LISTA]?.querySelector('a')?.focus()}
  if(alvo)input.value=alvo.nome
  mostrar()
  raiz.classList.add('carregado')
  // Entrada única: o achado do dia lidera, a primeira fileira vem logo atrás.
  if(!alvo){
    const [g1,g2]=[...cards.values()].filter(el=>!el.hidden)
    for(const [el,atraso,sobe] of [[dia&&ul,0,10],[g1,60,6],[g2,100,6]]){
      if(!el)continue
      el.style.setProperty('--atraso',atraso+'ms');el.style.setProperty('--sobe',sobe+'px')
      el.classList.add('entrada')
      el.addEventListener('animationend',()=>el.classList.remove('entrada'),{once:true})
    }
  }
}
// Link com ?achado= decide antes dos dados que o destaque não aparece (evita layout shift).
if(typeof document!=='undefined'){
  if(new URLSearchParams(location.search).get('achado'))document.documentElement.dataset.busca=''
  iniciar().catch(()=>{const v=$('#vazio');v.hidden=false;v.textContent='Não deu pra carregar a cesta agora. Tenta recarregar a página.'})
}
