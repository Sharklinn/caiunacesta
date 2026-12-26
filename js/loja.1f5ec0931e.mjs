// Origem do visitante e link para a loja.

export function origem(query){
  const rede=new URLSearchParams(query).get('utm_source')?.trim().toLowerCase()
  return !rede?'direto':['youtube','tiktok','facebook','instagram'].includes(rede)?rede:'outra'
}

export function canal(query,ref){
  const utm=origem(query)
  if(utm!=='direto')return 'utm-'+utm
  try{
    const host=new URL(ref).hostname
    if(host===location.hostname)return 'direto'
    for(const nome of ['youtube','instagram','facebook','tiktok','google']){
      if(host===nome+'.com'||host.endsWith('.'+nome+'.com'))return 'ref-'+nome
    }
    return 'ref-outra'
  }catch{return 'direto'}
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

// Preenche o link de compra. Link de afiliado leva "sponsored".
export function destino(a,p,rede,nav=navigator,endpoint='/clique',rastreio={}){
  a.href=comOrigem(p.url,p.loja,rede,rastreio)??p.pagina
  a.rel=(p.url?'sponsored ':'')+'nofollow noreferrer'
  a.textContent='Ver na '+p.loja
  a.setAttribute?.('aria-label',`Ver ${p.nome} na ${p.loja}`)
  if(!endpoint)return
  if(typeof endpoint==='function'){
    const registrar=e=>{if(e.isTrusted&&!e.defaultPrevented)endpoint(p.id)}
    a.onclick=registrar
    a.onauxclick=e=>{if(e.button===1)registrar(e)}
    return
  }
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
