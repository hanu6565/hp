export function heroFrame(distance,travel,reduced=false){
 const progress=Math.max(0,Math.min(1,Math.max(0,distance)/Math.max(1,travel)));
 const dissolve=Math.max(0,Math.min(1,(progress-.18)/.48));
 const blend=reduced?(dissolve>=.5?1:0):dissolve;
 return {progress,blend,active:blend>=.5?'round':'flat',complete:progress>=1};
}
