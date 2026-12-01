import { useEffect, useState } from "react";
import { loadImage } from "../../core/imageStore";
export function SocialImage({ id, alt }: { id?: string; alt: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => { let live = true; setSrc(null); if (id) void loadImage(id).then(value => { if (live) setSrc(value); }).catch(() => {}); return () => { live = false; }; }, [id]);
  return src ? <img className="social-photo" src={src} alt={alt} onError={() => setSrc(null)} /> : <div className="social-photo social-photo-empty" role="img" aria-label="暂无图片">暂无图片</div>;
}
