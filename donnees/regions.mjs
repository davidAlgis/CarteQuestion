// Régions : limites [ouest, sud, est, nord] (est > 180 = passage de l'antiméridien)
const S=s=>s.split(' ');
export const SUB={
 'af-nord':S('DZA EGY LBY MAR SDN TUN'),
 'af-ouest':S('BEN BFA CPV CIV GMB GHA GIN GNB LBR MLI MRT NER NGA SEN SLE TGO'),
 'af-centre':S('AGO CMR CAF TCD COG COD GNQ GAB STP'),
 'af-est':S('BDI COM DJI ERI ETH KEN MDG MUS RWA SYC SOM SSD TZA UGA'),
 'af-sud':S('BWA SWZ LSO MWI MOZ NAM ZAF ZMB ZWE'),
 'am-sept':S('CAN USA MEX'),
 'am-centre':S('BLZ CRI SLV GTM HND NIC PAN'),
 'am-caraibes':S('ATG BHS BRB CUB DMA DOM GRD HTI JAM KNA LCA VCT TTO'),
 'am-sud':S('ARG BOL BRA CHL COL ECU GUY PRY PER SUR URY VEN'),
 'as-centre':S('KAZ KGZ TJK TKM UZB AFG MNG'),
 'as-est':S('CHN JPN PRK KOR MNG'),
 'as-sud':S('AFG BGD BTN IND IRN MDV NPL PAK LKA'),
 'as-sudest':S('BRN KHM IDN LAO MYS MMR PHL SGP THA TLS VNM'),
 'as-ouest':S('ARM AZE BHR GEO IRQ ISR JOR KWT LBN OMN PSE QAT SAU SYR TUR ARE YEM IRN'),
 'eu-nord':S('DNK EST FIN ISL IRL LVA LTU NOR SWE GBR'),
 'eu-ouest':S('AUT BEL FRA DEU LIE LUX MCO NLD CHE'),
 'eu-est':S('BLR BGR CZE HUN MDA POL ROU RUS SVK UKR'),
 'eu-sud':S('ALB AND BIH HRV GRC ITA MLT MNE MKD PRT SMR SRB SVN ESP VAT CYP'),
 'oc-ouest':S('AUS NZL PNG SLB VUT FJI'),
 'oc-iles':S('KIR MHL FSM NRU PLW WSM TON TUV'),
};
export const REG=[
 ['monde','Monde','World',null,[-170,-56,180,78]],
 ['afrique','Afrique','Africa','c',[-19,-36,53,38]],
 ['amnord','Amérique du Nord','North America','c',[-140,7,-55,68]],
 ['amsud','Amérique du Sud','South America','c',[-82,-56,-34,13]],
 ['asie','Asie','Asia','c',[26,-11,146,55]],
 ['europe','Europe','Europe','c',[-24,34.5,48,71]],
 ['oceanie','Océanie','Oceania','c',[112,-47,202,20]],
 ['af-nord','Afrique du Nord','North Africa','s',[-14,8,38,38]],
 ['af-ouest','Afrique de l’Ouest','West Africa','s',[-25,3,16,28]],
 ['af-centre','Afrique centrale','Central Africa','s',[5,-18,32,24]],
 ['af-est','Afrique de l’Est','East Africa','s',[22,-26,59,18]],
 ['af-sud','Afrique australe','Southern Africa','s',[11,-35,42,-8]],
 ['am-sept','Amérique septentrionale','Northern America','s',[-140,14,-55,68]],
 ['am-centre','Amérique centrale','Central America','s',[-93,7,-77,19]],
 ['am-caraibes','Caraïbes','Caribbean','s',[-85,10,-59,27]],
 ['as-centre','Asie centrale','Central Asia','s',[46,29,120,56]],
 ['as-est','Asie de l’Est','East Asia','s',[73,18,146,54]],
 ['as-sud','Asie du Sud','South Asia','s',[44,-1,98,40]],
 ['as-sudest','Asie du Sud-Est','Southeast Asia','s',[92,-11,142,29]],
 ['as-ouest','Moyen-Orient','Middle East','s',[25,12,64,44]],
 ['eu-nord','Europe du Nord','Northern Europe','s',[-25,49,32,71]],
 ['eu-ouest','Europe de l’Ouest','Western Europe','s',[-5.5,41,17.5,55.5]],
 ['eu-est','Europe de l’Est','Eastern Europe','s',[12,41,62,69]],
 ['eu-sud','Europe du Sud','Southern Europe','s',[-10,34,35,47.5]],
 ['oc-ouest','Australasie & Mélanésie','Australasia & Melanesia','s',[112,-47,182,0]],
 ['oc-iles','Micronésie & Polynésie','Micronesia & Polynesia','s',[130,-23,206,16]],
];
const k=p=>Object.keys(SUB).filter(x=>x.startsWith(p)).flatMap(x=>SUB[x]);
export const MEMB={...SUB,afrique:k('af-'),amnord:[...SUB['am-sept'],...SUB['am-centre'],...SUB['am-caraibes']],amsud:SUB['am-sud'],asie:k('as-'),europe:k('eu-'),oceanie:k('oc-')};
delete MEMB['am-sud'];
for(const x in MEMB)MEMB[x]=[...new Set(MEMB[x])];
MEMB.monde=[...new Set(Object.values(MEMB).flat())];
