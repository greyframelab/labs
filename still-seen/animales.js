// STILL SEEN · los doce. Registros por año de GBIF (consulta de la API, faceta "year", 28 dic 2026).
// fin: año del último individuo conocido (modo 'died') o de la última vez que se vio u oyó ('seen').
// obs: solo en el tigre, los registros posteriores que GBIF marca como OBSERVATION: gente que dice haberlo visto.
const F=s=>Object.fromEntries(s.trim().split(/[\s,]+/).map(p=>p.split(':').map(Number)));
export const HOY=2026;                                             // hasta aqui llegan los datos guardados y el sonido
export const ahora=()=>Math.max(HOY,new Date().getFullYear());     // hasta aqui llega la linea del tiempo
export const ANIMALES=[
{id:'thylacinus',cod:'tasmanian_tiger',en:'Tasmanian tiger',es:'Tigre de Tasmania',sci:'Thylacinus cynocephalus',largo:'1.8 m',ini:1885,fin:1936,fecha:'1936-09-07',modo:'died',com:'the last one dies',despues:'people keep reporting it',cab:[.66,.62],total:592,
 rec:F('1844:4 1864:1 1866:3 1870:2 1872:1 1885:3 1888:3 1891:1 1893:2 1897:2 1900:2 1901:1 1902:1 1903:1 1904:1 1905:1 1908:1 1909:2 1912:2 1913:1 1919:1 1922:2 1923:1 1938:2 1944:1 1947:1 1948:1 1950:1 1952:2 1954:2 1955:2 1956:2 1957:4 1959:6 1960:2 1961:9 1962:3 1963:5 1964:6 1965:3 1966:7 1967:8 1968:12 1969:21 1970:9 1971:8 1972:12 1973:10 1974:5 1975:3 1976:1 1977:1 1978:5 1995:2 1998:1 2000:1 2014:1'),
 obs:F('1944:1 1947:1 1948:1 1950:1 1952:2 1954:2 1955:1 1956:1 1957:4 1959:6 1960:2 1961:9 1962:3 1963:5 1964:6 1965:3 1966:7 1967:8 1968:12 1969:20 1970:9 1971:8 1972:12 1973:10 1974:5 1975:3 1976:1 1977:1 1978:5 1995:1 2000:1')},
{id:'ectopistes',cod:'passenger_pigeon',en:'Passenger pigeon',es:'Paloma migratoria',sci:'Ectopistes migratorius',largo:'40 cm',ini:1860,fin:1914,fecha:'1914-09-01',modo:'died',com:'Martha, the last one, dies',despues:'only remains',cab:[.55,.82],total:1702,
 rec:F('1860:35 1861:6 1862:15 1863:16 1864:3 1865:2 1866:5 1867:6 1868:9 1869:14 1870:37 1871:12 1872:14 1873:12 1874:29 1875:36 1876:22 1877:28 1878:46 1879:29 1880:26 1881:17 1882:36 1883:17 1884:27 1885:27 1886:31 1887:40 1888:25 1889:29 1890:32 1891:19 1892:12 1893:12 1894:11 1895:9 1896:10 1897:5 1898:11 1900:10 1901:4 1902:2 1906:2 1908:1 1911:1 1914:1 1923:1 1930:1 1935:1 1937:1 1946:1 1952:1 1953:1 1955:1 1957:2 1959:1 1961:4 1965:1 1968:1 1970:12 1972:7 1974:1 1976:1 1985:1 1994:2')},
{id:'raphus',cod:'dodo',en:'Dodo',es:'Dodo',sci:'Raphus cucullatus',largo:'90 cm',ini:1598,fin:1662,fecha:'1662',modo:'seen',com:'the last accepted sighting',despues:'only remains, two centuries later',cab:[.50,.76],total:816,
 rec:F('1865:14 1871:13 1873:2 1882:17 1930:3 1936:1 2010:1 2018:1 2019:1')},
{id:'ecnomiohyla',cod:'rabbs_treefrog',en:"Rabbs' fringe-limbed treefrog",es:'Rana arborícola de Rabbs',sci:'Ecnomiohyla rabborum',largo:'10 cm',ini:2005,fin:2016,fecha:'2016-09-26',modo:'died',com:'Toughie, the last one, dies',despues:'nothing since',cab:[.63,.44],total:30,
 rec:F('2005:4 2006:10 2007:4')},
{id:'pinguinus',cod:'great_auk',en:'Great auk',es:'Alca gigante',sci:'Pinguinus impennis',largo:'80 cm',ini:1800,fin:1844,fecha:'1844-06',modo:'died',com:'the last pair is killed',despues:'remains, in drawers and in the ground',cab:[.17,.81],total:661,
 rec:F('1760:1 1761:1 1783:1 1795:1 1800:1 1813:1 1815:1 1830:2 1831:5 1833:2 1834:1 1835:1 1840:1 1841:88 1844:5 1847:1 1850:1 1851:1 1860:1 1863:2 1871:1 1874:2 1887:13 1893:3 1896:1 1897:1 1900:2 1901:1 1903:2 1906:3 1907:15 1908:4 1911:6 1912:1 1914:1 1915:1 1930:3 1932:6 1933:17 1934:17 1935:1 1936:2 1944:1 1945:1 1952:1 1955:1 1956:2 1957:1 1958:1 1959:7 1960:1 1963:1 1964:1 1966:1 1969:1 1971:1 1972:3 1981:2 1983:1 1987:1 2002:5 2003:2 2006:1 2009:1 2012:1 2014:2 2015:3 2016:2 2018:11 2019:2 2020:6 2021:2 2022:3 2023:2 2025:1')},
{id:'equus',cod:'quagga',en:'Quagga',es:'Quagga',sci:'Equus quagga quagga',largo:'2.4 m',ini:1775,fin:1883,fecha:'1883-08-12',modo:'died',com:'the last one dies, unnoticed',despues:'nothing since',cab:[.66,.69],total:8,
 rec:F('1775:1 1826:2 1872:1 1883:3')},
{id:'conuropsis',cod:'carolina_parakeet',en:'Carolina parakeet',es:'Cotorra de Carolina',sci:'Conuropsis carolinensis',largo:'33 cm',ini:1860,fin:1918,fecha:'1918-02-21',modo:'died',com:'Incas, the last one, dies',despues:'only remains',cab:[.48,.78],total:728,
 rec:F('1860:1 1862:1 1863:2 1867:1 1869:13 1870:5 1871:1 1872:1 1873:1 1874:5 1875:2 1876:34 1877:7 1878:5 1879:5 1880:5 1881:2 1882:21 1883:24 1884:4 1885:7 1886:1 1887:24 1888:16 1889:37 1890:14 1891:3 1892:43 1893:48 1894:14 1895:9 1896:85 1897:13 1898:13 1899:1 1900:4 1901:13 1902:2 1903:4 1904:5 1910:1 1913:3 1938:1 1973:1')},
{id:'hydrodamalis',cod:'stellers_sea_cow',en:"Steller's sea cow",es:'Vaca marina de Steller',sci:'Hydrodamalis gigas',largo:'8 m',ini:1741,fin:1768,fecha:'1768',modo:'seen',com:'last seen, 27 years after it was found',despues:'only bones',cab:[.70,.47],total:270,
 rec:F('1861:1 1879:8 1882:169 1891:1 1892:4 1925:1 1948:1 1961:1 1962:1 1969:1 1971:1 1972:1 1997:1 1998:1 2007:3 2009:1')},
{id:'chelonoidis',cod:'pinta_tortoise',en:'Pinta Island tortoise',es:'Tortuga de Pinta',sci:'Chelonoidis abingdonii',largo:'1 m',ini:1906,fin:2012,fecha:'2012-06-24',modo:'died',com:'Lonesome George, the last one, dies',despues:'two records left',cab:[.76,.78],total:60,
 rec:F('1906:4 1957:1 1970:3 1972:1 1981:1 1996:1 2003:14 2006:1 2011:1 2012:1 2017:1 2024:1')},
{id:'neomonachus',cod:'caribbean_monk_seal',en:'Caribbean monk seal',es:'Foca monje del Caribe',sci:'Neomonachus tropicalis',largo:'2.3 m',ini:1877,fin:1952,fecha:'1952',modo:'seen',com:'last seen',despues:'only remains',cab:[.70,.56],total:209,
 rec:F('1877:1 1883:2 1886:13 1890:1 1897:3 1899:2 1900:43 1903:1 1911:1 1923:2 1930:2 1951:2 1973:2 1977:1 1983:1 1984:4 1993:1 1997:1')},
{id:'moho',cod:'kauai_oo',en:'Kauaʻi ʻōʻō',es:'ʻŌʻō de Kauai',sci:'Moho braccatus',largo:'20 cm',ini:1888,fin:1987,fecha:'1987',modo:'seen',com:'heard for the last time',despues:'nothing since',cab:[.50,.79],total:225,
 rec:F('1888:6 1890:2 1891:48 1893:10 1894:4 1895:6 1896:1 1898:1 1899:1 1900:1 1936:1 1946:2 1960:2 1961:1 1968:2 1971:1 1973:1 1975:8 1976:35 1977:9 1978:4 1981:3 1983:3 1985:3 1987:2')},
{id:'incilius',cod:'golden_toad',en:'Golden toad',es:'Sapo dorado',sci:'Incilius periglenes',largo:'5 cm',ini:1964,fin:1989,fecha:'1989-05-15',modo:'seen',com:'last seen',despues:'nothing since',cab:[.654,.427],total:202,
 rec:F('1964:65 1966:4 1967:4 1968:3 1971:12 1981:1 1983:1 1986:1 1987:1')}];

for(const a of ANIMALES){a.rec0={...a.rec};if(a.obs)a.obs0={...a.obs};}
// GBIF en vivo: los mismos datos, pedidos otra vez una vez al dia. Los tiempos no cambian (los fija rec0): un registro nuevo entra en su año
const API='https://api.gbif.org/v1/occurrence/search?limit=0&facet=year&facetLimit=400&scientificName=';
const suma=r=>Object.values(r).reduce((p,q)=>p+q,0);
const pide=async u=>{const c=new AbortController(),k=setTimeout(()=>c.abort(),15000);try{const r=await fetch(u,{signal:c.signal,credentials:'omit'});if(!r.ok)throw Error(r.status);const j=await r.json(),f=(j.facets||[]).find(x=>/year/i.test(x.field));if(!f||!Array.isArray(f.counts))throw Error('formato');const o={};for(const{name,count}of f.counts){const y=+name;if(Number.isInteger(y)&&Number.isInteger(count)&&y>=1500&&y<=ahora()&&count>0)o[y]=count;}return{rec:o,total:j.count};}finally{clearTimeout(k);}};
const cuerdo=(n,v)=>n>=v*.85&&n<=v*1.25+5;       // si GBIF cambia de criterio, se queda lo guardado
const aplica=(a,g)=>{const r={};for(const y in g.rec)if(+y>=a.ini)r[y]=g.rec[y];const v={};for(const y in a.rec0)if(+y>=a.ini)v[y]=a.rec0[y];if(!cuerdo(suma(r),suma(v)))return false;let o=null;if(a.obs0){if(!g.obs||!cuerdo(suma(g.obs),suma(a.obs0)))return false;o=g.obs;}a.rec=r;if(o)a.obs=o;return true;};
export const guardado=()=>{let m={};try{m=JSON.parse(localStorage.getItem('still-seen-gbif')||'{}')||{};}catch(e){}let n=0;for(const a of ANIMALES)try{if(m[a.id]&&aplica(a,m[a.id]))n++;}catch(e){}return{m,n};};
export async function actualiza(avisa=()=>{}){let{m,n:ok}=guardado(),nuevos=0;
 if(!m.t||Date.now()-m.t>864e5){const n={t:Date.now()};ok=0;for(const a of ANIMALES)try{const q=encodeURIComponent(a.sci),g=await pide(API+q);if(a.obs0)g.obs=(await pide(API+q+'&year='+(a.fin+1)+','+ahora()+'&basisOfRecord=OBSERVATION&basisOfRecord=HUMAN_OBSERVATION')).rec;if(aplica(a,g)){n[a.id]=g;ok++;}}catch(e){if(m[a.id])n[a.id]=m[a.id];}if(ok)try{localStorage.setItem('still-seen-gbif',JSON.stringify(n));}catch(e){}m=n;}
 for(const a of ANIMALES)for(const y in a.rec)if(+y>a.fin)nuevos+=Math.max(0,a.rec[y]-(a.rec0[y]||0));const r={ok,nuevos,t:m.t};avisa(r);return r;}
