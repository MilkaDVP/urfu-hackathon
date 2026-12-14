import Papa from 'papaparse'
export function parse(text){
  if(text.length>2000000) throw Error('Размер файла до 2 МБ.')
  const {data,errors}=Papa.parse(text.trim(),{skipEmptyLines:'greedy',delimitersToGuess:[',',';','\t']})
  const [names,...rows]=data.map(row=>row.map(x=>x.trim()))
  if(errors.length || !names || names.length<2 || names.length>60 || new Set(names).size!==names.length || names.some(n=>!n||n.length>80)|| rows.some(r=>r.length!==names.length)) throw Error('Проверьте разделители и заголовки. Нужно от 2 до 60 столбцов с разными именами.')
  if(rows.length<40||rows.length>5000) throw Error('Нужно от 40 до 5000 строк.')
  return {names,rows}
}
const missing=x=>/^(|na|n\/a|null|nan|\?)$/i.test(x)
const numeric=x=>Number(x.replace(',','.'))
export function inspect({rows,names}){
  return names.map((name,j)=>{
    const col=rows.map(r=>r[j]).filter(x=>!missing(x))
    const count=new Set(col).size
    return {name,binary:count===2&&col.length===rows.length,usable:count>1&&new Set(col.map(numeric)).size>1&&col.every(x=>Number.isFinite(numeric(x))&&Math.abs(numeric(x))<1e15)}
  })
}
const mean=a=>a.reduce((s,n)=>s+n,0)/a.length
function correlation(x,y){
  if(x.length<2)return null
  const mx=mean(x),my=mean(y)
  let xx=0,yy=0,xy=0
  for(let i=0;i<x.length;i++){
    const u=x[i]-mx,v=y[i]-my
    xx+=u*u;yy+=v*v;xy+=u*v
  }
  return xx&&yy?Math.max(-1,Math.min(1,xy/Math.sqrt(xx*yy))):null
}
// Descriptive view: use observed pairs only. No target, imputation or added controls.
export function associations({rows,names},features){
 const pairs=[]
 for(let a=0;a<features.length;a++)for(let b=a+1;b<features.length;b++){
  const i=features[a],j=features[b],x=[],y=[]
  for(const row of rows)if(!missing(row[i])&&!missing(row[j])){
   x.push(numeric(row[i]));y.push(numeric(row[j]))
  }
  pairs.push({i,j,a:names[i],b:names[j],r:correlation(x,y),n:x.length})
 }
 return pairs.sort((a,b)=>(b.r===null?-1:Math.abs(b.r))-(a.r===null?-1:Math.abs(a.r)))
}
export function fit({names,rows},target,features,trees=36,K=16,copy=null){
  const cols=inspect({names,rows})
  if(!cols[target]?.binary) throw Error('Выберите цель с двумя классами без пропусков.')
  if(!features.length||features.length>20||features.some(j=>j===target||!cols[j]?.usable))throw Error('Выберите от 1 до 20 числовых признаков.')
  let seed=241
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function shuffle(a){
    a=a.slice()
    for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
    return a
  }
  const y=rows.map(r=>+(r[target]===rows[0][target])),ids=rows.map((_,i)=>i),train=[],test=[]
  for(const label of [0,1]){
    const a=shuffle(ids.filter(i=>y[i]===label))
    if(a.length<10)throw Error('Нужно хотя бы 10 строк каждого класса.')
    const n=Math.round(a.length*.3)
    test.push(...a.slice(0,n));train.push(...a.slice(n))
  }
  const X=features.map(j=>{
    const v=train.map(i=>rows[i][j]).filter(x=>!missing(x)).map(numeric).sort((a,b)=>a-b)
    if(!v.length)throw Error('В обучении пустой столбец '+names[j])
    return rows.map(r=>missing(r[j])?v[Math.floor(v.length/2)]:numeric(r[j]))
  })
  X.push(ids.map(()=>K?Math.floor(rand()*K):rand()))
  const source=copy?features.indexOf(copy.column):-1
  if(copy){
    if(source<0||![0,.5,.95].includes(copy.rho))throw Error('Выберите исходный числовой признак и уровень связи.')
    const x=X[source],mu=mean(train.map(i=>x[i]))
    const sd=Math.sqrt(mean(train.map(i=>(x[i]-mu)**2)))
    if(!sd)throw Error('В обучающей части все значения одинаковы. Выберите другой признак для копии.')
    const rho=copy.rho
    // Identical Gaussian draws across conditions, standardized from training rows only.
    X.push(ids.map(i=>{
      const z=Math.sqrt(-2*Math.log(1-rand()))*Math.cos(2*Math.PI*rand())
      return rho*((x[i]-mu)/sd)+Math.sqrt(1-rho*rho)*z
    }))
  }
  const indices=X.map((_,j)=>j),gain=indices.map(()=>0),oob=gain.slice()
  const impurity=p=>2*p*(1-p)
  function grow(a,depth){
    const p=mean(a.map(i=>y[i])),node={p}
    if(depth===10||a.length<8||p===0||p===1)return node
    let best=0
    for(const j of shuffle(indices).slice(0,Math.floor(Math.sqrt(X.length)))){
      const x=X[j],b=a.slice().sort((i,k)=>x[i]-x[k])
      let left=0
      for(let m=1;m<=b.length-4;m++){
        left+=y[b[m-1]]
        if(m<4||x[b[m-1]]===x[b[m]])continue
        const score=b.length*impurity(p)-m*impurity(left/m)-(b.length-m)*impurity((Math.round(p*b.length)-left)/(b.length-m))
        if(score>best+1e-10){best=score;node.j=j;node.t=x[b[m-1]]}
      }
    }
    if(best){
      gain[node.j]+=best
      node.l=grow(a.filter(i=>X[node.j][i]<=node.t),depth+1)
      node.r=grow(a.filter(i=>X[node.j][i]>node.t),depth+1)
    }
    return node
  }
  const forest=[]
  for(let b=0;b<trees;b++){
    // Paired experiment: a change in tree shape must not change later bootstrap draws.
    if(copy)seed=0x9e3779b9+Math.imul(b,0x85ebca6b)
    const sample=train.map(()=>train[Math.floor(rand()*train.length)]),used=new Set(sample),root=grow(sample,0)
    forest.push(root)
    const hold=train.filter(i=>!used.has(i))
    for(const i of hold){
      let n=root
      while(n.l){
        const child=X[n.j][i]<=n.t?n.l:n.r
        oob[n.j]+=(2*y[i]-1)*(child.p-n.p)/hold.length/trees
        n=child
      }
    }
  }
  function loss(group=[],order=test){
    return mean(test.map((i,k)=>{
      let sum=0
      for(let n of forest){
        while(n.l)n=X[n.j][group.includes(n.j)?order[k]:i]<=n.t?n.l:n.r
        sum+=n.p
      }
      return (sum/trees-y[i])**2
    }))
  }
  if(copy)seed=0x71a10f21
  const base=loss(),orders=Array.from({length:6},()=>shuffle(test))
  const pi=g=>mean(orders.map(a=>loss(g,a)))-base
  const total=gain.reduce((a,b)=>a+b,0)
  if(!total) throw Error('Лес не нашёл разбиений. Попробуйте другие признаки.')
  const scores=indices.map(j=>({j,name:j===features.length?'Контрольный шум':j>features.length?'Копия · '+names[copy.column]:names[features[j]],mdi:gain[j]/total,oob:oob[j],pi:pi([j])}))
  if(copy){
    const j=X.length-1
    const observed=correlation(test.map(i=>X[source][i]),test.map(i=>X[j][i]))
    return {rho:copy.rho,observed,scores,source,base,n:test.length,joint:pi([source,j])}
  }
  let pair
  for(let a=0;a<features.length;a++)for(let b=0;b<a;b++){
    const centered=j=>{const avg=mean(train.map(i=>X[j][i]));return train.map(i=>X[j][i]-avg)}
    const u=centered(a),v=centered(b),dot=(x,z)=>x.reduce((s,t,k)=>s+t*z[k],0)
    const r=dot(u,v)/Math.sqrt(dot(u,u)*dot(v,v))
    if(Math.abs(r)>=.7&&(!pair||Math.abs(r)>Math.abs(pair.r)))pair={a,b,r}
  }
  if(pair)pair.pi=pi([pair.a,pair.b])
  return {scores,base,pair,n:test.length,ref:mean(test.map(i=>(mean(train.map(k=>y[k]))-y[i])**2))}
}
export function csv(scores){
 return Papa.unparse(scores.map(({name,mdi,oob,pi})=>({'Признак':name,MDI:mdi,'MDI-OOB':oob,PI:pi})),{escapeFormulae:true})
}

export function experiment({data,target,features,trees,K},column){
 return [0,.5,.95].map(rho=>fit(data,target,features,trees,K,{column,rho}))
}
export function place(scores,j,k){
 return 1+scores.filter(s=>s[k]>scores[j][k]).length
}
