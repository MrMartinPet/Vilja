import * as T from 'three';

// All materials span 2.4 m. Relief is in millimetres. Keep the four maps
// registered, including through the wrap, so a light can travel across a seam.
const clamp = x => Math.min(1, Math.max(0, x));
const smooth = x => x * x * (3 - 2 * x);
const fract = x => x - Math.floor(x);
const mix = (a,b,t) => a+(b-a)*t;
const tau = Math.PI * 2;

function seedRandom(seed) {
 return () => {
  seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
 };
}

// One periodic value-noise lattice. Different sample spacings give stains,
// pits and fine grain without running noise code in the fragment shader.
function noiseField() {
 const rand = seedRandom(11791);
 const table = Float32Array.from({length:256*256}, () => rand()*2-1);
 return (u,v,n,m=n,offset=0) => {
  const x = u*n, y = v*m, i = Math.floor(x), j = Math.floor(y);
  const a = (i & (n-1)), b = (i+1) & (n-1);
  const c = (((j & (m-1))+offset)&255)*256, d = ((((j+1)&(m-1))+offset)&255)*256;
  const fx = smooth(x-i), fy = smooth(y-j);
  return mix(mix(table[c+a],table[c+b],fx),mix(table[d+a],table[d+b],fx),fy);
 };
}

function tileTexture(data,n,name,srgb=false) {
 const t = new T.DataTexture(data,n,n);
 t.name = name;
 t.wrapS = t.wrapT = T.RepeatWrapping;
 t.magFilter = T.LinearFilter;
 t.minFilter = T.LinearMipmapLinearFilter;
 t.generateMipmaps = true;
 t.anisotropy = 4;
 t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace;
 t.needsUpdate = true;
 return t;
}

function bake(kind,noise) {
 const n = ['path','brick','wood'].includes(kind) ? 512 : 256;
 const size = n*n, mask = n-1;
 const albedo = new Uint8ClampedArray(size*4);
 const occlusionRoughness = new Uint8ClampedArray(size*4);
 const normal = new Uint8ClampedArray(size*4);
 const relief = new Float32Array(size);
 const rand = seedRandom(53771 + kind.charCodeAt(0)*133 + kind.charCodeAt(1));
 const brick=kind==='brick', paving=kind==='path', slate=kind==='roof';
 const oak=kind==='wood', siding=kind==='timber', bush=kind==='hedge';
 const columns = paving ? 7 : slate ? 10 : 8;
 const rows = paving ? 10 : slate ? 12 : 20;
 const cells = Float32Array.from({length:columns*rows*4},rand);
 const boards = Float32Array.from({length:16*5},rand);

 for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
  const i=y*n+x, k=i*4, u=x/n, v=y/n;
  const cloud=noise(u,v,4,4,3)*.65+noise(u,v,8,8,14)*.35;
  const speck=noise(u,v,32,32,19)*.65+noise(u,v,64,64,73)*.35;
  const grit=noise(u,v,128,128,14)*.68+(rand()-.5)*.64;
  let r,g,b,h,rough,ao=1;
  if(brick || paving || slate) {
   // Stagger the bond and displace the joints, sharing corner positions
   // between neighbouring blocks. Wear is strongest at their corners.
   const wobble = paving ? 1 : slate ? .12 : .27;
   const fy = v*rows + wobble*(.105*cloud + .035*speck + .026*grit);
   const row = Math.floor(fy), y0 = fy-row;
   const fx = u*columns + (row&1)*.5 + wobble*(.052*speck+.021*grit+.08*cloud);
   const col = Math.floor(fx), x0 = fx-col;
   const base = (row+rows)%rows*columns;
   const id = (base+(col+columns)%columns)*4;
   const shift = paving ? .36 : slate ? .06 : .105;
   const left = (cells[id]-.5)*shift;
   const right = 1+(cells[(base+(col+1)%columns)*4]-.5)*shift;
   // Find the owner if an uneven joint has moved into an adjacent cell.
   const owner = x0<left ? (base+(col+columns-1)%columns)*4 :
                 x0>right ? (base+(col+1)%columns)*4 : id;
   const tint = cells[owner+1]*2-1, age = cells[owner+2]*2-1;
   const dx = Math.abs(Math.min(x0-left,right-x0))*2400/columns;
   const dy = Math.min(y0,1-y0)*2400/rows;
   const radius = paving ? 20+cells[owner+3]*25 : slate ? 6 : 9;
   const cx=Math.max(radius-dx,0), cy=Math.max(radius-dy,0);
   const edge = cx || cy ? radius-Math.sqrt(cx*cx+cy*cy) : Math.min(dx,dy);
   const face = smooth(clamp((edge-(paving?3:2))/(paving?15:slate?5:6)));
   const bevel = smooth(clamp(edge/(paving?34:slate?8:12)));
   if(paving) {
    const weather = .56*cloud+.32*speck+.12*grit;
    const wet = smooth(clamp(.55+1.5*weather + .25*age));
    const moss = smooth(clamp((-weather*2+.57-bevel)*2));
    const grain = 104 + 17*tint + 18*weather + 9*grit + 6*speck - 18*wet;
    r=mix(mix(42,grain+7*age,face),54+20*grit,moss);
    g=mix(mix(43,grain+4,face),64+21*grit,moss);
    b=mix(mix(39,grain+6-6*age,face),37+12*grit,moss);
    h=bevel*(13+2*age)+face*(4+1.1*cloud+1.8*speck)+grit*(1.4-wet);
    rough=mix(.75,mix(.51,.155,wet),face)+speck*.05+grit*.04+.21*moss;
    ao=.49+.51*bevel;
   } else if(brick) {
    const lime = smooth(clamp((cloud*.85+speck*.22+grit*.2-.21)*2.1));
    const value = 14*tint+12*speck+10*grit+13*cloud;
    const mortar = 151+value*.4;
    r=mix(mortar,136+value+8*age,face);
    g=mix(mortar-8,86+value-5*age+lime*21,face);
    b=mix(mortar-17,68+value-7*age+lime*24,face);
    h=(8+age*1.6)*bevel+1.3*grit+1.7*speck;
    rough=.83+grit*.07+age*.07;
    ao=.69+.31*bevel;
   } else {
    const shade = 62+14*tint+5*age+7*grit+5*speck+7*cloud;
    const lip = smooth(clamp(y0*4));
    r=shade-8; g=shade+1; b=shade+7;
    h=bevel*5+face*(1-y0)*9+speck*.85+grit*.7;
    rough=.47+tint*.07+grit*.09;
    ao=(.52+.48*face)*(1-.36*y0*y0*y0)+.07*(1-lip);
   }
  } else if(oak || siding) {
   const s = oak ? u : v, t = oak ? v : u, count = oak ? 13 : 11;
   const across = t*count, row = Math.floor(across), j=row*5;
   const along = fract(s+boards[j]), w=fract(across);
   const edge = Math.min(w,1-w)*2400/count;
   const joint = oak ? Math.min(along,1-along,Math.abs(along-.49))*2400 : 1e4;
   const face = smooth(clamp((Math.min(edge,joint)+grit*.8-.6)/(oak?5:9)));
   const tint = boards[j+1]*2-1;
   const ringX = (along-boards[j+2]*.74-.13)*9;
   const ringY = w-.27-.46*boards[j+3];
   const dist = ringX*ringX+ringY*ringY*2.7;
   const strength = smooth(clamp(boards[j+4]*1.8-.35));
   const knot = strength*Math.max(0,1-dist*6)**2;
   const warp = strength*ringY*.55*Math.max(0,1-dist*1.8)**2+.013*noise(s,t,8,32)+.008*speck;
   const grainPos = t+warp/count;
   const streak = noise(s,grainPos,4,128,85)*.65+noise(s,grainPos,8,256)*.45;
   const grain = Math.sin(tau*(grainPos*153+streak*.32+speck*.066));
   const fibre = 16*streak+5*grain+7*grit+cloud*13+13*tint-50*knot;
   const nail = oak && joint>13 && (joint-21)**2+(edge-26)**2<18;
   r=(oak?118:107)+fibre;
   g=(oak?82:67)+fibre*.9;
   b=(oak?55:48)+fibre*.82;
   if(nail) { r=57;g=50;b=45; }
   h=(oak?6:9)*face + streak*1.2 + grain*.4 + grit*.57 - knot*1.3 + (siding?6*w:0);
   rough=nail ? .39 : (oak ? .5 : .78)+grit*.05+cloud*.09-streak*.07;
   ao=.39+.61*face;
  } else if(kind==='bark') {
   const warp = u + .018*noise(u,v,8,4,178) + .005*speck;
   const furrow = Math.abs(noise(warp,v,64,8)+noise(warp,v,128,16,56)*.57);
   const crest = smooth(clamp(furrow*1.8));
   const shade = 30*crest+14*speck+11*grit+16*cloud;
   r=79+shade;g=55+shade;b=42+shade*.94;
   h=8*crest+1.7*speck+2*grit;
   rough=.84+speck*.12;
   ao=.57+.43*crest;
  } else if(kind==='stone' || kind==='plaster') {
   const wall = kind==='plaster';
   const strata = noise(u,v+cloud*.024,8,64,22);
   const pits = smooth(clamp((-speck*.5-grit*.7-.52)*6));
   const patina = smooth(clamp((cloud+speck*.35+grit*.2-.25)*2));
   const shade = (wall?174:148)+cloud*19+speck*10+grit*10+strata*(wall?2:10)-27*patina;
   r=shade+6; g=shade-2; b=shade-(wall?24:15);
   h=(wall ? .6 : 1.2)*(speck*1.4+grit+strata*.7-pits*2.5);
   rough=.81+.09*grit;
   ao=1-pits*(wall ? .2 : .36);
  } else {
   const base = (bush?45:68)+26*cloud+18*speck+13*grit;
   const soil = bush ? 0 : smooth(clamp(.17-cloud*1.2+speck*.5));
   r=base-8+soil*26; g=base+7-soil*3; b=base-14;
   h=cloud*8+speck*6+grit*3;
   rough=.9+grit*.09;
   ao=.84+.15*speck;
  }
  albedo[k]=r; albedo[k+1]=g; albedo[k+2]=b; albedo[k+3]=255;
  relief[i]=h;
  occlusionRoughness[k]=255*ao; occlusionRoughness[k+1]=255*rough;
  occlusionRoughness[k+3]=255;
 }
 if(bush || kind==='grass') {
  // Overlapping leaf blades, wrapping every stroke over the tile boundaries.
  for(let f=0;f<(bush?3700:9500);f++) {
   const x0=rand()*n, y0=rand()*n, a=rand()*tau;
   const dx=Math.cos(a), dy=Math.sin(a);
   const len=bush ? 4+rand()*8 : 3+rand()*7;
   const lum=rand()*41+noise(x0/n,y0/n,8,8,14)*24;
   const lift=rand()*5;
   for(let p=0;p<len;p++) {
    const width=bush?Math.ceil(Math.sin(Math.PI*p/len)*len*.27):0;
    for(let q=-width;q<=width;q++) {
     const x=Math.floor(x0+p*dx-q*dy)&mask, y=Math.floor(y0+p*dy+q*dx)&mask;
     const i=y*n+x, k=i*4;
     const light=lum+14*p/len+(q<0?6:-4);
     albedo[k]= (bush?28:51)+light;
     albedo[k+1]=(bush?53:64)+light;
     albedo[k+2]=(bush?26:31)+light*.72;
     relief[i]=lift+(width-Math.abs(q))*1.6;
     occlusionRoughness[k]=199+lift*11;
     occlusionRoughness[k+1]=bush?146+light:218;
    }
   }
  }
 }

 // Tangent-space OpenGL normal from central differences. Texture V increases
 // with the row number in DataTexture (flipY=false).
 const slope=n/4800;
 for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
  const k=4*(y*n+x);
  const dx=(relief[y*n+((x-1)&mask)]-relief[y*n+((x+1)&mask)])*slope;
  const dy=(relief[((y-1)&mask)*n+x]-relief[((y+1)&mask)*n+x])*slope;
  const z=127.5/Math.sqrt(1+dx*dx+dy*dy);
  normal[k]=127.5+dx*z; normal[k+1]=127.5+dy*z; normal[k+2]=127.5+z; normal[k+3]=255;
 }
 // AO reads red and roughness reads green. Share the allocation and mipmaps.
 const orm=tileTexture(new Uint8Array(occlusionRoughness.buffer),n,kind+'-orm');
 return new T.MeshStandardMaterial({
  name:kind,
  map:tileTexture(new Uint8Array(albedo.buffer),n,kind+'-albedo',true),
  normalMap:tileTexture(new Uint8Array(normal.buffer),n,kind+'-normal'),
  roughness:1,roughnessMap:orm,aoMap:orm,
  side:slate?T.DoubleSide:T.FrontSide
 });
}

export function makeSurfaces() {
 const noise=noiseField(), library=new Map();
 return kind => {
  if(!library.has(kind)) library.set(kind,bake(kind,noise));
  return library.get(kind);
 };
}
