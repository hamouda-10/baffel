import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import {
  formatEGP,
  getNicheCropStyle,
  PlushProduct,
  SHELF_PRODUCTS,
} from '../data/products';

interface ShelfHeroProps {
  plateUrl: string;
  stoneUrl: string | null;
  onAddToBag: (product: PlushProduct) => void;
  getBagBubbleRect: () => DOMRect | null;
  onScrollToStore: () => void;
  onZoomChange?: (zoomed: boolean) => void;
}

type HeroMode = 'shelf' | 'busy' | 'detail';

interface MobileTileBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface CameraTransform {
  tx: number;
  ty: number;
  s: number;
}

const TILE_ASPECT = (427 + 44) / (201 + 44);

function isMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth <= 820 || window.innerWidth / Math.max(1, window.innerHeight) <= 0.8;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function dur(ms: number): number {
  return prefersReducedMotion() ? 0 : ms;
}

function anim(
  el: Element | null | undefined,
  keyframes: Keyframe[] | PropertyIndexedKeyframes,
  options: KeyframeAnimationOptions
): Animation | null {
  if (!el) return null;
  const duration = dur(typeof options.duration === 'number' ? options.duration : 0);
  const delay = dur(typeof options.delay === 'number' ? options.delay : 0);
  const a = el.animate(keyframes, {
    ...options,
    duration,
    delay,
    fill: options.fill ?? 'forwards',
  });
  return a;
}

export const ShelfHero: React.FC<ShelfHeroProps> = ({
  plateUrl,
  stoneUrl,
  onAddToBag,
  getBagBubbleRect,
  onScrollToStore,
  onZoomChange,
}) => {
  const stageRef = useRef<HTMLElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const cameraRef = useRef<HTMLDivElement | null>(null);
  const baseImgRef = useRef<HTMLImageElement | null>(null);
  const focusImgRef = useRef<HTMLImageElement | null>(null);
  const desktopGlowRefs = useRef<(HTMLDivElement | null)[]>([]);
  const desktopLabelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const desktopHitRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const mcamRef = useRef<HTMLDivElement | null>(null);
  const mwallRef = useRef<HTMLDivElement | null>(null);
  const tileRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const tileGlowRefs = useRef<(HTMLDivElement | null)[]>([]);
  const mlabelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const reflRefs = useRef<(HTMLDivElement | null)[]>([]);

  const copyRef = useRef<HTMLDivElement | null>(null);
  const hintRef = useRef<HTMLParagraphElement | null>(null);
  const shadeRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLElement | null>(null);
  const panelGroupRefs = useRef<(HTMLDivElement | null)[]>([]);

  const modeRef = useRef<HeroMode>('shelf');
  const activeIndexRef = useRef<number>(-1);
  const currentTransformRef = useRef<CameraTransform>({ tx: 0, ty: 0, s: 1 });
  const mobileFlagRef = useRef<boolean>(isMobileViewport());
  const activeAnimsRef = useRef<Animation[]>([]);

  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [panelVisible, setPanelVisible] = useState<boolean>(false);
  const [mobileBoxes, setMobileBoxes] = useState<MobileTileBox[]>([]);
  const [mobileP, setMobileP] = useState<number>(1);
  const [isMobile, setIsMobile] = useState<boolean>(mobileFlagRef.current);

  const trackAnim = (a: Animation | null) => {
    if (a) activeAnimsRef.current.push(a);
    return a;
  };

  const cancelAllAnims = useCallback(() => {
    for (const a of activeAnimsRef.current) {
      try {
        a.cancel();
      } catch {
        // ignore
      }
    }
    activeAnimsRef.current = [];
  }, []);

  const computeMobileLayout = useCallback(() => {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const p = Math.min(W / 390, H / 844);
    const gap = 14 * p;

    const wTop = 128 * p;
    const hTop = wTop * TILE_ASPECT;
    const topY = 96 * p;
    const topRowTotalW = wTop * 2 + gap;
    const topStartX = (W - topRowTotalW) / 2;

    const wBot = 104 * p;
    const hBot = wBot * TILE_ASPECT;
    const botY = topY + hTop + 30 * p;
    const botRowTotalW = wBot * 3 + gap * 2;
    const botStartX = (W - botRowTotalW) / 2;

    const boxes: MobileTileBox[] = [
      { x: topStartX, y: topY, w: wTop, h: hTop },
      { x: topStartX + wTop + gap, y: topY, w: wTop, h: hTop },
      { x: botStartX, y: botY, w: wBot, h: hBot },
      { x: botStartX + wBot + gap, y: botY, w: wBot, h: hBot },
      { x: botStartX + (wBot + gap) * 2, y: botY, w: wBot, h: hBot },
    ];

    setMobileP(p);
    setMobileBoxes(boxes);
    return boxes;
  }, []);

  useLayoutEffect(() => {
    computeMobileLayout();
  }, [computeMobileLayout]);

  const setFocusClip = useCallback((idx: number) => {
    const focusEl = focusImgRef.current;
    const prod = SHELF_PRODUCTS[idx];
    if (!focusEl || !prod?.rect) return;
    const [l, t, r, b] = prod.rect;
    const top = ((t - 6) / 960) * 100;
    const right = ((1440 - (r + 6)) / 1440) * 100;
    const bottom = ((960 - (b + 6)) / 960) * 100;
    const left = ((l - 6) / 1440) * 100;
    focusEl.style.clipPath = `inset(${top.toFixed(4)}% ${right.toFixed(4)}% ${bottom.toFixed(4)}% ${left.toFixed(4)}%)`;
  }, []);

  /** Computes untransformed niche rect and camera origin in viewport px */
  const measureTarget = useCallback(
    (idx: number, mobile: boolean): CameraTransform => {
      const W = window.innerWidth;
      const H = window.innerHeight;
      const prod = SHELF_PRODUCTS[idx];
      if (!prod?.rect) return { tx: 0, ty: 0, s: 1 };

      if (!mobile) {
        const frameEl = frameRef.current;
        if (!frameEl) return { tx: 0, ty: 0, s: 1 };
        const fr = frameEl.getBoundingClientRect();
        const ox = fr.left;
        const oy = fr.top;
        const [l, t, r, b] = prod.rect;
        const rx = ox + (l / 1440) * fr.width;
        const ry = oy + (t / 960) * fr.height;
        const rw = ((r - l) / 1440) * fr.width;
        const rh = ((b - t) / 960) * fr.height;
        const cx = rx + rw / 2;
        const cy = ry + rh / 2;

        const S = Math.min((0.278 * W) / rw, (0.9 * H) / rh);
        // RTL desktop balance: panel sits on the right, chosen niche lands slightly left-of-center
        const targetX = 0.43 * W;
        const targetY = 0.505 * H;
        const tx = targetX - ox - (cx - ox) * S;
        const ty = targetY - oy - (cy - oy) * S;
        return { tx, ty, s: S };
      } else {
        const stageRect = stageRef.current?.getBoundingClientRect();
        const ox = stageRect?.left ?? 0;
        const oy = stageRect?.top ?? 0;
        const box = mobileBoxes[idx];
        if (!box) return { tx: 0, ty: 0, s: 1 };
        const rx = ox + box.x;
        const ry = oy + box.y;
        const cx = rx + box.w / 2;
        const cy = ry + box.h / 2;

        const S = Math.min((0.74 * W) / box.w, (0.5 * H) / box.h);
        const targetX = 0.5 * W;
        const targetY = 0.31 * H;
        const tx = targetX - ox - (cx - ox) * S;
        const ty = targetY - oy - (cy - oy) * S;
        return { tx, ty, s: S };
      }
    },
    [mobileBoxes]
  );

  const transformString = (t: CameraTransform) =>
    `translate(${t.tx.toFixed(2)}px, ${t.ty.toFixed(2)}px) scale(${t.s.toFixed(5)})`;

  const getDimTargets = useCallback((chosenIdx: number, mobile: boolean): HTMLElement[] => {
    if (!mobile) {
      return baseImgRef.current ? [baseImgRef.current] : [];
    }
    const list: HTMLElement[] = [];
    if (mwallRef.current) list.push(mwallRef.current);
    tileRefs.current.forEach((el, i) => {
      if (el && i !== chosenIdx) list.push(el);
    });
    reflRefs.current.forEach((el) => {
      if (el) list.push(el);
    });
    return list;
  }, []);

  const staggerPanelIn = useCallback(async () => {
    const groups = panelGroupRefs.current;
    const anims: Animation[] = [];
    groups.forEach((g, idx) => {
      if (!g) return;
      const a = trackAnim(
        anim(
          g,
          [
            { opacity: 0, transform: 'translateY(10px)' },
            { opacity: 1, transform: 'translateY(0px)' },
          ],
          { duration: 420, delay: idx * 130, easing: 'ease-out' }
        )
      );
      if (a) anims.push(a);
    });
    await Promise.all(anims.map((a) => a.finished.catch(() => undefined)));
  }, []);

  const fadePanelOut = useCallback(async () => {
    const groups = panelGroupRefs.current;
    const anims: Animation[] = [];
    groups.forEach((g) => {
      if (!g) return;
      const a = trackAnim(
        anim(g, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: 'ease-out' })
      );
      if (a) anims.push(a);
    });
    await Promise.all(anims.map((a) => a.finished.catch(() => undefined)));
  }, []);

  // Hover / Focus (shelf mode only)
  const handleHover = useCallback((idx: number) => {
    if (modeRef.current !== 'shelf') return;
    const mobile = mobileFlagRef.current;
    const glows = mobile ? tileGlowRefs.current : desktopGlowRefs.current;
    const labels = mobile ? mlabelRefs.current : desktopLabelRefs.current;

    glows.forEach((el, i) => {
      if (!el) return;
      anim(el, [{ opacity: i === idx ? 0.85 : 0 }], { duration: 250, easing: 'ease-out' });
    });
    labels.forEach((el, i) => {
      if (!el) return;
      anim(el, [{ opacity: i === idx ? 1 : 0 }], { duration: 250, easing: 'ease-out' });
    });
  }, []);

  const handleLeaveAll = useCallback(() => {
    if (modeRef.current !== 'shelf') return;
    const mobile = mobileFlagRef.current;
    const glows = mobile ? tileGlowRefs.current : desktopGlowRefs.current;
    const labels = mobile ? mlabelRefs.current : desktopLabelRefs.current;

    glows.forEach((el) => {
      if (el) anim(el, [{ opacity: 0 }], { duration: 250, easing: 'ease-out' });
    });
    labels.forEach((el) => {
      if (el) anim(el, [{ opacity: 0 }], { duration: 250, easing: 'ease-out' });
    });
  }, []);

  // Open a niche
  const openNiche = useCallback(
    async (idx: number) => {
      if (modeRef.current !== 'shelf') return;
      // Ensure user is scrolled cleanly to the top of the hero stage before zooming
      if (window.scrollY > 8) {
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      }

      modeRef.current = 'busy';
      activeIndexRef.current = idx;
      setActiveIndex(idx);
      setPanelVisible(true);

      document.body.classList.add('zoomed', 'zoomed-lock');
      onZoomChange?.(true);

      const mobile = mobileFlagRef.current;
      const glows = mobile ? tileGlowRefs.current : desktopGlowRefs.current;
      const labels = mobile ? mlabelRefs.current : desktopLabelRefs.current;
      const camEl = mobile ? mcamRef.current : cameraRef.current;

      // Reset panel groups to hidden before staggering in
      panelGroupRefs.current.forEach((g) => {
        if (g) g.style.opacity = '0';
      });

      // Fade labels, copy, hint out; chosen glow -> 1, others -> 0
      labels.forEach((el) => trackAnim(anim(el, [{ opacity: 0 }], { duration: 300, easing: 'ease-out' })));
      glows.forEach((el, i) =>
        trackAnim(anim(el, [{ opacity: i === idx ? 1 : 0 }], { duration: 600, easing: 'ease-out' }))
      );
      trackAnim(anim(copyRef.current, [{ opacity: 0 }], { duration: 300, easing: 'ease-out' }));
      trackAnim(anim(hintRef.current, [{ opacity: 0 }], { duration: 300, easing: 'ease-out' }));

      if (!mobile) {
        setFocusClip(idx);
        trackAnim(anim(focusImgRef.current, [{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' }));
      } else {
        // Ensure chosen tile stays bright
        const chosenTile = tileRefs.current[idx];
        if (chosenTile) {
          trackAnim(anim(chosenTile, [{ filter: 'brightness(1) blur(0px)' }], { duration: 200 }));
        }
      }

      trackAnim(
        anim(shadeRef.current, [{ opacity: 0 }, { opacity: 1 }], {
          duration: 1400,
          delay: 200,
          easing: 'ease-in-out',
        })
      );

      const dimTargets = getDimTargets(idx, mobile);
      dimTargets.forEach((el) => {
        const isWall = el === mwallRef.current;
        trackAnim(
          anim(
            el,
            [
              { filter: isWall ? 'brightness(0.8) blur(0px)' : 'brightness(1) blur(0px)', offset: 0 },
              { filter: isWall ? 'brightness(0.56) blur(5px)' : 'brightness(0.7) blur(5px)', offset: 0.4 },
              { filter: isWall ? 'brightness(0.28) blur(1.6px)' : 'brightness(0.34) blur(1.6px)', offset: 1 },
            ],
            { duration: 1400, easing: 'ease-in-out' }
          )
        );
      });

      const target = measureTarget(idx, mobile);
      currentTransformRef.current = target;

      const camAnim = trackAnim(
        anim(
          camEl,
          [
            { transform: 'translate(0px, 0px) scale(1)' },
            { transform: transformString(target) },
          ],
          { duration: 1400, easing: 'cubic-bezier(0.55, 0, 0.22, 1)' }
        )
      );

      if (camAnim) {
        await camAnim.finished.catch(() => undefined);
      }

      if (modeRef.current !== 'busy') return;

      await new Promise((res) => window.setTimeout(res, dur(100)));
      if (modeRef.current !== 'busy') return;

      await staggerPanelIn();
      if (modeRef.current === 'busy') {
        modeRef.current = 'detail';
      }
    },
    [getDimTargets, measureTarget, onZoomChange, setFocusClip, staggerPanelIn]
  );

  // Back to shelf
  const closeToShelf = useCallback(async () => {
    if (modeRef.current !== 'detail') return;
    modeRef.current = 'busy';

    const mobile = mobileFlagRef.current;
    const camEl = mobile ? mcamRef.current : cameraRef.current;
    const glows = mobile ? tileGlowRefs.current : desktopGlowRefs.current;

    await fadePanelOut();
    setPanelVisible(false);

    trackAnim(anim(shadeRef.current, [{ opacity: 0 }], { duration: 900, easing: 'ease-out' }));
    glows.forEach((el) => trackAnim(anim(el, [{ opacity: 0 }], { duration: 900, easing: 'ease-out' })));

    const dimTargets = getDimTargets(activeIndexRef.current, mobile);
    dimTargets.forEach((el) => {
      const isWall = el === mwallRef.current;
      trackAnim(
        anim(
          el,
          [
            { filter: isWall ? 'brightness(0.28) blur(1.6px)' : 'brightness(0.34) blur(1.6px)', offset: 0 },
            { filter: isWall ? 'brightness(0.56) blur(4px)' : 'brightness(0.7) blur(4px)', offset: 0.5 },
            { filter: isWall ? 'brightness(0.8) blur(0px)' : 'brightness(1) blur(0px)', offset: 1 },
          ],
          { duration: 1250, easing: 'ease-in-out' }
        )
      );
    });

    const fromT = currentTransformRef.current;
    const camAnim = trackAnim(
      anim(
        camEl,
        [
          { transform: transformString(fromT) },
          { transform: 'translate(0px, 0px) scale(1)' },
        ],
        { duration: 1250, easing: 'cubic-bezier(0.5, 0, 0.3, 1)' }
      )
    );

    if (camAnim) {
      await camAnim.finished.catch(() => undefined);
    }

    currentTransformRef.current = { tx: 0, ty: 0, s: 1 };

    if (!mobile) {
      const focusOut = trackAnim(
        anim(focusImgRef.current, [{ opacity: 0 }], { duration: 150, easing: 'ease-out' })
      );
      if (focusOut) await focusOut.finished.catch(() => undefined);
    }

    document.body.classList.remove('zoomed', 'zoomed-lock');
    onZoomChange?.(false);

    trackAnim(anim(copyRef.current, [{ opacity: 1 }], { duration: 300, easing: 'ease-out' }));
    trackAnim(anim(hintRef.current, [{ opacity: 1 }], { duration: 300, easing: 'ease-out' }));

    activeIndexRef.current = -1;
    modeRef.current = 'shelf';
  }, [fadePanelOut, getDimTargets, onZoomChange]);

  // Switch prev/next niche
  const switchNiche = useCallback(
    async (delta: number) => {
      if (modeRef.current !== 'detail') return;
      modeRef.current = 'busy';

      const prevIdx = activeIndexRef.current;
      const nextIdx = (prevIdx + delta + SHELF_PRODUCTS.length) % SHELF_PRODUCTS.length;
      const mobile = mobileFlagRef.current;
      const camEl = mobile ? mcamRef.current : cameraRef.current;
      const glows = mobile ? tileGlowRefs.current : desktopGlowRefs.current;

      const fadePromises: Promise<unknown>[] = [fadePanelOut()];
      if (!mobile) {
        const fOut = trackAnim(anim(focusImgRef.current, [{ opacity: 0 }], { duration: 200, easing: 'ease-out' }));
        if (fOut) fadePromises.push(fOut.finished.catch(() => undefined));
      }
      await Promise.all(fadePromises);

      activeIndexRef.current = nextIdx;
      setActiveIndex(nextIdx);

      // Cross-fade glows
      glows.forEach((el, i) => {
        trackAnim(
          anim(el, [{ opacity: i === nextIdx ? 1 : 0 }], { duration: 1400, easing: 'ease-in-out' })
        );
      });

      // Dim layers pulse
      if (!mobile) {
        trackAnim(
          anim(
            baseImgRef.current,
            [
              { filter: 'brightness(0.34) blur(1.6px)', offset: 0 },
              { filter: 'brightness(0.55) blur(5px)', offset: 0.4 },
              { filter: 'brightness(0.34) blur(1.6px)', offset: 1 },
            ],
            { duration: 1400, easing: 'ease-in-out' }
          )
        );
      } else {
        // Wall and reflections pulse
        if (mwallRef.current) {
          trackAnim(
            anim(
              mwallRef.current,
              [
                { filter: 'brightness(0.28) blur(1.6px)', offset: 0 },
                { filter: 'brightness(0.45) blur(5px)', offset: 0.4 },
                { filter: 'brightness(0.28) blur(1.6px)', offset: 1 },
              ],
              { duration: 1400, easing: 'ease-in-out' }
            )
          );
        }
        reflRefs.current.forEach((el) => {
          trackAnim(
            anim(
              el,
              [
                { filter: 'brightness(0.34) blur(1.6px)', offset: 0 },
                { filter: 'brightness(0.55) blur(5px)', offset: 0.4 },
                { filter: 'brightness(0.34) blur(1.6px)', offset: 1 },
              ],
              { duration: 1400, easing: 'ease-in-out' }
            )
          );
        });
        tileRefs.current.forEach((el, i) => {
          if (!el) return;
          if (i === nextIdx) {
            trackAnim(anim(el, [{ filter: 'brightness(1) blur(0px)' }], { duration: 1400, easing: 'ease-in-out' }));
          } else {
            trackAnim(
              anim(
                el,
                [
                  { filter: 'brightness(0.34) blur(1.6px)', offset: 0 },
                  { filter: 'brightness(0.55) blur(5px)', offset: 0.4 },
                  { filter: 'brightness(0.34) blur(1.6px)', offset: 1 },
                ],
                { duration: 1400, easing: 'ease-in-out' }
              )
            );
          }
        });
      }

      const fromT = currentTransformRef.current;
      const toT = measureTarget(nextIdx, mobile);
      currentTransformRef.current = toT;

      const camAnim = trackAnim(
        anim(
          camEl,
          [{ transform: transformString(fromT) }, { transform: transformString(toT) }],
          { duration: 1400, easing: 'cubic-bezier(0.55, 0, 0.22, 1)' }
        )
      );
      if (camAnim) await camAnim.finished.catch(() => undefined);

      if (!mobile) {
        setFocusClip(nextIdx);
        const fIn = trackAnim(anim(focusImgRef.current, [{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' }));
        if (fIn) await fIn.finished.catch(() => undefined);
      }

      await staggerPanelIn();
      modeRef.current = 'detail';
    },
    [fadePanelOut, measureTarget, setFocusClip, staggerPanelIn]
  );

  // Flying plushie Add to Bag
  const handleAddCurrentToBag = useCallback(() => {
    const idx = activeIndexRef.current;
    const prod = SHELF_PRODUCTS[idx];
    if (!prod || !prod.rect) return;

    const bagRect = getBagBubbleRect();
    if (!bagRect || prefersReducedMotion()) {
      onAddToBag(prod);
      return;
    }

    const mobile = mobileFlagRef.current;
    const t = currentTransformRef.current;
    const [l, top, r, b] = prod.rect;

    // 1. Plush region inside niche: x 6%..94%, y 50%..98%
    const nicheW = r - l;
    const nicheH = b - top;
    const plLeft = l + 0.06 * nicheW;
    const plRight = l + 0.94 * nicheW;
    const plTop = top + 0.5 * nicheH;
    const plBottom = top + 0.98 * nicheH;

    let screenX = window.innerWidth * 0.45;
    let screenY = window.innerHeight * 0.55;
    let screenW = 140;
    let screenH = 140;

    if (!mobile && frameRef.current) {
      const fr = frameRef.current.getBoundingClientRect();
      const ox = fr.left;
      const oy = fr.top;
      const ux = ox + (plLeft / 1440) * fr.width;
      const uy = oy + (plTop / 960) * fr.height;
      const uw = ((plRight - plLeft) / 1440) * fr.width;
      const uh = ((plBottom - plTop) / 960) * fr.height;

      screenX = ox + t.tx + (ux - ox) * t.s;
      screenY = oy + t.ty + (uy - oy) * t.s;
      screenW = uw * t.s;
      screenH = uh * t.s;
    } else if (mobile && mobileBoxes[idx]) {
      const box = mobileBoxes[idx];
      const stageRect = stageRef.current?.getBoundingClientRect();
      const ox = stageRect?.left ?? 0;
      const oy = stageRect?.top ?? 0;
      const ux = ox + box.x + box.w * 0.14;
      const uy = oy + box.y + box.h * 0.52;
      const uw = box.w * 0.72;
      const uh = box.h * 0.42;

      screenX = ox + t.tx + (ux - ox) * t.s;
      screenY = oy + t.ty + (uy - oy) * t.s;
      screenW = uw * t.s;
      screenH = uh * t.s;
    }

    const side = Math.max(48, Math.min(screenW, screenH));
    const startX = screenX + (screenW - side) / 2;
    const startY = screenY + (screenH - side) / 2;

    // Plate crop on square plush region
    const plW = plRight - plLeft;
    const plH = plBottom - plTop;
    const sqFrame = Math.min(plW, plH);
    const cropX0 = plLeft + (plW - sqFrame) / 2;
    const cropY0 = plTop + (plH - sqFrame) / 2;
    const bgSizeX = (1440 / sqFrame) * 100;
    const bgSizeY = (960 / sqFrame) * 100;
    const bgPosX = (cropX0 / (1440 - sqFrame)) * 100;
    const bgPosY = (cropY0 / (960 - sqFrame)) * 100;

    const flyEl = document.createElement('div');
    flyEl.className = 'fly';
    flyEl.style.width = `${side}px`;
    flyEl.style.height = `${side}px`;

    const inner = document.createElement('i');
    inner.style.backgroundImage = `url("${plateUrl}")`;
    inner.style.backgroundSize = `${bgSizeX.toFixed(2)}% ${bgSizeY.toFixed(2)}%`;
    inner.style.backgroundPosition = `${bgPosX.toFixed(2)}% ${bgPosY.toFixed(2)}%`;
    flyEl.appendChild(inner);
    document.body.appendChild(flyEl);

    const bagCenterX = bagRect.left + bagRect.width / 2;
    const bagCenterY = bagRect.top + bagRect.height / 2;
    const endX = bagCenterX - side / 2;
    const endY = bagCenterY - side / 2;
    const peakCenterY = Math.max(bagCenterY - 18, 6 + 0.11 * side);
    const peakY = peakCenterY - side / 2;
    const midY = (startY + peakY) / 2;

    flyEl.animate(
      [
        { transform: `translateX(${startX.toFixed(1)}px)` },
        { transform: `translateX(${endX.toFixed(1)}px)` },
      ],
      { duration: 702, easing: 'cubic-bezier(0.4, 0, 0.3, 1)', fill: 'forwards' }
    );

    const verticalAnim = inner.animate(
      [
        {
          transform: `translateY(${startY.toFixed(1)}px) scale(1)`,
          borderRadius: '18%',
          opacity: 1,
          offset: 0,
        },
        {
          transform: `translateY(${midY.toFixed(1)}px) scale(0.5)`,
          borderRadius: '50%',
          opacity: 1,
          offset: 0.4,
        },
        {
          transform: `translateY(${peakY.toFixed(1)}px) scale(0.22)`,
          borderRadius: '50%',
          opacity: 1,
          offset: 0.72,
        },
        {
          transform: `translateY(${endY.toFixed(1)}px) scale(0.06)`,
          borderRadius: '50%',
          opacity: 0.85,
          offset: 1,
        },
      ],
      { duration: 900, easing: 'linear', fill: 'forwards' }
    );

    verticalAnim.onfinish = () => {
      flyEl.remove();
      onAddToBag(prod);
    };
  }, [getBagBubbleRect, mobileBoxes, onAddToBag, plateUrl]);

  // Keyboard navigation (Escape, ArrowLeft, ArrowRight)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (modeRef.current !== 'detail') return;
      if (e.key === 'Escape') {
        e.preventDefault();
        closeToShelf();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        switchNiche(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        switchNiche(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closeToShelf, switchNiche]);

  // Resize handler: crossing breakpoint resets to shelf; same layout in detail re-snaps
  useEffect(() => {
    const onResize = () => {
      const nowMobile = isMobileViewport();
      setIsMobile(nowMobile);
      computeMobileLayout();

      if (nowMobile !== mobileFlagRef.current) {
        mobileFlagRef.current = nowMobile;
        cancelAllAnims();
        document.body.classList.remove('zoomed', 'zoomed-lock');
        onZoomChange?.(false);
        modeRef.current = 'shelf';
        activeIndexRef.current = -1;
        currentTransformRef.current = { tx: 0, ty: 0, s: 1 };
        setPanelVisible(false);

        if (cameraRef.current) cameraRef.current.style.transform = '';
        if (mcamRef.current) mcamRef.current.style.transform = '';
        if (baseImgRef.current) baseImgRef.current.style.filter = '';
        if (focusImgRef.current) focusImgRef.current.style.opacity = '0';
        if (shadeRef.current) shadeRef.current.style.opacity = '0';
        if (copyRef.current) copyRef.current.style.opacity = '1';
        if (hintRef.current) hintRef.current.style.opacity = '1';
        return;
      }

      if (modeRef.current === 'detail' && activeIndexRef.current >= 0) {
        const camEl = nowMobile ? mcamRef.current : cameraRef.current;
        const target = measureTarget(activeIndexRef.current, nowMobile);
        currentTransformRef.current = target;
        if (camEl) {
          anim(camEl, [{ transform: transformString(target) }], { duration: 0 });
        }
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [cancelAllAnims, computeMobileLayout, measureTarget, onZoomChange]);

  // Cleanup scroll lock on unmount
  useEffect(() => {
    return () => {
      document.body.classList.remove('zoomed', 'zoomed-lock');
    };
  }, []);

  const currentProduct = SHELF_PRODUCTS[activeIndex] ?? SHELF_PRODUCTS[0];

  return (
    <section
      id="atelier-shelf"
      ref={stageRef}
      className="hero-stage"
      aria-label="معرض رف بافل التفاعلي"
    >
      {/* Desktop hint (top right below brand) */}
      <p
        ref={hintRef}
        className="hidden md:block rtl-content pointer-events-none"
        style={{
          position: 'absolute',
          right: 'calc(39 * var(--n))',
          top: 'calc(96 * var(--n))',
          zIndex: 14,
          fontSize: 'calc(11 * var(--n))',
          color: 'var(--muted)',
          letterSpacing: '0.04em',
        }}
      >
        اختر كوّة للاقتراب والمعاينة
      </p>

      {/* DESKTOP STAGE */}
      <div className="box" onMouseLeave={handleLeaveAll}>
        <div className="frame" ref={frameRef}>
          <div className="camera" ref={cameraRef}>
            <img
              ref={baseImgRef}
              className="base"
              src={plateUrl}
              alt="جدار أتيليه بافل الحجري وخمس كوى مضاءة تضم دمى محشوة يدوية"
              referrerPolicy="no-referrer"
            />
            <img
              ref={focusImgRef}
              className="focus"
              src={plateUrl}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
            />
            <div className="floorfade" />

            {SHELF_PRODUCTS.map((p, idx) => {
              const [l, t, r, b] = p.rect!;
              return (
                <div
                  key={p.id}
                  ref={(el) => {
                    desktopGlowRefs.current[idx] = el;
                  }}
                  className="glow"
                  style={{
                    left: `${(l / 1440) * 100}%`,
                    top: `${(t / 960) * 100}%`,
                    width: `${((r - l) / 1440) * 100}%`,
                    height: `${((b - t) / 960) * 100}%`,
                  }}
                />
              );
            })}
          </div>

          <div className="ui">
            {SHELF_PRODUCTS.map((p, idx) => {
              const [l, t, r, b] = p.rect!;
              const cxPct = (((l + r) / 2) / 1440) * 100;
              return (
                <React.Fragment key={p.id}>
                  <button
                    ref={(el) => {
                      desktopHitRefs.current[idx] = el;
                    }}
                    type="button"
                    className="hit"
                    aria-label={`${p.fullName}، ${formatEGP(p.priceEGP)}`}
                    style={{
                      left: `${(l / 1440) * 100}%`,
                      top: `${(t / 960) * 100}%`,
                      width: `${((r - l) / 1440) * 100}%`,
                      height: `${((b - t) / 960) * 100}%`,
                    }}
                    onMouseEnter={() => handleHover(idx)}
                    onFocus={() => handleHover(idx)}
                    onBlur={handleLeaveAll}
                    onClick={() => openNiche(idx)}
                  />
                  <div
                    ref={(el) => {
                      desktopLabelRefs.current[idx] = el;
                    }}
                    className="label"
                    style={{ left: `${cxPct}%` }}
                  >
                    <div className="label-name">{p.fullName}</div>
                    <div className="label-meta tabular-nums">
                      <svg
                        viewBox="0 0 10 9"
                        fill="currentColor"
                        aria-hidden="true"
                        style={{
                          width: 'calc(10 * var(--u))',
                          height: 'calc(9 * var(--u))',
                          color: 'var(--peach)',
                        }}
                      >
                        <path d="M5 8.5C4.7 8.2 0.5 5.1 0.5 2.7 0.5 1.3 1.6 0.3 2.9 0.3c.9 0 1.7.5 2.1 1.2.4-.7 1.2-1.2 2.1-1.2 1.3 0 2.4 1 2.4 2.4 0 2.4-4.2 5.5-4.5 5.8z" />
                      </svg>
                      <span>
                        إصدار {p.editionNumber} · {formatEGP(p.priceEGP)}
                      </span>
                    </div>
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>

      {/* PHONE & TABLET STAGE (2 over 3 niches on stone wall) */}
      <div className="mbox" aria-hidden={!isMobile}>
        <div className="mcam" ref={mcamRef}>
          <div
            className="mwall"
            ref={mwallRef}
            style={stoneUrl ? { backgroundImage: `url("${stoneUrl}")` } : undefined}
          />

          {SHELF_PRODUCTS.map((p, idx) => {
            const box = mobileBoxes[idx];
            if (!box || !p.rect) return null;
            const crop = getNicheCropStyle(p.rect, plateUrl, 22, 22);
            return (
              <React.Fragment key={p.id}>
                <button
                  ref={(el) => {
                    tileRefs.current[idx] = el;
                  }}
                  type="button"
                  className="tile"
                  aria-label={`${p.fullName}، ${formatEGP(p.priceEGP)}`}
                  style={{
                    left: `${box.x}px`,
                    top: `${box.y}px`,
                    width: `${box.w}px`,
                    height: `${box.h}px`,
                    ...crop,
                  }}
                  onClick={() => openNiche(idx)}
                >
                  <div
                    ref={(el) => {
                      tileGlowRefs.current[idx] = el;
                    }}
                    className="glow"
                  />
                </button>
                <div
                  ref={(el) => {
                    mlabelRefs.current[idx] = el;
                  }}
                  className="mlabel"
                  style={{
                    left: `${box.x + box.w / 2}px`,
                    top: `${box.y + box.h + 4 * mobileP}px`,
                  }}
                >
                  <div className="mlabel-name">{p.fullName}</div>
                  <div className="mlabel-meta tabular-nums">
                    إصدار {p.editionNumber} · {formatEGP(p.priceEGP)}
                  </div>
                </div>
              </React.Fragment>
            );
          })}

          {/* Reflections under bottom 3 niches */}
          {SHELF_PRODUCTS.slice(2).map((p, subIdx) => {
            const box = mobileBoxes[subIdx + 2];
            if (!box || !p.rect) return null;
            const crop = getNicheCropStyle(p.rect, plateUrl, 22, 22);
            return (
              <div
                key={`refl-${p.id}`}
                ref={(el) => {
                  reflRefs.current[subIdx] = el;
                }}
                className="refl"
                style={{
                  left: `${box.x}px`,
                  top: `${box.y + box.h + 2 * mobileP}px`,
                  width: `${box.w}px`,
                  height: `${box.h}px`,
                  ...crop,
                }}
              />
            );
          })}
        </div>
      </div>

      {/* HERO BOTTOM COPY */}
      <div className="copy" ref={copyRef}>
        <p className="copy-eyebrow">أتيليه الدمى المحشوة · المجموعة الأولى</p>
        <h1 className="copy-title">
          حضانة <em>الليل</em> الهادئ
        </h1>
        <p className="copy-sub">
          خمسة أصدقاء مخيطون يدوياً ومرقّمون بعناية، بانتظارك في متجر بافل المصري.
        </p>
        <p className="copy-mobile-hint">المس أي كوّة للاقتراب والمعاينة</p>

        <div className="mt-5 pointer-events-auto inline-flex justify-center">
          <button
            type="button"
            onClick={onScrollToStore}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-full border border-[rgba(248,239,228,0.22)] bg-[rgba(15,11,8,0.52)] backdrop-blur-md text-xs sm:text-sm text-[#f8efe4] hover:border-[#f5d09f] hover:text-[#f5d09f] transition-colors whitespace-nowrap"
          >
            <span>تصفح المتجر الكامل (١١ دمية)</span>
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* ZOOM SHADE */}
      <div className="shade" ref={shadeRef} />

      {/* ZOOMED PRODUCT DETAIL PANEL (4 staggered .g groups) */}
      <section
        ref={panelRef}
        className={`panel ${panelVisible ? 'on' : ''}`}
        aria-live="polite"
        aria-label="تفاصيل الدمية المختارة"
      >
        <div
          className="g"
          ref={(el) => {
            panelGroupRefs.current[0] = el;
          }}
        >
          <p className="panel-eyebrow">
            إصدار {currentProduct.editionNumber} · دمية محشوة بخياطة يدوية
          </p>
        </div>

        <div
          className="g"
          ref={(el) => {
            panelGroupRefs.current[1] = el;
          }}
        >
          <h2 className="panel-name">
            {currentProduct.firstWord} <em>{currentProduct.secondWord}</em>
          </h2>
          <p className="panel-desc">{currentProduct.description}</p>
        </div>

        <div
          className="g"
          ref={(el) => {
            panelGroupRefs.current[2] = el;
          }}
        >
          <div className="panel-specs">
            <div className="panel-row">
              <span className="panel-key">نوع الفرو</span>
              <span className="panel-val">{currentProduct.fur}</span>
            </div>
            <div className="panel-row">
              <span className="panel-key">المقاس</span>
              <span className="panel-val">{currentProduct.sizeCm}</span>
            </div>
            <div className="panel-row">
              <span className="panel-key">الحشو</span>
              <span className="panel-val">{currentProduct.filling}</span>
            </div>
          </div>
        </div>

        <div
          className="g"
          ref={(el) => {
            panelGroupRefs.current[3] = el;
          }}
        >
          <div className="panel-price-row">
            <span className="panel-price tabular-nums">{formatEGP(currentProduct.priceEGP)}</span>
            <span className="panel-size-tag">
              {currentProduct.sizeCm} · إصدار قياسي مرقّم
            </span>
          </div>

          <button
            type="button"
            className="panel-add-btn"
            onClick={handleAddCurrentToBag}
          >
            <span>أضف إلى الحقيبة</span>
          </button>

          <div className="panel-footer">
            <button type="button" className="panel-back-btn" onClick={closeToShelf}>
              <svg
                viewBox="0 0 12 12"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ width: '12px', height: '12px' }}
                aria-hidden="true"
              >
                <path d="M2 6h8M7 3l3 3-3 3" />
              </svg>
              <span>العودة إلى الرف</span>
            </button>

            <div className="panel-nav">
              <button
                type="button"
                className="panel-circle-btn"
                aria-label="الدمية السابقة"
                onClick={() => switchNiche(-1)}
              >
                <svg
                  viewBox="0 0 12 12"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ width: '11px', height: '11px' }}
                  aria-hidden="true"
                >
                  <path d="M4.5 2.5L8 6l-3.5 3.5" />
                </svg>
              </button>
              <span className="panel-counter">
                {currentProduct.editionNumber} / 05
              </span>
              <button
                type="button"
                className="panel-circle-btn"
                aria-label="الدمية التالية"
                onClick={() => switchNiche(1)}
              >
                <svg
                  viewBox="0 0 12 12"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ width: '11px', height: '11px' }}
                  aria-hidden="true"
                >
                  <path d="M7.5 2.5L4 6l3.5 3.5" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </section>
    </section>
  );
};
