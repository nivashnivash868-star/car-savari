export function Icon({name, size=21}:{name:string;size?:number}) {
 const path:Record<string, React.ReactNode>={
  orbit:<><path d="M5 7.5C2.9 8.4 1.6 10 1.6 12c0 3 4.6 5.5 10.4 5.5S22.4 15 22.4 12c0-2-1.3-3.6-3.4-4.5M9.2 14.6l3.3 2.9-3.3 3"/><path d="m7 6.4 5-2.7 5 2.7v5.2l-5 2.6-5-2.6Zm.2 0 4.8 2.7 4.8-2.7M12 9v5"/></>,
  wheel:<><circle cx="12" cy="12" r="9.3"/><circle cx="12" cy="12.5" r="1.8"/><path d="M3 10q9-2 18 0m-18 2q7 .2 7 9m11-9q-7 .2-7 9"/></>,
  calendar:<><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 5 2.5 2.5L16 13"/></>,
  close:<path d="M5 5l14 14M5 19 19 5"/>,
  menu:<path d="M2 8h20M2 16h20"/>,
  left:<path d="m15 5-7 7 7 7"/>,right:<path d="m9 5 7 7-7 7"/>,
  down:<path d="m5 9 7 7 7-7"/>,
  scroll:<><rect x="5.5" y="1" width="13" height="22" rx="6.5"/><path d="M12 6v4"/></>,
  plus:<path d="M5 12h14M12 5v14"/>, minus:<path d="M5 12h14"/>,
  reset:<path d="M4 5v5h5M4.5 9A8.2 8.2 0 1 1 5 16"/>,
  info:<><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.5"/></>,
  door:<path d="M4 20V9l5-5h11v16Zm0-9h16m-6 3h3"/>,
  car:<><path d="M3 17V11l3-6h12l3 6v6ZM3 17v2M21 17v2M3 10h18M6 14h2m8 0h2"/></>,
 };
 return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{path[name]}</svg>
}
export function Logo(){return <a className="logo" href="#home" aria-label="Car Savari home">
<svg width="46" height="28" fill="currentColor" viewBox="0 0 50 28" aria-hidden="true"><path d="M1 24 11 4h21l-3 6H15l-4 8h10l-3 6Z"/><path d="m21 24 3-6h13l-11-4 2-3h12l5 2 2 3-4 8ZM32 10l3-6h15l-3 6Z" fill="#ff773a"/></svg>
<span>CAR SAVARI</span></a>}
