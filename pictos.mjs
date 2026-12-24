// Ilustrações da vitrine no estilo do Kit 02 Caiu na Cesta: traço papel sobre petróleo,
// faixa e "achado" (quadradinho) em lima. Esquemáticas: não reproduzem fotos das lojas.
const P='#FBF7EE',L='#C6F135'
const traco=d=>`<path d="${d}" fill="none" stroke="${P}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`
const cheio=(d,cor=P)=>`<path d="${d}" fill="${cor}"/>`
const achado=(x,y,r=14)=>`<rect x="${x-r}" y="${y-r}" width="${2*r}" height="${2*r}" rx="${r*.42}" fill="${L}" transform="rotate(-18 ${x} ${y})"/>`
const faixa=`<rect x="0" y="150" width="320" height="22" fill="${L}"/>`

export const PICTOS={
  notebook:traco('M70 150 L110 96 M250 150 L210 96 M96 112 H224')+traco('M118 96 L96 30 H236 L214 96 Z')+traco('M60 96 H262'),
  celular:traco('M110 150 L160 104 L210 150')+traco('M160 104 L176 74')+cheio('M160 14 h52 a10 10 0 0 1 10 10 v80 a10 10 0 0 1 -10 10 h-52 a10 10 0 0 1 -10 -10 v-80 a10 10 0 0 1 10 -10Z')+cheio('M176 22 h20 v6 h-20Z','#0E3A40'),
  pia:traco('M60 150 V110 H262 V150')+traco('M96 110 V58 a16 16 0 0 1 32 0 V110')+cheio('M104 30 h16 v14 h-16Z')+traco('M150 110 V78 H230 V110')+cheio('M160 64 h56 a6 6 0 0 1 6 6 v8 h-68 v-8 a6 6 0 0 1 6 -6Z',L),
  gaveta:traco('M46 150 V54 H274 V150')+traco('M70 76 H150 V120 H70 Z')+traco('M170 76 H250 V100 H170 Z')+traco('M170 116 H206 V138 H170 Z M218 116 H250 V138 H218 Z'),
  gancho:traco('M128 36 H192 V96 H128 Z')+traco('M160 96 V120 a22 22 0 0 0 44 0 V110')+traco('M70 150 V36')+cheio('M150 54 h20 v8 h-20Z',L),
  caixa:traco('M80 150 V70 L160 40 L240 70 V150')+traco('M80 70 L160 100 L240 70 M160 100 V150'),
}

export function ilustracao(chave){
  return `<svg viewBox="0 0 320 190" aria-hidden="true"><rect width="320" height="190" fill="#0E3A40"/>${faixa}${PICTOS[chave]}${achado(284,38)}</svg>`
}
