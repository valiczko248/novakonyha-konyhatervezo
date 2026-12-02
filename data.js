/* ============================================================
   NovaKonyha konyhatervező – katalógus- és árazási adatok (demó)
   A bútor-paraméterek és méretek a "Konyhakatalógus – admin
   áttekintés" referenciából származnak. Az árak NEM valódi
   NovaKonyha demó-árak: a leírásban szereplő néhány minta-tételből
   (pl. "1 Ajtós 40-es" = 28 900 Ft) visszaszámolt, konzisztens
   demó-árlista, kizárólag bemutatási célra.
   ============================================================ */

export const FINISHES = {
  'Antracit':                   {c:0x4b4b4b, rough:0.42, wood:0},
  'Charlstone Tölgy Kastamonu': {c:0xa8896e, rough:0.62, wood:1},
  'Evogloss Fehér Magasfényű':  {c:0xffffff, rough:0.07, wood:0, cc:1},
  'Evogloss Fehér Matt':        {c:0xfafafa, rough:0.55, wood:0},
  'Kasmír':                     {c:0xd5cec9, rough:0.50, wood:0},
  'Mint Green':                 {c:0x8fb8a8, rough:0.48, wood:0},
  'Sonoma':                     {c:0xbea68e, rough:0.60, wood:1}
};
export const TOPS = {
  'A600':   {c:0x9a7754, rough:0.38, wood:1},
  'F030':   {c:0xcbc8c1, rough:0.30, stone:1},
  'F082':   {c:0x62605b, rough:0.28, stone:1},
  'Sonoma': {c:0xbea68e, rough:0.42, wood:1}
};
export const WALLS = [
  ['Hideg világosszürke','#c9cdd1'],['Világosszürke','#b9b0a4'],['Törtfehér','#f5f3ef'],
  ['Krém','#f0e9da'],['Meleg szürke','#d8d2c7'],['Homok','#d9c6a0'],
  ['Zsálya zöld','#a9b79a'],['Eukaliptusz','#7e9c8b'],['Porkék','#8fa6b2'],
  ['Éjkék','#33475b'],['Terrakotta','#c1704a'],['Antracit','#3b3b3b']
];
export const FLOORS = [
  ['Tölgy natúr','#b49267',1],['Fehérre pácolt tölgy','#cdb9a8',1],['Dió','#392c23',1],
  ['Beton hatású','#b1b0ac',0],['Fehér márvány','#f8f7f6',0],['Világos márvány','#e9e9e8',0],
  ['Szürke márvány','#999690',0],['Pala szürke','#383836',0],['Terrazzo','#e2d8cd',0],
  ['Travertin','#dcd3c6',0]
];
export const HANDLES = [
  ['cyl','Henger Fém','Hengeres rúd, szálcsiszolt fém'],
  ['sq','Szögletes Fém','Négyzet keresztmetszetű, ezüst'],
  ['black','Szögletes Fekete','Négyzet keresztmetszetű, matt fekete']
];

export const K = {panel:18, back:6, gap:3, plinth:150, plinthSet:50, topT:39, topD:600, drawerOut:0.78, wallMount:1450};

export const S = {
  door1:[['door',1]], drawer1:[['drawer',1]],
  d1f1:[['drawer',0.22],['door',0.78]],
  f3:[['drawer',0.22],['drawer',0.39],['drawer',0.39]],
  f4:[['drawer',0.18],['drawer',0.27],['drawer',0.27],['drawer',0.28]],
  pull:[['pullout',1]], flip:[['flip',1]],
  tall2:[['door',0.62],['door',0.38]],
  oven:[['door',0.22],['oven',0.28],['door',0.50]],
  ovenmic:[['door',0.16],['oven',0.26],['micro',0.19],['door',0.39]],
  fridge:[['door',0.60],['door',0.40]],
  dishw:[['dishw',1]], open:[['open',1]]
};
export const LAYOUT_NAME = {
  door1:'Ajtó', drawer1:'1 fiók', d1f1:'Ajtó + fiók', f3:'3 fiók', f4:'4 fiók',
  pull:'Kihúzható', flip:'Felhajtható', tall2:'2 ajtó osztva', oven:'Sütős',
  ovenmic:'Sütő + mikró', fridge:'Integrált hűtőfront', dishw:'Mosogatógép', open:'Nyitott'
};

export const APPLIANCES = {
  oven:   {n:'Beépíthető sütő',      sku:'HOMEFORT HSB64DGX',  w:595, d:560, h:595,  cab:[600,600],  where:'Tűzhelyszekrény vagy sütős kamra', price:179990},
  micro:  {n:'Beépíthető mikró',     sku:'Gorenje BM201AG1X',  w:595, d:353, h:388,  cab:[600,600],  where:'Sütő-mikró kamraszekrény', price:69990},
  dw45:   {n:'Mosogatógép 45',       sku:'HOMEFORT HMGB0421B', w:448, d:570, h:815,  cab:[450,450],  where:'Alsó sor, integrált dekorfronttal', price:149990},
  dw60:   {n:'Mosogatógép 60',       sku:'HOMEFORT HMGB0661B', w:598, d:570, h:815,  cab:[600,600],  where:'Alsó sor, integrált dekorfronttal', price:169990, outOfStock:1},
  fridge: {n:'Alulfagyasztós hűtő',  sku:'Amica BK2265.4(E)',  w:540, d:540, h:1440, cab:[600,600],  where:'Hűtős kamraszekrény', price:159990, outOfStock:1},
  hob60:  {n:'Indukciós főzőlap 60', sku:'HOMEFORT HFBI64T0B', w:590, d:520, h:10,   cab:[600,1400], where:'Munkalapba vágva, alsószekrény fölé', price:119990},
  hood50: {n:'Beép. páraelszívó 50', sku:'MODO50BL',           w:498, d:480, h:80,   cab:[500,500],  where:'Páraelszívós felsőszekrény (580 magas)', price:44990},
  hood60: {n:'Beép. páraelszívó 60', sku:'MODO60WH',           w:598, d:480, h:80,   cab:[600,600],  where:'Páraelszívós felsőszekrény (580 magas)', price:49990},
  sink1:  {n:'1 medencés mosogató',  sku:'SQ-44-Beige',        w:440, d:440, h:180,  cab:[450,1400], where:'Mosogatószekrény', price:32990},
  sink1d: {n:'1 medence + csepegtető',sku:'LS-7844A',          w:780, d:440, h:180,  cab:[800,1400], where:'Mosogatószekrény', price:38990},
  sink2:  {n:'2 medencés mosogató',  sku:'LS-7843C',           w:780, d:430, h:190,  cab:[800,1400], where:'Mosogatószekrény', price:44990}
};
export const fitsCab=(k,w)=>{const a=APPLIANCES[k];return a&&w>=a.cab[0]&&w<=a.cab[1];};

export const FAUCETS = [
  {key:'auri',  n:'Auri mosogató csaptelep',  finish:'szálcsiszolt fém', color:0xc6cace, price:14990},
  {key:'corin', n:'Corin mosogató csaptelep', finish:'króm',             color:0xd7dadd, price:11990},
  {key:'carol', n:'Carol mosogató csaptelep', finish:'matt fekete',     color:0x1b1c1e, price:17990},
  {key:'noril', n:'Noril mosogató csaptelep', finish:'bézs',             color:0xcdbda8, price:16990},
  {key:'orla',  n:'Orla mosogató csaptelep',  finish:'szürke',          color:0x7d8388, price:15990},
  {key:'mara',  n:'Mara mosogató csaptelep',  finish:'króm',             color:0xd7dadd, price:12990},
  {key:'arno',  n:'Arno mosogató csaptelep',  finish:'matt fekete',     color:0x1b1c1e, price:18990},
  {key:'evos',  n:'Evos mosogató csaptelep',  finish:'szálcsiszolt fém', color:0xc6cace, price:19990}
];

export const FAMILY = {
  base:{h:870, d:610, plinth:true,  top:true,  n:'Alsószekrény'},
  wall:{h:720, d:370, plinth:false, top:false, n:'Felsőszekrény'},
  tall:{h:2150,d:610, plinth:true,  top:false, n:'Kamra / magasszekrény'}
};

/* cap: milyen beépíthető kiegészítőt FOGADHAT a szekrény (sink/hob/hood/fridge = kezdetben
   üres, a katalógusból kell hozzárendelni; oven/micro/dishw = a bútor-elrendezés része,
   mindig tartalmazza, csak informatív jelzés) */
export const PRESETS = [
  {c:'A 15 1A',n:'Kihúzható 15-ös Alsószekrény',f:'base',w:150,s:'pull'},
  {c:'A 30 1A',n:'1 Ajtós 30-as',f:'base',w:300,s:'door1'},
  {c:'A 40 1A',n:'1 Ajtós 40-es',f:'base',w:400,s:'door1'},
  {c:'A 40 1A 1F',n:'1 Ajtós+Fiókos 40-es',f:'base',w:400,s:'d1f1'},
  {c:'A 45 1A',n:'1 Ajtós 45-ös',f:'base',w:450,s:'door1'},
  {c:'A 45 1A Mosogatószekrény',n:'Mosogatószekrény 1 ajtós 45-ös',f:'base',w:450,s:'door1',cap:{sink:1}},
  {c:'A 50 1A',n:'1 Ajtós 50-es',f:'base',w:500,s:'door1'},
  {c:'A 50 1A 1F',n:'1 Ajtós+Fiókos 50-es',f:'base',w:500,s:'d1f1'},
  {c:'A 50 1A Mosogatószekrény',n:'Mosogatószekrény 1 Ajtós 50-es',f:'base',w:500,s:'door1',cap:{sink:1}},
  {c:'A 60 1A',n:'1 Ajtós 60-as',f:'base',w:600,s:'door1'},
  {c:'A 60 3F',n:'3 Fiókos 60-as',f:'base',w:600,s:'f3'},
  {c:'A 60 1A 1F',n:'1 Ajtós+Fiókos 60-as',f:'base',w:600,s:'d1f1'},
  {c:'A 60 Tűzhelyszekrény',n:'Tűzhelyszekrény 1 Fiókos 60-as',f:'base',w:600,s:'drawer1',cap:{hob:1}},
  {c:'A 60 1A Mosogatószekrény',n:'Mosogatószekrény 1 Ajtós 60-as',f:'base',w:600,s:'door1',cap:{sink:1}},
  {c:'A 80 3F',n:'3 Fiókos 80-as',f:'base',w:800,s:'f3'},
  {c:'A 80 2A 1F',n:'2 Ajtós+Fiókos 80-as',f:'base',w:800,s:'d1f1',dr:2},
  {c:'A 80 2A',n:'2 Ajtós 80-as',f:'base',w:800,s:'door1',dr:2},
  {c:'A 80 2A Mosogatószekrény',n:'Mosogatószekrény 2 Ajtós 80-as',f:'base',w:800,s:'door1',dr:2,cap:{sink:1}},
  {c:'A 90 3F',n:'3 Fiókos 90-es',f:'base',w:900,s:'f3'},
  {c:'A 90 2A 1F',n:'2 Ajtós+Fiókos 90-es',f:'base',w:900,s:'d1f1',dr:2},
  {c:'A 90 2A Sarok',n:'2 Ajtós Sarokszekrény 90-es (L alakú)',f:'base',w:900,s:'door1',dr:2,d:900,corner:1},
  {c:'A 90 2A',n:'2 Ajtós 90-es',f:'base',w:900,s:'door1',dr:2},
  {c:'A 100 2A Mosogatószekrény',n:'Mosogatószekrény 2 Ajtós 100-as',f:'base',w:1000,s:'door1',dr:2,cap:{sink:1}},
  {c:'HMGB0661B',n:'60-as Beépíthető Mosogatógép (integrált front)',f:'base',w:600,s:'dishw',cap:{dishw:1}},
  {c:'HMGB0421B',n:'45-ös Beépíthető Mosogatógép (integrált front)',f:'base',w:450,s:'dishw',cap:{dishw:1}},
  {c:'F 15 1A',n:'Kihúzható 15-ös',f:'wall',w:150,s:'pull'},
  {c:'F 30 1A',n:'1 Ajtós 30-as',f:'wall',w:300,s:'door1'},
  {c:'F 40 1A',n:'1 Ajtós 40-es',f:'wall',w:400,s:'door1'},
  {c:'F 45 1A',n:'1 Ajtós 45-ös',f:'wall',w:450,s:'door1'},
  {c:'F 50 1A',n:'1 Ajtós 50-es',f:'wall',w:500,s:'door1'},
  {c:'F 60 1A',n:'1 Ajtós 60-as',f:'wall',w:600,s:'door1'},
  {c:'F 40 1A Üvegajtós',n:'1 Üvegajtós 40-es',f:'wall',w:400,s:'door1',glass:1},
  {c:'F 45 1A Üvegajtós',n:'1 Üvegajtós 45-ös',f:'wall',w:450,s:'door1',glass:1},
  {c:'F 60 1A Üvegajtós',n:'1 Üvegajtós 60-as',f:'wall',w:600,s:'door1',glass:1},
  {c:'F 60/60 2A Sarok',n:'2 Ajtós Sarokszekrény 60-as (L alakú)',f:'wall',w:600,s:'door1',dr:2,d:600,corner:1},
  {c:'F 57/60 1A Páraelszívós',n:'Páraelszívós 60-as',f:'wall',w:600,s:'door1',h:580,cap:{hood:1}},
  {c:'F 36/60 1A Felhajtható',n:'Felhajtható 60-as',f:'wall',w:600,s:'flip',h:360},
  {c:'F 80 2A',n:'2 Ajtós 80-as',f:'wall',w:800,s:'door1',dr:2},
  {c:'F 80 2A Üvegajtós',n:'2 Üvegajtós 80-as',f:'wall',w:800,s:'door1',dr:2,glass:1},
  {c:'F 36/80 1A Felhajtható',n:'Felhajthatós 80-as',f:'wall',w:800,s:'flip',h:360},
  {c:'F 90 2A',n:'2 Ajtós 90-es',f:'wall',w:900,s:'door1',dr:2},
  {c:'F 90 2A Üvegajtós',n:'2 Üvegajtós 90-es',f:'wall',w:900,s:'door1',dr:2,glass:1},
  {c:'F 36/90 1A Felhajtható',n:'Felhajthatós 90-es',f:'wall',w:900,s:'flip',h:360},
  {c:'K 40 2A',n:'Polcos 40-es',f:'tall',w:400,s:'tall2'},
  {c:'K 60 2A Polc',n:'Polcos 60-as',f:'tall',w:600,s:'tall2'},
  {c:'K 60 2A Sütő',n:'Sütős 60-as',f:'tall',w:600,s:'oven',cap:{oven:1}},
  {c:'K 60 2A Sütő-Mikró',n:'Sütő + Mikrós 60-as',f:'tall',w:600,s:'ovenmic',cap:{oven:1,micro:1}},
  {c:'K 60 2A Hűtő',n:'Hűtős 60-as',f:'tall',w:600,s:'fridge',cap:{fridge:1}}
];

export const DEFAULT_PROPS = {front:'Kasmír', carcass:'Evogloss Fehér Matt', top:'A600', handle:'sq'};

/* ===================== DEMÓ ÁRAZÁS (nem valódi, létező árlista) ===================== */
export const PRICING = {
  corpusRatePerMM: {base:49, wall:33, tall:95},
  carcassDecorMult: {
    'Antracit':0.95, 'Charlstone Tölgy Kastamonu':1.08, 'Evogloss Fehér Magasfényű':1.15,
    'Evogloss Fehér Matt':1.00, 'Kasmír':1.00, 'Mint Green':1.05, 'Sonoma':1.06
  },
  frontRatePerM2: {
    'Antracit':27000,'Charlstone Tölgy Kastamonu':33000,'Evogloss Fehér Magasfényű':36000,
    'Evogloss Fehér Matt':28000,'Kasmír':29500,'Mint Green':30000,'Sonoma':32000
  },
  handleUnitPrice: {cyl:1400, sq:900, black:1100},
  topRatePerM2: {A600:37500, F030:46000, F082:49500, Sonoma:35500},
  plinthRatePerM: 2740,
  sideCoverBottom: 14800,
  sideCoverTop: 8100
};

export const CARCASS_SKU = {
  'Antracit':'ANT','Charlstone Tölgy Kastamonu':'CTK','Evogloss Fehér Magasfényű':'EFM',
  'Evogloss Fehér Matt':'EFT','Kasmír':'KAS','Mint Green':'MGR','Sonoma':'SON'
};

/* ===================== EGYÉB KATEGÓRIÁK (egyszerűsített, demó tételek) ===================== */
export const EXTRA_CATALOG = [
  // Páraelszívók – szabadon álló
  {id:'hood_flavio',  cat:'hoodFree', n:'Flavio szabadon álló páraelszívó',   sku:'HOOD-FLAVIO-BK',   w:900,d:500,h:950, mountH:1450, price:89990, color:0x1b1c1e, stock:'ok'},
  {id:'hood_essenza', cat:'hoodFree', n:'Essenza 60 szabadon álló páraelszívó',sku:'HOOD-ESSENZA-60', w:600,d:450,h:950, mountH:1450, price:74990, color:0xd7dadd, stock:'ok'},
  {id:'hood_treviso', cat:'hoodFree', n:'Treviso 60 szabadon álló páraelszívó',sku:'HOOD-TREVISO-60', w:600,d:450,h:950, mountH:1450, price:79990, color:0xc6cace, stock:'ok'},
  // Étkezőgarnitúrák
  {id:'set_merlo',  cat:'diningSet', n:'Merlo étkezőgarnitúra 4+1',  sku:'SET-MERLO-41',  w:1800,d:1800,h:800, price:189990, color:0x8a6c4e, stock:'ok'},
  {id:'set_mezza',  cat:'diningSet', n:'Mezza étkezőgarnitúra 4+1',  sku:'SET-MEZZA-41',  w:1700,d:1700,h:800, price:164990, color:0x6f5a44, stock:'ok'},
  {id:'set_karin',  cat:'diningSet', n:'Karin étkezőgarnitúra 6+1',  sku:'SET-KARIN-61',  w:2200,d:1800,h:800, price:249990, color:0x7a5f44, stock:'ok'},
  {id:'set_midori', cat:'diningSet', n:'Midori étkezőgarnitúra 4+1', sku:'SET-MIDORI-41', w:1800,d:1700,h:800, price:179990, color:0x5e6f5a, stock:'ok'},
  {id:'set_verna',  cat:'diningSet', n:'Verna étkezőgarnitúra 6+1',  sku:'SET-VERNA-61',  w:2200,d:1800,h:800, price:259990, color:0x4b4b4b, stock:'ok'},
  {id:'set_nikol',  cat:'diningSet', n:'Nikol étkezőgarnitúra 4+1',  sku:'SET-NIKOL-41',  w:1800,d:1700,h:800, price:169990, color:0xcdbda8, stock:'ok'},
  // Étkezőasztalok
  {id:'table_riona', cat:'diningTable', n:'Riona étkezőasztal 120 cm', sku:'TBL-RIONA-120', w:1200,d:800,h:750, price:64990, color:0x8a6c4e, stock:'ok'},
  // Étkezőszékek
  {id:'chair_tino_red',   cat:'diningChair', n:'Tino NOVA szék – piros',    sku:'CHR-TINO-RED',   w:450,d:500,h:850, price:24990, color:0xb0423a, stock:'ok'},
  {id:'chair_tino_grey',  cat:'diningChair', n:'Tino NOVA szék – szürke',   sku:'CHR-TINO-GRY',   w:450,d:500,h:850, price:24990, color:0x8b8f93, stock:'ok'},
  {id:'chair_tino_green', cat:'diningChair', n:'Tino NOVA szék – zöld',     sku:'CHR-TINO-GRN',   w:450,d:500,h:850, price:24990, color:0x5e6f5a, stock:'ok'},
  {id:'chair_tino_mustard',cat:'diningChair',n:'Tino NOVA szék – mustár',   sku:'CHR-TINO-MST',   w:450,d:500,h:850, price:24990, color:0xc6962f, stock:'ok'},
  {id:'chair_tino_black', cat:'diningChair', n:'Tino NOVA szék – fekete',   sku:'CHR-TINO-BLK',   w:450,d:500,h:850, price:24990, color:0x222222, stock:'ok'},
  {id:'chair_tino_beige', cat:'diningChair', n:'Tino NOVA szék – bézs',     sku:'CHR-TINO-BEI',   w:450,d:500,h:850, price:24990, color:0xcdbda8, stock:'ok'},
  {id:'chair_tino_blue',  cat:'diningChair', n:'Tino NOVA szék – kék',      sku:'CHR-TINO-BLU',   w:450,d:500,h:850, price:24990, color:0x3b5a7a, stock:'ok'},
  // Fali tárolók – Boxie sorozat
  {id:'boxie_40_1a_blue',  cat:'wallStorage', n:'Boxie 40 1 ajtós – kék',      sku:'BOX-40-1A-BLU', w:400,d:250,h:350, mountH:1800, price:16990, color:0x3b5a7a, stock:'ok'},
  {id:'boxie_60_1a_white', cat:'wallStorage', n:'Boxie 60 1 ajtós – fehér',    sku:'BOX-60-1A-WHT', w:600,d:250,h:350, mountH:1800, price:19990, color:0xf2f2f0, stock:'ok'},
  {id:'boxie_80_1a_ant',   cat:'wallStorage', n:'Boxie 80 1 ajtós – antracit', sku:'BOX-80-1A-ANT', w:800,d:250,h:350, mountH:1800, price:23990, color:0x3b3b3b, stock:'out'},
  {id:'boxie_40_2f_yellow',cat:'wallStorage', n:'Boxie 40 2 fiókos – sárga',   sku:'BOX-40-2F-YEL', w:400,d:250,h:350, mountH:1800, price:17990, color:0xd9b23a, stock:'out'},
  {id:'boxie_60_2f_petrol',cat:'wallStorage', n:'Boxie 60 2 fiókos – petrolkék',sku:'BOX-60-2F-PET',w:600,d:250,h:350, mountH:1800, price:20990, color:0x2a6f78, stock:'ok'},
  {id:'boxie_80_2f_green', cat:'wallStorage', n:'Boxie 80 2 fiókos – zöld',    sku:'BOX-80-2F-GRN', w:800,d:250,h:350, mountH:1800, price:24990, color:0x5e6f5a, stock:'out'},
  {id:'boxie_40_open_sonoma',cat:'wallStorage',n:'Boxie 40 nyitott – sonoma tölgy',sku:'BOX-40-OP-SON',w:400,d:250,h:350, mountH:1800, price:14990, color:0xbea68e, stock:'ok'},
  {id:'boxie_60_open_pink',cat:'wallStorage', n:'Boxie 60 nyitott – pink',     sku:'BOX-60-OP-PNK', w:600,d:250,h:350, mountH:1800, price:17990, color:0xcf8ea0, stock:'ok'},
  // Szabadon álló hűtők és fagyasztók
  {id:'fridge_top',   cat:'freeFridge', n:'HOMEFORT felülfagyasztós hűtő', sku:'HOMEFORT-RT-TOP', w:600,d:650,h:1750, price:149990, color:0xe8e8e6, stock:'ok'},
  {id:'fridge_bottom', cat:'freeFridge', n:'HOMEFORT alulfagyasztós hűtő', sku:'HOMEFORT-RT-BOT', w:600,d:650,h:1850, price:169990, color:0xe8e8e6, stock:'ok'},
  {id:'fridge_1door', cat:'freeFridge', n:'HOMEFORT egyajtós hűtő',       sku:'HOMEFORT-RT-1D',  w:550,d:600,h:1450, price:119990, color:0xe8e8e6, stock:'ok'},
  {id:'freezer_std',  cat:'freeFridge', n:'HOMEFORT álló fagyasztó',      sku:'HOMEFORT-FZ',     w:600,d:650,h:1750, price:159990, color:0xe8e8e6, stock:'rendel'},
  // Tervezési modellek – csak látványelem, nem rendelhető
  {id:'design_beko_dw', cat:'designOnly', n:'Beko mosogatógép (látványelem)', sku:'DESIGN-BEKO-DW', w:598,d:570,h:815, price:0, color:0xe8e8e6, designOnly:1},
  {id:'design_beko_fr', cat:'designOnly', n:'Beko hűtő (látványelem)',       sku:'DESIGN-BEKO-FR', w:595,d:650,h:1850,price:0, color:0xe8e8e6, designOnly:1},
  {id:'design_washer',  cat:'designOnly', n:'Mosógép (látványelem)',         sku:'DESIGN-WASH',    w:600,d:600,h:850, price:0, color:0xdedede, designOnly:1},
  {id:'design_dryer',   cat:'designOnly', n:'Szárítógép (látványelem)',      sku:'DESIGN-DRYER',   w:600,d:600,h:850, price:0, color:0xdedede, designOnly:1},
  {id:'design_sofa',    cat:'designOnly', n:'Varga Steel kanapé (látványelem)',sku:'DESIGN-SOFA',  w:2000,d:900,h:800, price:0, color:0x6f5a44, designOnly:1},
  {id:'design_armchair',cat:'designOnly', n:'Glam fotel (látványelem)',      sku:'DESIGN-ARM',     w:800,d:800,h:850, price:0, color:0x8a6c4e, designOnly:1}
];

export const CATEGORIES = [
  {k:'all',   n:'Összes'},
  {k:'base',  n:'Alsószekrények'},
  {k:'wall',  n:'Felsőszekrények'},
  {k:'tall',  n:'Kamrák'},
  {k:'sink',  n:'Mosogatótálcák'},
  {k:'faucet',n:'Csaptelepek'},
  {k:'appliance', n:'Gépek'},
  {k:'hoodFree', n:'Páraelszívók'},
  {k:'diningSet', n:'Étkezőgarnitúrák'},
  {k:'diningTable', n:'Étkezőasztalok'},
  {k:'diningChair', n:'Étkezőszékek'},
  {k:'wallStorage', n:'Fali tárolók'},
  {k:'freeFridge', n:'Szabadon álló hűtők és fagyasztók'},
  {k:'designOnly', n:'Tervezési modellek'}
];

/* Összeállítások (step2 "Összeállítások" fül) */
export const COMPOSITIONS = [
  {n:'Egysoros konyha', d:'Fiókos és mosogatószekrény, beépített mosogatógéppel', wallLen:2600,
   codes:['A 60 3F','A 60 1A','A 80 2A Mosogatószekrény','HMGB0661B'],
   extra:{sinkOn:'A 80 2A Mosogatószekrény', sinkType:'sink1'}},
  {n:'Kompakt konyha', d:'Kis alapterületre, garzonba vagy irodába', wallLen:1800,
   codes:['A 40 1A 1F','A 80 2A Mosogatószekrény','A 60 1A'],
   extra:{sinkOn:'A 80 2A Mosogatószekrény', sinkType:'sink1'}},
  {n:'Magasszekrény-sor', d:'Kamra és hűtő egy falon, sok tárolóhellyel', wallLen:1800,
   codes:['K 60 2A Polc','K 60 2A Hűtő','K 60 2A Polc'],
   extra:{fridgeOn:'K 60 2A Hűtő'}}
];
