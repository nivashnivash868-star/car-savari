import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import * as T from "three";
import { SpringValue } from "@react-spring/web";
import { g, ground } from "./motion/gsap";
const shader = `
varying vec2 uvv;
uniform float uW[7],t,scroll,flash,light;
uniform vec2 lead,body;
float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise(vec2 p){vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);}
float fbm(vec2 p){float s=0.,a=.53;for(int i=0;i<4;i++){s+=noise(p)*a;p=mat2(1.6,1.2,-1.2,1.6)*p+3.;a*=.5;}return s;}
float pool(vec2 p,float d,float size){vec2 v=lead-p;p+=step(length(v),d+.00001)*v*min(.3,.08/max(.001,length(v)));v=uvv-p;return exp(-dot(v,v)*size);}
void main(){
vec2 uv=uvv+(lead-body)*exp(-6.*distance(uvv,body));
float q=fbm(uv*1.4+t*.04),r=fbm(uv*1.4+q*1.6-t*.03),f=fbm(uv*1.4+r*1.2);
vec2 a=vec2(.49,.24-scroll)+.085*vec2(sin(t*.235),cos(t*.16)),b=vec2(.13,.47)+.11*vec2(sin(t*.18),cos(t*.26)),c=vec2(.9,.51)+.1*vec2(cos(t*.22),sin(t*.2));
float d=min(distance(a,lead),min(distance(b,lead),distance(c,lead)));
float edge=abs(uv.x-.5)*2.;
float h=(.67-uv.y)*.86+f*.49-.12;
float x=uW[0]*h+uW[1]*(edge*.58-.12+f*.19)+uW[2]*(f*.49+.05)+uW[3]*f*.34+uW[4]*(.21+f*.72)+uW[5]*(.11+f*.58)+uW[6]*(h+.09);
vec3 col=mix(vec3(.027,.008,.012),vec3(.227,.024,.02),smoothstep(.02,.26,x));
col=mix(col,vec3(.48,.039,.031),smoothstep(.26,.46,x));
col=mix(col,vec3(.77,.078,.055),smoothstep(.46,.65,x));
col=mix(col,vec3(1,.165,.07),smoothstep(.65,.85,x));
col=mix(col,vec3(1,.48,0),smoothstep(.85,1.,x));
float k=uW[0]*smoothstep(0.,1.2,t)*.4+uW[0]*.6+uW[1]*.24+uW[2]*.32+uW[3]*.13+uW[4]*light+uW[5]*.45+uW[6];
col+=k*(pool(a,d,15.)*mix(vec3(1,.29,.01),vec3(1,.7,0),flash)+ (pool(b,d,19.)+pool(c,d,17.))*mix(vec3(.82,.062,.018),vec3(1,.7,0),flash));
col*=1.-.5*dot(uvv-.5,uvv-.5)*2.;
gl_FragColor=vec4(col+(hash(gl_FragCoord.xy)-hash(gl_FragCoord.yx+5.))*1.2/255.,1.);
}`;
export default function Field({ still }: { still: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!,
      gl = canvas.getContext("webgl2", { alpha: false });
    if (!gl) {
      const sections = [
        ...document.querySelectorAll<HTMLElement>("[data-ground]"),
      ];
      function change() {
        const id =
          sections.findLast(
            (s) => s.getBoundingClientRect().top <= innerHeight / 2,
          )?.dataset.ground || "0";
        document.documentElement.dataset.look = id;
      }
      change();
      window.addEventListener("scroll", change);
      return () => window.removeEventListener("scroll", change);
    }
    const renderer = new T.WebGLRenderer({ canvas, context: gl }),
      geo = new T.BufferGeometry();
    geo.setAttribute(
      "position",
      new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3),
    );
    const pointer = new T.Vector2(0.5, 0.5),
      weights = Array.from({ length: 7 }, (_, i) => new SpringValue(i ? 0 : 1));
    const u = {
      t: { value: still ? 2 : 0 },
      lead: { value: pointer.clone() },
      body: { value: pointer.clone() },
      scroll: { value: 0 },
      flash: { value: 0 },
      light: { value: 1 },
      uW: { value: weights.map((w) => w.get()) },
    };
    const mat = new T.ShaderMaterial({
      uniforms: u,
      vertexShader:
        "varying vec2 uvv;void main(){uvv=position.xy*.5+.5;gl_Position=vec4(position,1.);}",
      fragmentShader: shader,
    });
    const mesh = new T.Mesh(geo, mat),
      cam = new T.Camera();
    mesh.frustumCulled = false;
    let last = 0,
      current = -1,
      dirty = true,
      flashed = false;
    function resize() {
      renderer.setPixelRatio(innerWidth < 768 ? 0.5 : 0.7);
      renderer.setSize(innerWidth, innerHeight, false);
      dirty = true;
    }
    function move(e: PointerEvent) {
      pointer.set(e.clientX / innerWidth, 1 - e.clientY / innerHeight);
    }
    const sections = [
      ...document.querySelectorAll<HTMLElement>("[data-ground]"),
    ];
    function frame(time: number) {
      if (
        document.hidden ||
        time - last <
          (innerWidth < 768
            ? 1 / 30
            : matchMedia("(pointer:coarse)").matches
              ? 1 / 45
              : 0) -
            0.0005
      )
        return;
      const section = sections.findLast(
          (s) => s.getBoundingClientRect().top <= innerHeight / 2,
        ),
        id = Number(section?.dataset.ground || 0);
      if (current !== id) {
        current = id;
        dirty = true;
        weights.forEach((w, i) =>
          w.start({ to: +(i === id), config: ground, immediate: still }),
        );
        document.documentElement.dataset.look = String(id);
      }
      if (still && !dirty) return;
      dirty = false;
      let dt = Math.min(0.05, Math.max(0.0042, time - last));
      last = time;
      if (!still) {
        u.t.value += dt;
        u.lead.value.lerp(pointer, 1 - 0.895 ** (dt * 60));
        u.body.value.lerp(pointer, 1 - 0.957 ** (dt * 60));
        if (id === 4 && !flashed && section?.id === "Illumination") {
          flashed = true;
          u.flash.value = 1;
          g.to(u.flash, { value: 0, delay: 0.3, duration: 1.2 });
        }
      }
      u.light.value = section?.id === "contact" ? 0.6 : 1;
      u.scroll.value = Math.min(1, scrollY / innerHeight) * 0.15;
      let sum = weights.reduce((s, w) => s + w.get(), 0);
      u.uW.value = weights.map((w) => w.get() / sum);
      renderer.render(mesh, cam);
    }
    resize();
    frame(1);
    g.ticker.add(frame);
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", move);
    return () => {
      g.ticker.remove(frame);
      weights.forEach((w) => w.stop());
      g.killTweensOf(u.flash);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", move);
      geo.dispose();
      mat.dispose();
      renderer.dispose();
    };
  }, [still]);
  return createPortal(
    <>
      <div className="field">
        <canvas ref={ref} />
      </div>
      <div className="grain" />
    </>,
    document.body,
  );
}
