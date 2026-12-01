import { useEffect } from "react";
import { useBeautyStore } from "../state/beautyStore";
import { useSettingsStore } from "../state/settingsStore";
import { applyTheme } from "../theme/themes";
import { bus } from "../core/events";

export function BeautyRuntime() {
  const active = useBeautyStore(state => state.active);const themeId = useSettingsStore(state => state.themeId);
  useEffect(() => {
    const root = document.documentElement;let font: FontFace | undefined;let cancelled = false;
    applyTheme(themeId);
    if (active) {
      for (const [key, value] of Object.entries(active.colors)) root.style.setProperty(`--${key}`, value);
      if (active.wallpaper) root.style.setProperty("--home-wall", `url("${active.wallpaper}") center / cover, var(--c-bg)`);
      root.style.setProperty("--beauty-icon-radius", `${active.iconRadius}px`);
      root.style.setProperty("--ui-radius", `${active.cardRadius}px`);
      root.style.setProperty("--beauty-bubble-radius", `${active.cardRadius}px`);
      root.style.setProperty("--beauty-bubble-tail", `${Math.min(10, active.cardRadius / 3)}px`);
      if (active.font) {
        font = new FontFace("PurinCustom", `url(${active.font})`);
        void font.load().then(loaded => { if (!cancelled) { document.fonts.add(loaded);root.style.setProperty("--beauty-font", '"PurinCustom"'); } }).catch(() => { if (!cancelled) bus.emit("notify", { kind: "error", title: "字体无法加载，已保留系统字体" }); });
      }
    }
    return () => { cancelled = true;if (font) document.fonts.delete(font);for (const key of ["--beauty-icon-radius", "--beauty-font", "--beauty-bubble-radius", "--beauty-bubble-tail", "--home-wall", "--ui-radius"]) root.style.removeProperty(key);for (const key of Object.keys(active?.colors ?? {})) root.style.removeProperty(`--${key}`); };
  }, [active, themeId]);
  return null;
}
