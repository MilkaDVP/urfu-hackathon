import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(process.cwd(), "..");
const DATA = resolve(process.cwd(), "src/data");

let failures = 0;

function check(cond, msg) {
  if (!cond) {
    console.error(`FAIL: ${msg}`);
    failures += 1;
  } else {
    console.log(`ok: ${msg}`);
  }
}

// ---------- Cleveland data ----------
function loadCleveland() {
  return JSON.parse(readFileSync(resolve(DATA, "cleveland.json"), "utf8"));
}

const cl = loadCleveland();

check(cl.features.length === 15, "Cleveland: 15 features (13 clinical + copy + noise)");
check(cl.outcomes.length === 2, "Cleveland: 2 outcomes (diagnosis, simulated)");
check(JSON.stringify(cl.K) === JSON.stringify([2, 8, 64]), "Cleveland: K = [2, 8, 64]");
check(JSON.stringify(cl.rho) === JSON.stringify([0, 0.5, 0.9]), "Cleveland: ρ = [0, 0.5, 0.9]");
check(JSON.stringify(cl.methods) === JSON.stringify(["MDI", "PI", "MDI-OOB"]), "Cleveland: methods = [MDI, PI, MDI-OOB]");
check(cl.repeats === 30, "Cleveland: 30 repeats");

// Verify D-statistics from paired.csv embedded in cleveland.json
const D = cl.D;
const dDiagnosis = D[0];
const pos = dDiagnosis.filter((v) => v > 0).length;
const neg = dDiagnosis.filter((v) => v < 0).length;
const zero = dDiagnosis.filter((v) => v === 0).length;
const sorted = [...dDiagnosis].sort((a, b) => a - b);
const n = sorted.length;
const median = n % 2 === 1 ? sorted[Math.floor(n / 2)] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;

check(pos === 10, `Cleveland D: 10 positive signed contrasts (got ${pos})`);
check(neg === 17, `Cleveland D: 17 negative signed contrasts (got ${neg})`);
check(zero === 3, `Cleveland D: 3 ties (got ${zero})`);
check(Math.abs(median - (-0.67)) < 0.01, `Cleveland D: median ≈ -0.67 (got ${median.toFixed(2)})`);

// Verify four centers data
const four = JSON.parse(readFileSync(resolve(DATA, "fourCenters.json"), "utf8"));

check(four.K.length === 3, "Four centers: 3 K levels");
check(JSON.stringify(four.K) === JSON.stringify(["2", "16", "continuous"]), "Four centers: K = [2, 16, continuous]");
check(JSON.stringify(four.rho) === JSON.stringify([0, 0.5, 0.95]), "Four centers: ρ = [0, 0.5, 0.95]");
check(four.methods.length === 3, "Four centers: 3 methods");

const mdi2 = four.noiseShareMDI["2"];
const mdiCont = four.noiseShareMDI["continuous"];
const mean2 = mdi2.reduce((a, b) => a + b, 0) / mdi2.length * 100;
const meanCont = mdiCont.reduce((a, b) => a + b, 0) / mdiCont.length * 100;

check(Math.abs(mean2 - 2.04) < 0.05, `Four centers MDI noise share K=2: ≈2.04% (got ${mean2.toFixed(2)}%)`);
check(Math.abs(meanCont - 8.81) < 0.05, `Four centers MDI noise share K=continuous: ≈8.81% (got ${meanCont.toFixed(2)}%)`);

check(four.n === 920, "Four centers: n = 920 observations");
check(four.trees === 36, "Four centers: 36 trees");

// Final defence. Compute the claims independently of the React chart components.
const csv = name => readFileSync(resolve(ROOT, "notebooks/heart-disease/results", name + ".csv"), "utf8")
  .trim().split(/\r?\n/).slice(1).map(row => row.split(","));
const pts = JSON.parse(readFileSync(resolve(DATA, "pulsePoints.json"), "utf8"));
check(pts.length===275 && pts.every(p=>p.length===4 && p.every(Number.isFinite)), "275 test observations for pulse scatter");
const clinical = csv("clinical_scores");
const design = csv("clinical_design");
const results = csv("clinical_effects");
const controls = csv("controlled_effects");
const plan = JSON.parse(readFileSync(resolve(DATA, "speech.json"), "utf8"));
check(plan.length === 12 && plan.reduce((s,x)=>s+x.budget,0)===420, "12 slides and 420 seconds");
check(new Set(plan.map(x=>x.speaker)).size===4 && !plan.some(x=>x.speaker==="Ксения"), "Four speakers");
check(clinical.length === 2106 && design.length === 54, "54 fits and 2,106 scores");
check(new Set(clinical.map(row=>row.slice(0,5).join())).size===2106, "Unique feature scores");
const subset = (k,r,m,f) => clinical.filter(row=>row[1]===k && +row[2]===r && row[3]===m && row[4]===f);
const mean = xs => xs.reduce((a,b)=>a+b)/xs.length;
for(const [j,m] of four.methods.entries()){
  let hits=[];
  for(const [i,k] of four.K.entries()){
    let above=0;
    for(const rho of four.rho){
      const samples = subset(k,rho,m,"noise");
      const bp = subset(k,rho,m,"trestbps");
      const pulse = subset(k,rho,m,"thalach");
      if (pulse.length !== 6 || new Set(pulse.map(row=>row[0])).size!==6) throw Error("Incomplete cell");
      for(const row of samples) if (+row[6] < +bp.find(x=>x[0]===row[0])[6]) above++;
    }
    hits.push(above);
    if(m==="MDI"){
      const x=mean(clinical.filter(row=>row[1]===k && row[3]===m && row[4]==="noise").map(row=>+row[5]));
      check((x*100).toFixed(2)===["1.10","3.56","5.03"][i], "UCI noise share at K="+k);
    }
  }
  check(String(hits)===["0,0,14","2,4,4","3,2,3"][j], m+" counts vs pressure");
  check(results.filter(([method,,k,r])=>method===m && Math.abs(+r)-Math.abs(+k)>1e-12).length===[2,5,3][j],m+" clinical contrast");
  check(controls.filter(([method,,k,r])=>method===m && Math.abs(+r)-Math.abs(+k)>1e-12).length===6,m+" control contrast");
}
for(let j=1;j<=3;j++){
  const mx=mean(pts.map(p=>p[0])), my=mean(pts.map(p=>p[j]));
  const cov=(a,b,u,v)=>mean(pts.map(p=>(p[a]-u)*(p[b]-v)));
  const rho=cov(0,j,mx,my)/Math.sqrt(cov(0,0,mx,mx)*cov(j,j,my,my));
  check(Math.abs(rho-Number(design[j-1][4]))<1e-6, "Scatter matches observed correlation at level "+j);
}
const controlNoise=csv("controlled_scores").filter(row=>row[1]==="continuous" && row[3]==="MDI" && row[4]==="noise");
check(controlNoise.length===18 && (mean(controlNoise.map(row=>+row[5]))*100).toFixed(2)==="8.81","Control noise share on AI slide");
for(const [feature,ranks] of [["noise",[13,11,8]],["trestbps",[8,8,11]]]){
  const values=four.K.map(k=>+subset(String(k),0,"MDI",feature).find(row=>row[0]===design[0][0])[6]);
  check(values.join()===ranks.join(), "Opening ranks for "+feature);
}
const high=design.filter(row=>+row[2]===.95);
check(high.length===18 && high.every(row=>+row[9]>Math.max(+row[7],+row[8])), "Pair > both single columns, 18/18");
check(high.filter(a=>+a[7]<+design.find(b=>b[0]===a[0]&&b[1]===a[1]&&+b[2]===0)[7]).length===17, "Pulse PI declines in 17/18 comparisons");
check((mean(high.map(row=>+row[9]))/mean(high.map(row=>+row[7]))).toFixed(2)==="3.98","Ratio of mean Brier error increases");

console.log(`\n${failures === 0 ? "ALL CHECKS PASSED" : failures + " CHECK(S) FAILED"}`);
process.exit(failures === 0 ? 0 : 1);
