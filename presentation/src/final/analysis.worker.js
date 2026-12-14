import {experiment,fit} from './model.mjs'
self.onmessage=({data:{cfg,column}})=>{
 try{
  const {data,target,features,trees,K}=cfg
  const value=column==null?fit(data,target,features,trees,K):experiment(cfg,column)
  self.postMessage({value})
 }catch(e){self.postMessage({error:e.message})}
}
