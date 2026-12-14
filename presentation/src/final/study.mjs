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
writeFileSync('src/final/study.json',JSON.stringify({centers,noise,maps,pair,wins,auc,demo}))
console.log({noise,maps,pair,wins,auc})
