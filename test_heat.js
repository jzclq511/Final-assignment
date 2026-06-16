const matLabel = { steel:"鋼筋", concrete:"混凝土", mat_123:"冷氣" };
const matFreq = { steel:3, concrete:3, mat_123:2 };
const consume = { steel: 0.5, concrete: 1.0, mat_123: 1.0 };

const maxMD = 38;
const wc = [{r:5, c:5}];
function minDist(r,c,wc) { return wc.length ? Math.min(...wc.map(w=>Math.abs(r-w.r)+Math.abs(c-w.c))) : 0; }

function calcHeat(mat, r, c) {
    const weight = mat ? (consume && consume[mat] ? consume[mat] : (matFreq[mat] || 1)) : 0;
    return mat ? weight * (1 - minDist(r,c,wc)/maxMD) : 0;
}

console.log("Steel heat at 0,0:", calcHeat('steel', 0, 0));
console.log("Concrete heat at 0,0:", calcHeat('concrete', 0, 0));
console.log("AC heat at 0,0:", calcHeat('mat_123', 0, 0));

// Test with consume[mat] = 0
const consumeZero = { steel: 0, concrete: 0, mat_123: 1.0 };
function calcHeatZero(mat, r, c) {
    const weight = mat ? (consumeZero && consumeZero[mat] ? consumeZero[mat] : (matFreq[mat] || 1)) : 0;
    return mat ? weight * (1 - minDist(r,c,wc)/maxMD) : 0;
}

console.log("--- When consume is 0 ---");
console.log("Steel heat at 0,0:", calcHeatZero('steel', 0, 0));
console.log("AC heat at 0,0:", calcHeatZero('mat_123', 0, 0));
