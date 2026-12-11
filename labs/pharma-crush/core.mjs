export function createCore({size=6,pool,rng=Math.random}){
 const N=size*size;if(!Number.isInteger(size)||size<3||!Array.isArray(pool)||new Set(pool.map(m=>m.classId)).size<3)throw Error("Need at least three classes");
 const pick=()=>pool[Math.floor(rng()*pool.length)];
 const adjacent=(a,b)=>Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&b>=0&&a<N&&b<N&&Math.abs(a%size-b%size)+Math.abs(Math.floor(a/size)-Math.floor(b/size))===1;
 function matches(board){const hits=new Set();for(let i=0;i<N;i++){if(!board[i])continue;for(const step of [1,size]){let run=[i];for(let j=i+step;j<N&&(step===size||Math.floor(j/size)===Math.floor(i/size))&&board[j]?.classId===board[i].classId;j+=step)run.push(j);if(run.length>=3)run.forEach(k=>hits.add(k))}}return [...hits]}
 function swap(board,a,b){let copy=board.slice();[copy[a],copy[b]]=[copy[b],copy[a]];return copy}
 function legal(board){for(let a=0;a<N;a++)for(const b of [a+1,a+size])if(adjacent(a,b)&&board[a].classId!==board[b].classId&&matches(swap(board,a,b)).length)return [a,b];return null}
 function generate(){for(let tries=0;tries<200;tries++){let board=[];for(let i=0;i<N;i++){let allowed=pool.filter(m=>!(i%size>=2&&board[i-1].classId===m.classId&&board[i-2].classId===m.classId)&&!(i>=2*size&&board[i-size].classId===m.classId&&board[i-2*size].classId===m.classId));board.push(allowed[Math.floor(rng()*allowed.length)])}if(legal(board))return board}throw Error("Could not generate playable board")}
 function collapse(board,hits){const out=board.slice();for(const i of hits)out[i]=null;for(let x=0;x<size;x++){let write=size-1;for(let y=size-1;y>=0;y--)if(out[y*size+x])out[write--*size+x]=out[y*size+x];while(write>=0)out[write--*size+x]=pick()}return out}
 function attempt(board,a,b){if(!adjacent(a,b))return null;const next=swap(board,a,b);return matches(next).length?next:null}
 return {size,matches,adjacent,legal,generate,collapse,attempt,swap}
}
