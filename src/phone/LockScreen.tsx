import { Icon } from "../core/icons";
import { SleepyBunny } from "./PocketCalendar";
import { useEffect, useState } from "react";
import { useNotificationsStore } from "../state/notificationsStore";
import { usePhoneStore } from "../state/phoneStore";
import { relativeTime } from "../state/momentsStore";
import { useLockStore } from "../state/lockStore";


export function LockScreen() {
  const unlock = usePhoneStore((s) => s.unlock);
  const lock=useLockStore();const [pin,setPin]=useState("");const [error,setError]=useState("");const [busy,setBusy]=useState(false);
  const items = useNotificationsStore((s) => s.items);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const time = now.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", hour12: false });
  const date = now.toLocaleDateString("zh-CN", { month: "long", day: "numeric", weekday: "long" });
  const recent = [...items].reverse().filter((item) => !item.read).slice(0, 3);

  return (
    <div className="lockscreen" role="dialog" aria-modal="true" aria-label="虚拟锁屏">
      <div className="lockscreen-clock"><Icon name="lock" size={22}/>
        <span className="lockscreen-time">{time}</span>
        <span className="lockscreen-date">{date}</span>
      </div>
      <SleepyBunny/>
      {!lock.hash && recent.length > 0 && (
        <ul className="lockscreen-notifs">
          {recent.map((item) => (
            <li key={item.id}>
              <span className="lockscreen-notif-title">{item.title}</span>
              {item.body && <span className="lockscreen-notif-body">{item.body}</span>}
              <span className="lockscreen-notif-time">{relativeTime(item.at)}</span>
            </li>
          ))}
        </ul>
      )}
      <form className="lock-card" onSubmit={event=>{event.preventDefault();setBusy(true);void lock.verify(pin).then(ok=>{if(ok)unlock();else {setPin("");setError("口令错误，请重试")};}).finally(()=>setBusy(false));}}>{lock.hash&&<label className="field">虚拟口令<input autoFocus aria-label="输入虚拟口令" type="password" inputMode="numeric" maxLength={8} value={pin} onChange={event=>{setError("");setPin(event.target.value.replace(/\D/g,""))}} /></label>}<button type="submit" aria-label="解锁虚拟手机" disabled={busy}>解锁</button>{lock.hash&&<button type="button" onClick={()=>{if(confirm("重置虚拟口令并解锁？其他数据保留。")){lock.reset();unlock();}}}>忘记虚拟口令</button>}{error&&<p role="alert">{error}</p>}</form>
    </div>
  );
}
