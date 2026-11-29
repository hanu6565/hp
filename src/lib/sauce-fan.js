// Scroll progress is based on the untransformed gallery.
export function sauceFanProgress(top,viewport,reduced=false){if(reduced)return 1;const h=Math.max(1,Number(viewport)||1),y=Number.isFinite(Number(top))?Number(top):h;const t=Math.max(0,Math.min(1,(h*.92-y)/(h*.60)));return t*t*(3-2*t)}
