import {useLayoutEffect,useRef,useState} from "react";
import {Icon} from "../core/icons";

export function SleepyBunny(){
  return <svg className="pocket-bunny" viewBox="0 0 148 87" aria-hidden="true">
    <g fill="#fffcfb" stroke="#c599a7" strokeWidth="2" strokeLinejoin="round">
      <path d="M90 66Q90 41 119 48 Q145 37 135 59 Q147 78 117 78H87Z"/>
      <path d="M47 41C29 24 30 10 40 10Q53 8 62 34L70 33C68 11 77 2 85 7Q97 13 84 37C114 45 108 77 88 79H44C17 77 18 49 47 41Z"/>
      <ellipse cx="43" cy="77" rx="12" ry="7"/><ellipse cx="91" cy="77" rx="12" ry="7"/>
    </g>
    <g fill="#f8c5cf"><ellipse cx="48" cy="26" rx="4" ry="11" transform="rotate(-33 48 26)"/><ellipse cx="80" cy="23" rx="4" ry="11" transform="rotate(12 80 23)"/><ellipse cx="42" cy="64" rx="8" ry="4"/><ellipse cx="86" cy="64" rx="8" ry="4"/></g>
    <path d="M43 56q4 5 9 0m22 0q4 5 9 0m-25 7q2 4 5 0 3 4 6 0" fill="none" stroke="#704e61" strokeWidth="2.2" strokeLinecap="round"/>
    <path d="M14 46C-2 33 5 26 13 33Q29 23 14 46Z" fill="#f49db8"/>
    <path fill="#e8b963" d="M117 19Q118 29 126 30 118 31 117 41 116 31 108 30 116 29 117 19"/>
  </svg>;
}

export function PocketCalendar({now}:{now:Date}){
 const [open,setOpen]=useState(false);
 const [offset,move]=useState(0);
 const card=useRef<HTMLElement>(null);
 useLayoutEffect(()=>{if(open)card.current?.scrollIntoView({block:"nearest"});else card.current?.closest(".home-pages")?.scrollTo(0,0)},[open,offset]);
 const first=new Date(now.getFullYear(),now.getMonth()+offset,1);
 const count=new Date(first.getFullYear(),first.getMonth()+1,0).getDate();
 const start=open?1-(first.getDay()+6)%7:now.getDate()-(now.getDay()+6)%7;
 const days=Array.from({length:open?Math.ceil((count-start+1)/7)*7:7},(_,i)=>new Date(first.getFullYear(),first.getMonth(),start+i));
 return <section ref={card} className="pocket-calendar">
    <SleepyBunny/>
    <div className="pocket-heading">
      {open&&<button aria-label="上个月" onClick={()=>move(offset-1)}><Icon name="back" size={16}/></button>}
      <button aria-label={open?"收起月历":"展开月历"} aria-expanded={open} onClick={()=>{move(0);setOpen(!open)}}>{open?first.getFullYear()+" 年 ":""}{first.getMonth()+1} 月 <span>{open?"−":"+"}</span></button>
      {open&&<button aria-label="下个月" onClick={()=>move(offset+1)}><Icon name="back" size={16}/></button>}
    </div>
    <div className="pocket-days">{[..."一二三四五六日"].map(d=><small key={d}>{d}</small>)}{days.map(d=><span key={d.toDateString()} aria-current={d.toDateString()===now.toDateString()?"date":undefined} data-other={d.getMonth()!==first.getMonth()}>{d.getDate()}</span>)}</div>
 </section>
}
