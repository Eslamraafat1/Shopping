/** Runs before first paint, so a pinned scene never changes height after it is seen. */
export const bootMotion = `(function(){var d=document.documentElement,m;try{m=localStorage.getItem('motion')}catch(e){}d.dataset.motion=m||(matchMedia('(prefers-reduced-motion: reduce)').matches?'off':'on')})()`;
