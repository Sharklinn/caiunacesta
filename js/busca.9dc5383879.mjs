// Busca por nome, tolerante: sem acento, com erro de digitação e com sinônimos curtos.

export const normalizar=s=>String(s??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
const palavras=s=>normalizar(s).split(/[^a-z0-9]+/).filter(p=>p.length>1)

// O que a pessoa digita → palavras que aparecem nos produtos.
export const SINONIMOS={
  gaveta:['organizador','pote','cesto','divisoria'],
  pia:['dispenser','detergente','bucha','esponja','rodo'],
  cabo:['cabo','fio'],
  luz:['luminaria','lampada','led'],
  celular:['suporte','tablet'],
  notebook:['suporte','laptop'],
  parede:['gancho','adesivo'],
  pendurar:['gancho','varal'],
  roupa:['varal','lencol','cesto'],
  tempero:['pote','vidro'],
  secar:['varal','rodo'],
  organizar:['organizador','cesto','pote'],
}

// Distância de edição com transposição (Damerau), parando cedo acima do limite.
function distancia(a,b,limite){
  if(Math.abs(a.length-b.length)>limite)return limite+1
  const d=Array.from({length:a.length+1},(_,i)=>[i,...Array(b.length).fill(0)])
  for(let j=1;j<=b.length;j++)d[0][j]=j
  for(let i=1;i<=a.length;i++){
    let menor=Infinity
    for(let j=1;j<=b.length;j++){
      const custo=a[i-1]===b[j-1]?0:1
      d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+custo)
      if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1)
      menor=Math.min(menor,d[i][j])
    }
    if(menor>limite)return limite+1
  }
  return d[a.length][b.length]
}
const tolerancia=t=>t.length<5?0:t.length<8?1:2

// Quão bem uma palavra digitada casa com uma palavra do produto (0 = não casa).
function nota(t,p){
  if(t===p)return 3
  if(p.startsWith(t))return 2.5
  if(t.length>=3&&p.includes(t))return 2
  const lim=tolerancia(t)
  if(lim&&distancia(t,p.slice(0,t.length+lim),lim)<=lim)return 1.5
  return 0
}
const textoDo=p=>[p.categoria,p.descricao,p.detalhe,p.ficha?.legenda].join(' ')

// Pontua cada produto. Toda palavra digitada precisa casar com alguma coisa (ela mesma ou um sinônimo).
export function pontuar(lista,busca){
  const termos=palavras(busca)
  if(!termos.length)return lista.map(p=>({p,pontos:1}))
  return lista.map(p=>{
    const doNome=palavras(p.nome),doResto=palavras(textoDo(p))
    let pontos=0
    for(const t of termos){
      let melhor=0
      for(const q of [t,...(SINONIMOS[t]??[])]){
        const peso=q===t?1:.8 // o nome vale mais que a descrição
        for(const w of doNome)melhor=Math.max(melhor,nota(q,w)*peso*1.5)
        for(const w of doResto)melhor=Math.max(melhor,nota(q,w)*peso)
      }
      if(!melhor)return {p,pontos:0}
      pontos+=melhor
    }
    // nome exato primeiro; depois nome que começa com o que foi digitado
    const nome=normalizar(p.nome),frase=normalizar(busca).trim()
    if(nome===frase)pontos+=10
    else if(nome.startsWith(frase))pontos+=1
    return {p,pontos}
  })
}

// Resultado na ordem de relevância (empate: ordem do catálogo). Categoria filtra antes.
export function buscar(lista,{busca='',categoria=''}={}){
  const base=categoria?lista.filter(p=>p.categoria===categoria):lista
  if(!palavras(busca).length)return base
  return pontuar(base,busca).map((r,i)=>({...r,i})).filter(r=>r.pontos>0)
    .sort((a,b)=>b.pontos-a.pontos||a.i-b.i).map(r=>r.p)
}

// Sem resultado: o produto mais parecido, medido letra a letra contra o nome.
export function maisParecido(lista,busca){
  const q=normalizar(busca).replace(/[^a-z0-9]/g,'')
  if(!q)return null
  let melhor=null,menor=Infinity
  for(const p of lista)for(const w of palavras(p.nome)){
    const d=distancia(q,w.slice(0,q.length+1),q.length+1)
    if(d<menor){menor=d;melhor=p}
  }
  return menor<=Math.max(2,Math.floor(q.length/3))?melhor:null // longe demais: melhor não sugerir nada
}

// Trechos do nome que casaram com a busca, como [início, fim] no texto original.
export function trechos(nome,busca){
  const termos=palavras(busca).flatMap(t=>[t,...(SINONIMOS[t]??[])])
  if(!termos.length)return []
  // normaliza letra a letra, guardando onde cada letra estava no original
  let plano='',onde=[]
  for(let i=0;i<nome.length;i++){const c=normalizar(nome[i]);plano+=c;for(const _ of c)onde.push(i)}
  // marca a palavra inteira do produto que casou (inclusive com erro de digitação)
  const achados=[]
  for(const m of plano.matchAll(/[a-z0-9]+/g))
    if(termos.some(t=>nota(t,m[0])>0))achados.push([onde[m.index],onde[m.index+m[0].length-1]+1])
  return achados.sort((a,b)=>a[0]-b[0]).reduce((r,x)=>{const u=r.at(-1);u&&x[0]<=u[1]?u[1]=Math.max(u[1],x[1]):r.push(x);return r},[])
}
