import { useEffect, useState } from "react";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { safeLocalStorage } from "../../core/storage";
import { usePhoneStore } from "../../state/phoneStore";
import { Icon } from "../../core/icons";
import "../../styles/forecast.css";

/** 天气 App：open-meteo 免费接口（无需 Key、支持浏览器直连）。
 *  数据持久化上次结果，离线时显示缓存并标注时间。 */

interface WeatherNow {
  temperature: number;
  apparent: number;
  humidity: number;
  wind: number;
  code: number;
  max: number | null;
  min: number | null;
  at: number;
  days?: { date:string; high:number; low:number; code:number }[];
}

interface WeatherState {
  cityId: string;
  now: WeatherNow | null;
  setCity: (id: string) => void;
  setNow: (now: WeatherNow) => void;
}

const CITIES: { id: string; name: string; lat: number; lon: number }[] = [
  { id: "beijing", name: "北京", lat: 39.9, lon: 116.41 },
  { id: "shanghai", name: "上海", lat: 31.23, lon: 121.47 },
  { id: "guangzhou", name: "广州", lat: 23.13, lon: 113.26 },
  { id: "shenzhen", name: "深圳", lat: 22.54, lon: 114.06 },
  { id: "hangzhou", name: "杭州", lat: 30.27, lon: 120.15 },
  { id: "chengdu", name: "成都", lat: 30.57, lon: 104.07 },
  { id: "wuhan", name: "武汉", lat: 30.59, lon: 114.31 },
  { id: "xian", name: "西安", lat: 34.34, lon: 108.94 },
  { id: "nanjing", name: "南京", lat: 32.06, lon: 118.8 },
  { id: "changsha", name: "长沙", lat: 28.23, lon: 112.94 },
  { id: "qingdao", name: "青岛", lat: 36.07, lon: 120.38 },
  { id: "xiamen", name: "厦门", lat: 24.48, lon: 118.09 },
];

export const useWeatherStore = create<WeatherState>()(
  persist(
    (set) => ({
      cityId: "beijing",
      now: null,
      setCity: (id) => set(state=>state.cityId===id ? state : { cityId:id, now:null }),
      setNow: (now) => set({ now }),
    }),
    { name: "purin.app.weather", version: 1, storage: createJSONStorage(() => safeLocalStorage) },
  ),
);

/** open-meteo weather_code → 文案 + emoji */
export function describeCode(code: number): { text: string; emoji: string } {
  if (code === 0) return { text: "晴", emoji: "☀️" };
  if (code <= 2) return { text: "多云", emoji: "⛅" };
  if (code === 3) return { text: "阴", emoji: "☁️" };
  if (code === 45 || code === 48) return { text: "雾", emoji: "🌫" };
  if (code >= 51 && code <= 67) return { text: "雨", emoji: "🌧" };
  if (code >= 71 && code <= 77) return { text: "雪", emoji: "❄️" };
  if (code >= 80 && code <= 82) return { text: "阵雨", emoji: "🌦" };
  if (code >= 95 && code <= 99) return { text: "雷暴", emoji: "⛈" };
  return { text: "有点看不懂", emoji: "🌡" };
}

export async function fetchWeather(
  city: { lat: number; lon: number },
  signal?: AbortSignal,
): Promise<WeatherNow> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m` +
    `&daily=temperature_2m_max,temperature_2m_min,weather_code&forecast_days=7&timezone=auto`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`天气服务返回 ${res.status}`);
  const data = (await res.json()) as {
    current: Record<string, number>;
    daily?: { time?:string[]; weather_code?:number[]; temperature_2m_max: number[]; temperature_2m_min: number[] };
  };
  const current=data.current;
  if(!current || ![current.temperature_2m,current.relative_humidity_2m,current.apparent_temperature,current.wind_speed_10m,current.weather_code].every(Number.isFinite)) throw new Error("天气数据不完整");
  const days=(data.daily?.time??[]).flatMap((date,i)=>{
    const high=data.daily?.temperature_2m_max?.[i], low=data.daily?.temperature_2m_min?.[i], code=data.daily?.weather_code?.[i];
    return typeof high==="number" && typeof low==="number" && typeof code==="number" && Number.isFinite(Date.parse(date)) ? [{date, high,low,code}] : [];
  });
  return {
    days,
    temperature: data.current.temperature_2m,
    apparent: data.current.apparent_temperature,
    humidity: data.current.relative_humidity_2m,
    wind: data.current.wind_speed_10m,
    code: data.current.weather_code,
    max: data.daily?.temperature_2m_max?.[0] ?? null,
    min: data.daily?.temperature_2m_min?.[0] ?? null,
    at: Date.now(),
  };
}

export default function WeatherApp() {
  const {cityId,now,setCity,setNow}=useWeatherStore();
  const [choosing,choose]=useState(false);
  const [query,search]=useState("");
  const [refresh,reload]=useState(0);
  const [state,status]=useState<"loading"|"ready"|"failed">("loading");
  const city=CITIES.find(c=>c.id===cityId)??CITIES[0];
  useEffect(()=>{
    const controller=new AbortController();
    const timer=setTimeout(()=>{controller.abort(); status("failed");},12000);
    status("loading");
    fetchWeather(city,controller.signal).then(data=>{
      if(!controller.signal.aborted && useWeatherStore.getState().cityId===cityId){setNow(data);status("ready");}
    }).catch(()=>{if(!controller.signal.aborted)status("failed");}).finally(()=>clearTimeout(timer));
    return ()=>{clearTimeout(timer);controller.abort();};
  },[city,cityId,refresh,setNow]);
  const matches=CITIES.filter(c=>c.name.includes(query.trim())||c.id.includes(query.trim().toLowerCase()));
  const days=now?.days??[];
  const min=Math.min(...days.map(d=>d.low)),max=Math.max(...days.map(d=>d.high));
  const deg=(n:number|null)=>n===null?"—":Math.round(n)+"°";
  return <div className="forecast" data-cloudy={!!now&&now.code>2}>
    <header><button aria-label={choosing?"返回天气":"返回桌面"} onClick={()=>choosing?choose(false):usePhoneStore.getState().goHome()}><Icon name="back" size={24}/></button>
    {choosing?<b>城市</b>:<button onClick={()=>{search("");choose(true)}} aria-label="切换城市">城市列表</button>}</header>
    {choosing?<main className="forecast-cities">
      <input aria-label="搜索城市" type="search" placeholder="搜索城市或拼音" value={query} onChange={e=>search(e.target.value)}/>
      {matches.map(c=><button key={c.id} aria-pressed={c.id===cityId} onClick={()=>{setCity(c.id);choose(false)}}>{c.name}{cityId===c.id&&<small>当前城市</small>}</button>)}
      {!matches.length&&<p>没有匹配的城市</p>}
    </main>:<main key={[choosing].join(":")} className="forecast-body">
      <section className="sky"><h1>{city.name}</h1>{now&&<><strong>{deg(now.temperature)}</strong><b>{describeCode(now.code).text}</b><span>最高 {deg(now.max)}　最低 {deg(now.min)}</span></>}</section>
      {state==="failed"&&<p role="alert">{now?"刷新失败，显示上次保存的天气":"暂时无法获取天气"}</p>}
      {now&&<><div className="weather-facts">{[["体感温度",deg(now.apparent)],["湿度",Math.round(now.humidity)+"%"],["风速",Math.round(now.wind)+" km/h"]].map(([label,value])=><div key={label}><small>{label}</small><b>{value}</b></div>)}</div>
      {!!days.length&&<section className="weather-week"><h2>未来 {days.length} 天</h2>{days.map((d,i)=><div key={d.date}><b>{i===0?"今天":new Date(d.date+"T12:00:00").toLocaleDateString("zh-CN",{weekday:"short"})}</b><span>{describeCode(d.code).text}</span><span>{deg(d.low)}</span><i><em style={{left:(d.low-min)/Math.max(max-min,1)*100+"%",right:(max-d.high)/Math.max(max-min,1)*100+"%"}}/></i><span>{deg(d.high)}</span></div>)}</section>}
      <small>{new Date(now.at).toLocaleString("zh-CN",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"})} 更新 · Open-Meteo</small></>}
      <button className="forecast-refresh" disabled={state==="loading"} onClick={()=>reload(v=>v+1)}>{state==="loading"?"正在更新…":state==="failed"?"重试":"刷新天气"}</button>
    </main>}
  </div>;
}
