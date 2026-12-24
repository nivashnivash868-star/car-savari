import React,{useEffect,useState} from "react";
import Car from "./Car";import { cars, recipient, Vehicle } from "./content";
export function Specs({ car, full = false }: { car: Vehicle; full?: boolean }) {
  const rows = [
    ["Power", car.power + " PS"],
    ["Powertrain", car.fuel],
    ["Seats", car.seats],
    ["Drive", car.drive],
    ["Transmission", car.gear],
    ["Finish", car.paint],
  ];
  return (
    <dl>
      {rows.slice(0, full ? 6 : 3).map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}
function today() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
export function Viewing({
  index,
  choose,
}: {
  index: number;
  choose: (i: number) => void;
}) {
  const [draft, set] = useState(""),
    [err, error] = useState(""),
    [copied, copy] = useState(false);
  const draftRef = React.useRef<HTMLDivElement>(null);
  useEffect(()=>{ if(draft) draftRef.current?.scrollIntoView({block:"nearest"}); },[draft]);
  useEffect(() => {
    set("");
    error("");
  }, [index]);
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    let f = e.currentTarget,
      fields = Array.from(
        f.querySelectorAll<HTMLInputElement | HTMLSelectElement>(
          "input,select",
        ),
      ),
      bad = fields.filter((x) => !x.validity.valid || !x.value.trim());
    if (bad.length) {
      error(
        "Please complete the highlighted fields and choose today or a future date.",
      );
      bad[0].focus();
      return;
    }
    const d = Object.fromEntries(new FormData(f)),
      body =
        "I would like to view the " +
        cars[index].paint +
        " " +
        cars[index].model +
        " on " +
        d.date +
        " in the " +
        d.time +
        ". Please confirm availability.\n\n" +
        d.notes +
        "\n" +
        d.name +
        "\n" +
        d.email;
    set(body);
    error("");
    copy(false);
  }
  return (
    <section id="viewing" data-ground="2">
      <div className="wrap split">
        <div>
          <small>Viewing request</small>
          <h2>Request a viewing</h2>
          <p>
            Choose a car and a preferred time. You’ll review the request in your
            email app before sending it.
          </p>
          <Car vehicle={cars[index]} />
        </div>
        <form
          className={"request " + (err ? "invalid" : "")}
          onSubmit={submit}
          noValidate
          onChange={() => {
            set("");
            error("");
          }}
        >
          <label>
            Vehicle
            <select
              value={index}
              name="car"
              onChange={(e) => choose(+e.target.value)}
            >
              {cars.map((c, i) => (
                <option key={i} value={i}>
                  {c.model} · {c.paint}
                </option>
              ))}
            </select>
          </label>
          <label>
            Your name
            <input required name="name" autoComplete="name" pattern=".*\S.*" />
          </label>
          <label>
            Email address
            <input required name="email" type="email" autoComplete="email" />
          </label>
          <div className="pair">
            <label>
              Preferred date
              <input type="date" name="date" min={today()} required />
            </label>
            <label>
              Preferred time
              <select name="time" required defaultValue="">
                <option value="" disabled>
                  Select a time
                </option>
                <option>Morning</option>
                <option>Afternoon</option>
                <option>Evening</option>
              </select>
            </label>
          </div>
          <label>
            Notes (optional)
            <textarea name="notes" rows={2} />
          </label>
          {err && <p role="alert">{err}</p>}
          <button className="pill">
            Prepare email
          </button>
          <p className="hint">
            Demo form. The showroom email is a placeholder. No appointment is reserved.
          </p>
          {draft && (
            <div role="status" ref={draftRef} className="draft">
              Your draft is ready. Replace the placeholder address before sending.<pre>{draft}</pre>
              <a
                href={
                  "mailto:" +
                  recipient +
                  "?subject=" +
                  encodeURIComponent("Viewing request — " + cars[index].model) +
                  "&body=" +
                  encodeURIComponent(draft)
                }
              >
                Open email app
              </a>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(draft);
                    copy(true);
                  } catch {
                    window
                      .getSelection()
                      ?.selectAllChildren(document.querySelector("pre")!);
                  }
                }}
              >
                {copied ? "Copied" : "Copy request"}
              </button>
            </div>
          )}
        </form>
      </div>
    </section>
  );
}
