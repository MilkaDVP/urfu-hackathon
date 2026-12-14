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
