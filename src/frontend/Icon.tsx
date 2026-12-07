/** Iconos de trazo de PYROS: un solo juego de rutas de 24 × 24 para toda la interfaz. */
export type IconName = 'grid'|'chart'|'orbit'|'spark'|'book'|'arrow'|'play'|'layers'|'filter'|'save'|'close'|'out'|'chevron'|'check'|'menu'|'source'|'data'|'user'|'sliders'|'pause'|'prev'|'next';
const paths:Record<IconName,string> = {
  grid:'M4 4h7v7H4Zm9 0h7v7h-7ZM4 13h7v7H4Zm9 4h7m-3.5-3.5v7',
  sliders:'M4 7h9m4 0h3M4 17h3m4 0h9M15 4v6M9 14v6', chart:'M3 4v16h18M7 15l4-5 4 2 5-7', orbit:'M20 12a8 8 0 1 1-8-8M18 3v6m-3-3h6M3 18l17-9',
  spark:'m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z',
  book:'M5 3h14v17H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm0 13h14M8 7h7',
  arrow:'M4 12h15m-6-6 6 6-6 6', play:'m7 4 13 8-13 8Z', layers:'m12 3 9 5-9 5-9-5Zm-9 9 9 5 9-5m-18 5 9 5 9-5',
  filter:'M4 7h16M7 12h10m-7 5h4',save:'M6 3h12v18l-6-4-6 4Z',close:'m5 5 14 14M19 5 5 19',
  out:'M14 3h7v7m0-7L10 14m-1-9H4v15h15v-5',chevron:'m6 9 6 6 6-6',check:'m3 12 6 6L21 5',menu:'M3 6h18M3 12h18M3 18h18',
  source:'M6 3h8l4 4v14H6Zm7 0v5h5M9 12h6m-6 4h6',
  data:'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3Zm0 0v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
  user:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9a7 7 0 0 1 14 0',
  pause:'M9 5v14m6-14v14', prev:'m15 5-7 7 7 7', next:'m9 5 7 7-7 7'
};
export function Icon({name,size=17}:{name:IconName;size?:number}) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>;
}
