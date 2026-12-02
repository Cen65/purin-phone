import { useEffect, useState } from "react";
import { useNotificationsStore } from "../state/notificationsStore";
import { usePhoneStore } from "../state/phoneStore";
import { relativeTime } from "../state/momentsStore";
import { useLockStore } from "../state/lockStore";

/**
 * 锁屏（P2）：盖住整个手机界面，展示大时钟 + 最近未读通知。
 * 点击任意处解锁——刻意不做密码（玩具手机，不做真安全边界）。
 */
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
      <div className="lockscreen-clock">
        <span className="lockscreen-time">{time}</span>
        <span className="lockscreen-date">{date}</span>
      </div>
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
      <form style={{padding:20,width:"100%",maxWidth:320}} onSubmit={event=>{event.preventDefault();setBusy(true);void lock.verify(pin).then(ok=>{if(ok)unlock();else setError("口令错误，请重试");}).finally(()=>setBusy(false));}}>{lock.hash&&<label className="field">虚拟口令<input autoFocus aria-label="输入虚拟口令" type="password" inputMode="numeric" maxLength={8} value={pin} onChange={event=>setPin(event.target.value)} /></label>}<button type="submit" disabled={busy}>解锁虚拟手机</button>{lock.hash&&<button type="button" onClick={()=>{if(confirm("重置虚拟口令并解锁？其他数据保留。")){lock.reset();unlock();}}}>忘记虚拟口令</button>}{error&&<p role="alert">{error}</p>}<small>虚拟锁屏不等于设备安全保护。</small></form>
    </div>
  );
}
