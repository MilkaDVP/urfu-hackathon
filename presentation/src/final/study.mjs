import {readFileSync,writeFileSync} from 'node:fs'
import Papa from 'papaparse'
import assert from 'node:assert/strict'
const read=f=>Papa.parse(readFileSync('../notebooks/heart-disease/'+f+'.csv','utf8'),{header:true,skipEmptyLines:true,dynamicTyping:true}).data
const raw=read('datasets/combined_before_imputation')
assert.equal(raw.length,920)
const centers=['cleveland','hungarian','va','switzerland'].map(c=>raw.filter(r=>r.center===c).length)
assert.deepEqual(centers,[303,294,200,123])
const scores=read('results/clinical_scores'),design=read('results/clinical_design')
const avg=a=>a.reduce((s,v)=>s+v,0)/a.length
const K=[2,16,'continuous'],rho=[0,.5,.95]
const noise=K.map(k=>100*avg(scores.filter(s=>s.K===k&&s.method==='MDI'&&s.feature==='noise').map(s=>s.score)))
const maps=['Permutation','MDI','MDI-OOB'].map(method=>K.map(k=>rho.map(r=>{
 const a=scores.filter(s=>s.K===k&&s.rho===r&&s.method===method&&s.feature==='thalach').map(s=>s.rank).sort((a,b)=>a-b)
 assert.equal(a.length,6)
 return (a[2]+a[3])/2
})))
const pair=['pi_signal','pi_proxy','pi_group'].map(key=>avg(design.filter(s=>s.rho===.95).map(s=>s[key])))
const wins=['clinical','controlled'].map(type=>['Permutation','MDI','MDI-OOB'].map(m=>{
 const rows=read('results/'+type+'_effects').filter(s=>s.method===m)
 assert.equal(rows.length,6)
 return rows.filter(s=>Math.abs(s.dRho)>Math.abs(s.dK)+1e-9).length
}))
const auc=avg(read('results/clinical_baseline').map(s=>s.auc))
const demo=Papa.unparse(raw.map(r=>({'Возраст':r.age,'Давление':r.trestbps,'Пульс':r.thalach,'Сдвиг ST':r.oldpeak,'Болезнь':r.target})))
// Keep each pair from the same split together. Lower rank means higher importance.
const runs=[scores,read('results/controlled_scores')].flatMap((all,t)=>{
 const target=t?'signal':'thalach'
 return all.filter(r=>r.feature===target).map(row=>{
   const other=all.find(s=>s.feature==='noise'&&s.seed===row.seed&&s.K===row.K&&s.rho===row.rho&&s.method===row.method)
   assert.ok(other)
   return {type:t?'controlled':'clinical',method:row.method,K:row.K,rho:row.rho,seed:row.seed,feature:target,rank:row.rank,noise_rank:other.rank}
 })
})
assert.equal(runs.length,324)
// Secondary analysis: compare noise and resting blood pressure within each fitted model.
// 18 paired comparisons per method and noise level, reusing six splits across three rho values.
const pressure=['MDI','MDI-OOB','Permutation'].map(method=>K.map(k=>{
 const results=scores.filter(s=>s.method===method&&s.K===k)
 const flags=rho.flatMap(r=>{
  const rows=results.filter(s=>s.rho===r&&s.feature==='trestbps')
  assert.equal(new Set(rows.map(s=>s.seed)).size,6)
  return rows.map(({seed,rank})=>{
   const noise=results.find(s=>s.feature==='noise'&&s.seed===seed&&s.rho===r)
   assert.ok(noise&&Number.isFinite(noise.rank)&&Number.isFinite(rank))
   return noise.rank<rank
  })
 })
 assert.equal(flags.length,18)
 return flags.filter(Boolean).length
}))
const hook=K.map(k=>scores.filter(s=>s.seed===241&&s.K===k&&s.rho===0&&s.method==='MDI'))
const example=raw[0]
const record=['age','sex','cp','trestbps','chol','fbs','restecg','thalach','exang','oldpeak','slope','ca','thal'].map(n=>example[n])
writeFileSync('src/final/study.json',JSON.stringify({centers,noise,maps,pair,wins,auc,demo,hook,runs,record,pressure}))
