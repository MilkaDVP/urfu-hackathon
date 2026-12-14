import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parse,fit,inspect,csv} from './model.mjs'
const study=JSON.parse(readFileSync(new URL('./study.json',import.meta.url)))
const example=parse(study.demo)
const sample=parse('a;b;outcome\n'+Array.from({length:120},(_,i)=>[i,2*i,Number(i>59)].join(';')).join('\n'))
test('920 records, nine combinations and six paired splits',()=>{
 assert.equal(example.rows.length,920)
 assert.deepEqual(study.maps[0],[[6,6.5,11],[7,6.5,9.5],[6.5,7.5,10]])
 assert.deepEqual(study.wins,[[5,2,3],[6,6,6]])
 assert.ok(study.pair[2]>study.pair[0]+study.pair[1])
})
test('example matches the browser slide and is reproducible',()=>{
 const run=()=>fit(example,4,[0,1,2,3])
 const result=run()
 assert.deepEqual(result,run())
 assert.equal(result.n,276)
 assert.ok(result.base<result.ref)
 assert.ok(Math.abs(result.scores.reduce((a,s)=>a+s.mdi,0)-1)<1e-10)
 assert.deepEqual(result.scores.map(s=>['mdi','oob','pi'].map(k=>1+result.scores.filter(t=>t[k]>s[k]).length)),[[3,3,3],[4,4,5],[1,1,2],[2,2,1],[5,5,4]])
})
test('permutation of two exact copies',()=>{
 const {pair,scores}=fit(sample,2,[0,1])
 assert.equal(pair.r,1)
 assert.ok(pair.pi>scores[0].pi&&pair.pi>scores[1].pi)
})
test('invalid input, missing data and two-class requirement',()=>{
 assert.throws(()=>parse('a,a\n1,2'))
 assert.throws(()=>fit(sample,0,[1]))
 assert.throws(()=>fit(sample,2,[2]))
 const data=structuredClone(sample)
 data.rows[0][0]='?'
 assert.ok(inspect(data)[0].usable)
 assert.ok(Number.isFinite(fit(data,2,[0],16,0).base))
})
test('spreadsheet formulas escaped on export',()=>{
 assert.ok(csv([{name:'=1+1',mdi:1,oob:0,pi:0}]).includes("'=1+1"))
})
test('the opening chart and all 54 combinations use paired scores',()=>{
 assert.deepEqual(study.hook.map(rows=>rows.find(r=>r.feature==='noise').rank),[13,11,8])
 const cells={}
 for(const s of study.runs){
  const key=[s.type,s.method,s.K,s.rho].join('/')
  if(!cells[key])cells[key]=[]
  cells[key].push(s)
 }
 assert.equal(Object.keys(cells).length,54)
 for(const rows of Object.values(cells)){
  assert.equal(rows.length,6)
  assert.equal(new Set(rows.map(r=>r.seed)).size,6)
 }
 assert.equal(cells['clinical/Permutation/2/0.95'].filter(s=>s.noise_rank<s.rank).length,2)
})

test('paired noise vs resting pressure ranks for MDI, MDI-OOB and PI',()=>{
 assert.deepEqual(study.pressure,[[0,0,14],[3,2,3],[2,4,4]])
})

import {associations,experiment,place} from './model.mjs'
test('Pearson correlations use observed pairs, including weak and negative links',()=>{
 const pairs=associations(example,[0,1,2,3])
 assert.equal(pairs.length,6)
 assert.equal(pairs[0].n,865)
 assert.equal(pairs[0].r.toFixed(3),'-0.366')
 assert.deepEqual(associations(example,[0]),[])
 const sparse=parse('x;y\n'+Array.from({length:50},(_,i)=>[i,i===2?'?':-i].join(';')).join('\n'))
 const [p]=associations(sparse,[0,1])
 assert.equal(p.r,-1)
 assert.equal(p.n,49)
 assert.equal(associations({names:['a','b'],rows:[['2','1'],['2','3']]},[0,1])[0].r,null)
})
test('paired copy experiments match the demo, preserve the noise and export joint scores',()=>{
 const cfg={data:example,target:4,features:[0,1,2,3],trees:36,K:16}
 const runs=experiment(cfg,2)
 assert.deepEqual(runs.map(s=>s.rho),[0,.5,.95])
 assert.deepEqual(runs.map(s=>place(s.scores,s.source,'oob')),[1,1,3])
 assert.deepEqual(runs.map(s=>place(s.scores,s.source,'pi')),[2,2,2])
 for(const s of runs){
  assert.ok(Math.abs(s.observed-s.rho)<.12)
  assert.equal(s.n,276)
  assert.equal(s.scores[4].name,'Контрольный шум')
  assert.equal(s.scores[5].name,'Копия · Пульс')
  assert.ok(Number.isFinite(s.joint))
 }
 assert.ok(runs[2].joint>runs[2].scores[2].pi)
 assert.deepEqual(fit(example,4,cfg.features,36,16,{column:2,rho:.5}),runs[1])
 assert.throws(()=>experiment(cfg,4))
})
