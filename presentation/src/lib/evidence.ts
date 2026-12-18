// Fixed, numeric CSV tables written by heart_disease_importance_baseline.ipynb.
// Vite embeds the source CSV into the offline HTML. No remote data or model calls.
import scores from '../../../notebooks/heart-disease/results/clinical_scores.csv?raw'
import design from '../../../notebooks/heart-disease/results/clinical_design.csv?raw'
import baseline from '../../../notebooks/heart-disease/results/clinical_baseline.csv?raw'
import control from '../../../notebooks/heart-disease/results/controlled_effects.csv?raw'
import cohort from '../../../notebooks/heart-disease/datasets/combined_before_imputation.csv?raw'

export const methods=['MDI','PI','MDI-OOB']
export const kinds=['2','16','continuous']
export const levels=['2 значения','16 значений','Непрерывный']
export const correlations=['0','0,50','0,95']
const parse=(raw:string)=>raw.trim().split(/\r?\n/).slice(1).map(l=>l.split(','))
const original=['MDI','Permutation','MDI-OOB']
const vals=parse(scores).map(([seed,k,r,m,f,s,n])=>({
  seed:+seed,k:kinds.indexOf(k),r:[0,.5,.95].indexOf(+r),m:original.indexOf(m),f,v:+s,rank:+n
}))
export const seeds=parse(baseline).map(row=>+row[0])
export const avg=(arr:number[])=>arr.reduce((s,n)=>s+n,0)/arr.length
export const fmt=(n:number,d=1)=>n.toFixed(d).replace('.',',').replace('-','−')
export const baseAuc=avg(parse(baseline).map(row=>+row[4]))
const patients=parse(cohort).map(row=>row[1])
export const centers=['cleveland','hungarian','va','switzerland'].map((c,i)=>({
  label:['Кливленд','Венгрия','Лонг-Бич','Швейцария'][i],n:patients.filter(x=>x===c).length
}))
export const n=patients.length
export const rows=parse(design).map(([seed,k,r,u,obs,,,pulse,copy,joint])=>{
 const ki=kinds.indexOf(k),ri=[0,.5,.95].indexOf(+r)
 const subset=vals.filter(v=>v.seed===+seed&&v.k===ki&&v.r===ri)
 const methodsData=methods.map((_,mi)=>{
   const get=(f:string)=>subset.find(s=>s.m===mi&&s.f===f)!
   return {pulse:get('thalach').rank,noise:get('noise').rank,pressure:get('trestbps').rank,score:get('noise').v}
 })
 return {seed:+seed,k:ki,r:ri,u:+u,obs:+obs,pulse:+pulse,copy:+copy,joint:+joint,m:methodsData}
})
export const group=(k:number,r=-1)=>rows.filter(a=>a.k===k&&(r===-1||a.r===r))
export const rankSet=(k:number,r:number,m:number)=>group(k,r).map(row=>row.m[m].pulse)
export const hits=(k:number,m:number)=>group(k).filter(row=>row.m[m].noise<row.m[m].pressure).length
export const share=(k:number)=>100*avg(group(k).map(row=>row.m[0].score))
export const trio=(r:number)=>['pulse','copy','joint'].map(key=>avg(rows.filter(a=>a.r===r).map(a=>a[key as 'pulse'|'copy'|'joint'])))
export const pairs=rows.filter(a=>a.r===2)
export const bothWin=pairs.filter(a=>a.joint>Math.max(a.pulse,a.copy)).length
export const individualFalls=pairs.filter(a=>a.pulse<rows.find(x=>x.seed===a.seed&&x.k===a.k&&x.r===0)!.pulse).length
export const compare=(m:number,sim=false)=>seeds.map(seed=>{
 let k=0,r=0
 if(sim){
   const rec=parse(control).find(([name,s])=>+s===seed&&name===original[m])!
   k=+rec[2];r=+rec[3]
 }else{
   const get=(i:number,j:number)=>group(i,j).find(x=>x.seed===seed)!.m[m].pulse
   k=avg([0,1,2].map(j=>get(2,j)-get(0,j)))
   r=avg([0,1,2].map(i=>get(i,2)-get(i,0)))
 }
 const delta=Math.abs(r)-Math.abs(k)
 return {k,r,seed,winner:Math.abs(delta)<1e-10?'tie':delta>0?'corr':'noise'}
})
export const file=(name:string,text:string)=>({download:name,href:'data:text/csv;charset=utf-8,%EF%BB%BF'+encodeURIComponent(text)})
export const allRanks=file('clinical_scores.csv',scores)
export const allTests=file('clinical_design.csv',design)
export const comparisons=file('noise-vs-pressure.csv',['seed,K,rho,method,noise_rank,pressure_rank,noise_above_pressure',
 ...rows.flatMap(row=>methods.map((label,i)=>{
   const {noise,pressure}=row.m[i]
   return [row.seed,kinds[row.k],[0,.5,.95][row.r],label,noise,pressure,Number(noise<pressure)].join(',')
 }))].join('\r\n'))
