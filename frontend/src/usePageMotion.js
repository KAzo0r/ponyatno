import {useEffect} from 'react';
export default function usePageMotion(view,ready){
  useEffect(()=>{
    if(!ready || window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const root=document.getElementById('pn-content');
    if(!root || !Element.prototype.animate)return;
    const animations=[];
    // Stagger only the visible content, never the persistent chrome or inputs.
    const children=Array.from(root.children).filter(el=>!el.hidden&&el.getBoundingClientRect().top<window.innerHeight+70);
    for(const [index,el] of children.entries()){
      animations.push(el.animate([{opacity:.05,translate:'0 10px'},{opacity:1,translate:'0 0'}],
        {duration:340,delay:Math.min(index,5)*38,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'}));
    }
    return ()=>animations.forEach(a=>a.cancel());
  },[view,ready]);
}
