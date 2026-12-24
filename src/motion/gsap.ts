import {
  gsap,
  ScrollTrigger,
  SplitText,
  DrawSVGPlugin,
  MotionPathPlugin,
  MorphSVGPlugin,
  CustomEase,
  Flip,
  ScrambleTextPlugin,
} from "gsap/all";
import { useGSAP } from "@gsap/react";
import { SpringValue } from "@react-spring/web";
gsap.registerPlugin(
  useGSAP,
  ScrollTrigger,
  SplitText,
  DrawSVGPlugin,
  MotionPathPlugin,
  MorphSVGPlugin,
  CustomEase,
  Flip,
  ScrambleTextPlugin,
);
Object.entries({
  entrance: "0.2,0,0,1",
  glide: "0.25,1,0.5,1",
  text: "0.16,1,0.3,1",
  wipe: "0.77,0,0.175,1",
  rule: "0.85,0,0.15,1",
  rise: "0.22,1,0.36,1",
}).forEach(([k, v]) => CustomEase.create(k, v));
export { gsap as g, ScrollTrigger, Flip, SplitText, useGSAP };
export const spring = (tension: number, friction: number, mass = 1) => ({
  tension,
  friction,
  mass,
});
export const standard = spring(280, 32),
  soft = spring(120, 26),
  ground = spring(90, 26),
  heavy = spring(120, 34, 2.4),
  icon = spring(200, 14),
  chart = spring(390, 27);
export function animate(
  el: Element,
  from: gsap.TweenVars,
  config: typeof standard & { clamp?: boolean } = standard,
  delay = 0,
) {
  const v = new SpringValue(0),
    tween = gsap.from(el, { ...from, paused: true, ease: "none", duration: 1 });
  v.start({ to: 1, config, delay, onChange: () => tween.progress(v.get()) });
  return () => v.stop();
}
export function LetterBuild(el: Element, delay = 0, hot = false) {
  return SplitText.create(el, {
    type: "lines,chars",
    mask: "lines",
    autoSplit: true,
    onSplit: (s) => {
      let tl = gsap.timeline({ delay }).from(s.chars, {
        yPercent: 115,
        rotation: 7,
        transformOrigin: "bottom left",
        duration: 0.62,
        stagger: Math.min(0.022, 0.3 / s.chars.length),
        ease: "text",
      });
      if (hot)
        tl.to(
          s.chars,
          {
            textShadow: "0 0 18px #ffb300",
            duration: 0.3,
            yoyo: true,
            repeat: 1,
            stagger: 0.022,
          },
          0.25,
        );
      return tl;
    },
  });
}
export function MaskRise(el: Element) {
  return SplitText.create(el, {
    type: "lines",
    mask: "lines",
    autoSplit: true,
    onSplit: (s) =>
      gsap.from(s.lines, {
        yPercent: 110,
        duration: 0.7,
        stagger: 0.09,
        ease: "text",
      }),
  });
}
export function FocusSweep(el: Element, delay = 0) {
  gsap.set(el, {
    maskImage:
      "linear-gradient(90deg,black calc(var(--reveal) - 40%),transparent var(--reveal))",
    "--reveal": "140%",
  });
  return animate(
    el,
    {
      opacity: 0,
      filter: "blur(8px)",
      "--reveal": "0%",
      onComplete: () =>
        gsap.set(el, { clearProps: "filter,maskImage,opacity" }),
    },
    soft,
    delay,
  );
}
export function Ambient(el: Element, tl: gsap.core.Timeline) {
  let seen = false;
  function update() {
    tl.paused(!seen || document.hidden);
  }
  tl.pause();
  const io = new IntersectionObserver(
    ([e]) => {
      seen = e.intersectionRatio >= 0.1;
      update();
    },
    { threshold: 0.1 },
  );
  io.observe(el);
  document.addEventListener("visibilitychange", update);
  return () => {
    io.disconnect();
    document.removeEventListener("visibilitychange", update);
    tl.kill();
  };
}
