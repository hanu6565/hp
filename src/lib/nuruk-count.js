export const NURUK_COUNT_DURATION=1050;
export function countFrame(elapsed,target,duration=NURUK_COUNT_DURATION){
 const goal=Math.max(1,Math.min(999,Math.round(Number(target)||48)));
 const progress=Math.max(0,Math.min(1,Number(elapsed)/Math.max(1,duration)));
 const value=progress>=1?goal:Math.min(goal,Math.floor(goal*(1-Math.pow(1-progress,3))));
 return {value,progress,complete:progress>=1};
}
