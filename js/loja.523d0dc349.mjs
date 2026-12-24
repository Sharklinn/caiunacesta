// Origem do visitante e link para a loja.

export function origem(query){
  const rede=new URLSearchParams(query).get('utm_source')?.trim().toLowerCase()
  return !rede?'direto':['youtube','tiktok','facebook','instagram'].includes(rede)?rede:'outra'
}

// Troca o ID de rastreamento da Amazon pelo da rede de origem, quando houver um em rastreio.json.
export function comOrigem(url,loja,rede,rastreio={}){
  const tag=loja==='Amazon'&&rastreio.amazon?.[rede]
  if(!url||!tag)return url
  const u=new URL(url)
  if(!u.searchParams.has('tag'))return url
  u.searchParams.set('tag',tag)
  return u.href
}

// Preenche o link de compra. Link de afiliado leva "sponsored". Só a vitrine local mede cliques.
export function destino(a,p,rede,nav=navigator,endpoint='/clique',rastreio={}){
  a.href=comOrigem(p.url,p.loja,rede,rastreio)??p.pagina
  a.rel=(p.url?'sponsored ':'')+'nofollow noreferrer'
  a.textContent='Ver na '+p.loja
  a.setAttribute?.('aria-label',`Ver ${p.nome} na ${p.loja}`)
  if(!endpoint)return
  const medir=()=>{
    const body=JSON.stringify({id:p.id,rede})
    if(!nav.sendBeacon?.(endpoint,body))fetch(endpoint,{method:'POST',body,keepalive:true}).catch(()=>{})
  }
  a.onclick=medir
  a.onauxclick=e=>{if(e.button===1)medir()}
}

// Com foto oficial (imagem + alt) vai para a grade; sem foto, para a lista lateral.
// Para a Amazon subir para a grade, basta preencher "imagem" e "alt" no catalogo.json.
export const temFoto=p=>Boolean(p.imagem&&p.alt?.trim())
export function agrupar(lista){
  const fotos=[],semFoto=[]
  for(const p of lista)(temFoto(p)?fotos:semFoto).push(p)
  return {fotos,semFoto}
}
