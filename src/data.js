// ============================================================
//  Agenda Quest — Datos del juego (biomas, jefes, objetos)
// ============================================================
window.DATA = (function () {
  const BIOMES = [
    {
      id: 'pradera', name: 'Pradera del Alba', outdoor: true,
      sky: ['#35509e', '#7fb0e8', '#f8dcb0'], sun: '#fff3c8',
      far: ['#7088c8', '#94acdc'], mid: ['#4f8f5a', '#3a7048'], tree: ['#2c6442', '#3f8a55', '#6cb86a'],
      near: '#24503a', ground: ['#86c95c', '#5ea446', '#8a5a3a', '#6a422a'], deco: 'flowers',
      fx: 'motes', fxColor: '#fff6c0', treeKind: 'round',
      mobs: {
        slime: { g: '#7ad65a', G: '#3f8a3a' },
        bat: { w: '#6a4a9a', b: '#4a2f6a' },
        shroom: { r: '#e0503a', R: '#9a2a1f' }
      }
    },
    {
      id: 'bosque', name: 'Bosque Susurrante', outdoor: true,
      sky: ['#1b2f52', '#3d7486', '#a6d8b6'], sun: '#e8ffd8',
      far: ['#2c5a62', '#3d726e'], mid: ['#2a5a48', '#1f4638'], tree: ['#173a2e', '#22553f', '#3f8a5a'],
      near: '#0f2a22', ground: ['#5aa65a', '#3c7c44', '#5a3e2a', '#3e2a1c'], deco: 'ferns',
      fx: 'fireflies', fxColor: '#d8ff7a', treeKind: 'pine',
      mobs: {
        slime: { g: '#4ac0b0', G: '#2a7a70' },
        bat: { w: '#3a3a5a', b: '#23233a' },
        shroom: { r: '#8a5ad8', R: '#5a3a9a' }
      }
    },
    {
      id: 'desierto', name: 'Desierto Ámbar', outdoor: true,
      sky: ['#4a3478', '#e07a52', '#ffd896'], sun: '#fff0b0',
      far: ['#b0645a', '#d48a66'], mid: ['#d89a5a', '#b87a44'], tree: ['#3f7a4a', '#5a9a5a', '#7ac06a'],
      near: '#9a6034', ground: ['#f0c878', '#d0a056', '#a8703a', '#87562a'], deco: 'rocks',
      fx: 'dust', fxColor: '#ffe0a0', treeKind: 'cactus',
      mobs: {
        slime: { g: '#e8b84a', G: '#a87a2a' },
        bat: { w: '#8a4a3a', b: '#5a2a22' },
        shroom: { r: '#e88a3a', R: '#a8521a' }
      }
    },
    {
      id: 'hielo', name: 'Picos Helados', outdoor: true,
      sky: ['#26346e', '#7a9ae0', '#e2ecff'], sun: '#ffffff',
      far: ['#a2b6e4', '#cad8f6'], mid: ['#8aa0d0', '#6a82b8'], tree: ['#2a4a5a', '#3a6070', '#f0f6ff'],
      near: '#4a6a8a', ground: ['#f2f8ff', '#c8daf2', '#6a7aa0', '#4c5a80'], deco: 'ice',
      fx: 'snow', fxColor: '#ffffff', treeKind: 'snowpine',
      mobs: {
        slime: { g: '#8ad8ff', G: '#4a8ac8' },
        bat: { w: '#4a5a8a', b: '#2a3a6a' },
        shroom: { r: '#5ac8e8', R: '#2a7aa0' }
      }
    },
    {
      id: 'cristal', name: 'Cavernas de Cristal', outdoor: false,
      sky: ['#0b0820', '#1e1640', '#38286a'], sun: null,
      far: ['#2e2458', '#40307a'], mid: ['#352a62', '#271e4c'], tree: ['#5a3ab0', '#8a5aff', '#e0b8ff'],
      near: '#1a1236', ground: ['#5a4a8a', '#3e3270', '#2a2050', '#1c1640'], deco: 'crystals',
      fx: 'sparkle', fxColor: '#d6a8ff', treeKind: 'crystal',
      mobs: {
        slime: { g: '#d07aff', G: '#7a3ab8' },
        bat: { w: '#2a2050', b: '#160f30' },
        shroom: { r: '#4ae0d0', R: '#1a8a90' }
      }
    },
    {
      id: 'volcan', name: 'Tierras Volcánicas', outdoor: false,
      sky: ['#160810', '#5a1418', '#e06028'], sun: '#ffb060',
      far: ['#3a1818', '#5a2420'], mid: ['#2e1414', '#221010'], tree: ['#1a0c0c', '#2a1410', '#ff7a2a'],
      near: '#120808', ground: ['#4a3030', '#33201f', '#ff6a1a', '#1c1010'], deco: 'lava',
      fx: 'embers', fxColor: '#ffa040', treeKind: 'dead',
      mobs: {
        slime: { g: '#ff7a3a', G: '#b0341a' },
        bat: { w: '#3a1a1a', b: '#200c0c' },
        shroom: { r: '#ffcf3a', R: '#c07a10' }
      }
    },
    {
      id: 'cielo', name: 'Ciudadela Celeste', outdoor: true,
      sky: ['#4060d0', '#9ac0ff', '#fff2d6'], sun: '#fffbe0',
      far: ['#c8d4f8', '#e4eaff'], mid: ['#b0c0f0', '#90a4e0'], tree: ['#d8c080', '#f0dca0', '#ffffff'],
      near: '#7a8cd0', ground: ['#f4f6ff', '#d0d8f4', '#a8b0d8', '#8890c0'], deco: 'pillars',
      fx: 'motes', fxColor: '#ffe680', treeKind: 'tower',
      mobs: {
        slime: { g: '#ffe066', G: '#c8a030' },
        bat: { w: '#f0f0ff', b: '#b0b8e0' },
        shroom: { r: '#ff8ad0', R: '#c04a90' }
      }
    }
  ];

  const BOSSES = [
    { name: 'Rey Limo', kind: 'slime', scale: 3, crown: true, pal: { g: '#7ad65a', G: '#3f8a3a' }, atk: 14, def: 5, hp: 150, crit: 8, rec: 3, gold: 150, title: 'Matalimos' },
    { name: 'Murciélago Ancestral', kind: 'bat', scale: 3, pal: { w: '#5a2a7a', b: '#3a1a4a' }, atk: 22, def: 11, hp: 195, crit: 8, rec: 6, gold: 300, title: 'Cazador Nocturno' },
    { name: 'Señor Hongo', kind: 'shroom', scale: 3, crown: true, pal: { r: '#c83a5a', R: '#8a1a3a' }, atk: 35, def: 18, hp: 325, crit: 8, rec: 10, gold: 500, title: 'Rompe-Esporas' },
    { name: 'Gólem de Escarcha', kind: 'golem', scale: 2, pal: { m: '#bcd4f0', M: '#7a94c0', e: '#6af0ff', c: '#6af0ff', C: '#ffffff' }, atk: 52, def: 32, hp: 365, crit: 8, rec: 14, gold: 800, title: 'Corazón Helado' },
    { name: 'Coloso de Cristal', kind: 'golem', scale: 2, pal: { m: '#8a6ad8', M: '#5a3aa0', e: '#ff7af0', c: '#ff7af0', C: '#ffffff' }, atk: 70, def: 41, hp: 560, crit: 8, rec: 19, gold: 1200, title: 'Quiebra-Cristales' },
    { name: 'Dragón de Magma', kind: 'dragon', scale: 2, pal: { d: '#c8342a', w: '#5a1a1a', b: '#ffb03a', h: '#3a1a1a', e: '#ffe066' }, atk: 97, def: 50, hp: 705, crit: 8, rec: 25, gold: 1800, title: 'Domador de Llamas' },
    { name: 'Dragón Celeste', kind: 'dragon', scale: 2, pal: { d: '#f0f4ff', w: '#ffd447', b: '#8fd6ff', h: '#ffd447', e: '#3a7aff' }, atk: 123, def: 60, hp: 1135, crit: 10, rec: 32, gold: 3000, title: 'Leyenda Celeste' }
  ];

  // slot: weapon | armor | helmet | cape | accessory | hair
  const ITEMS = [
    { id: 'w_wood', slot: 'weapon', name: 'Espada de madera', price: 0, stats: { atk: 1 }, desc: 'Tu primera espada. Huele a aventura.' },
    { id: 'w_iron', slot: 'weapon', name: 'Espada de hierro', price: 120, stats: { atk: 4 }, desc: 'Forjada en la herrería del pueblo.' },
    { id: 'w_axe', slot: 'weapon', name: 'Hacha de batalla', price: 300, stats: { atk: 8 }, desc: 'Pesada y brutal.' },
    { id: 'w_spear', slot: 'weapon', name: 'Lanza del Alba', price: 550, stats: { atk: 11, crit: 3 }, desc: 'Brilla con la primera luz del día.' },
    { id: 'w_staff', slot: 'weapon', name: 'Báculo Arcano', price: 900, stats: { atk: 15, crit: 5 }, desc: 'Un orbe que zumba con magia.' },
    { id: 'w_flame', slot: 'weapon', name: 'Hoja Ígnea', price: 1500, stats: { atk: 22, crit: 5 }, desc: 'Arde sin consumirse.' },
    { id: 'w_star', slot: 'weapon', name: 'Espada Estelar', price: 2500, stats: { atk: 32, crit: 8 }, desc: 'Forjada con polvo de estrellas.' },

    { id: 'a_tunic', slot: 'armor', name: 'Túnica de viajero', price: 0, stats: { def: 1 }, desc: 'Cómoda, no mucho más.' },
    { id: 'a_leather', slot: 'armor', name: 'Cuero curtido', price: 100, stats: { def: 3, vit: 1 }, desc: 'Protección básica y flexible.' },
    { id: 'a_chain', slot: 'armor', name: 'Cota de malla', price: 280, stats: { def: 6, vit: 2 }, desc: 'Tintinea al caminar.' },
    { id: 'a_robe', slot: 'armor', name: 'Túnica de mago', price: 500, stats: { def: 5, vit: 5, crit: 2 }, desc: 'Bordada con runas antiguas.' },
    { id: 'a_plate', slot: 'armor', name: 'Armadura de placas', price: 850, stats: { def: 12, vit: 4 }, desc: 'Un muro andante.' },
    { id: 'a_royal', slot: 'armor', name: 'Armadura Real', price: 1600, stats: { def: 18, vit: 8 }, desc: 'Digna de la guardia del rey.' },
    { id: 'a_astral', slot: 'armor', name: 'Manto Astral', price: 2600, stats: { def: 25, vit: 12 }, desc: 'Tejido con luz de luna.' },

    { id: 'h_none', slot: 'helmet', name: 'Sin casco', price: 0, stats: {}, desc: 'Que se vea ese peinado.' },
    { id: 'h_hood', slot: 'helmet', name: 'Capucha de explorador', price: 60, stats: { def: 1 }, desc: 'Misteriosa.' },
    { id: 'h_cap', slot: 'helmet', name: 'Gorro de cuero', price: 150, stats: { def: 2, vit: 1 }, desc: 'Clásico de aventurero.' },
    { id: 'h_iron', slot: 'helmet', name: 'Yelmo de hierro', price: 400, stats: { def: 5, vit: 2 }, desc: 'Visera incluida.' },
    { id: 'h_horn', slot: 'helmet', name: 'Yelmo astado', price: 800, stats: { def: 7, atk: 3 }, desc: 'Intimidante.' },
    { id: 'h_crown', slot: 'helmet', name: 'Corona del Héroe', price: 2000, stats: { def: 8, vit: 8, atk: 4 }, desc: 'Para quien venció a su agenda.' },

    { id: 'c_none', slot: 'cape', name: 'Sin capa', price: 0, stats: {}, desc: 'Ligero como el viento.' },
    { id: 'c_red', slot: 'cape', name: 'Capa Carmesí', price: 200, stats: { vit: 3 }, desc: 'Ondea con estilo.' },
    { id: 'c_blue', slot: 'cape', name: 'Capa del Mar', price: 450, stats: { vit: 5, def: 2 }, desc: 'Huele a sal y aventura.' },
    { id: 'c_purple', slot: 'cape', name: 'Capa Sombría', price: 900, stats: { atk: 5, crit: 3 }, desc: 'Se funde con la noche.' },
    { id: 'c_gold', slot: 'cape', name: 'Capa Solar', price: 1800, stats: { vit: 10, atk: 5 }, desc: 'Irradia calidez.' },

    { id: 'x_none', slot: 'accessory', name: 'Sin accesorio', price: 0, stats: {}, desc: '' },
    { id: 'x_ring', slot: 'accessory', name: 'Anillo de cobre', price: 150, stats: { crit: 3 }, desc: 'Da suerte. Supuestamente.' },
    { id: 'x_amulet', slot: 'accessory', name: 'Amuleto Lunar', price: 500, stats: { vit: 4, crit: 3 }, desc: 'Un espíritu azul te acompaña.', pet: '#7ac8ff' },
    { id: 'x_fairy', slot: 'accessory', name: 'Hada compañera', price: 1200, stats: { atk: 4, def: 4, vit: 4 }, desc: 'Una pequeña hada te sigue.', pet: '#ff9ad8' },
    { id: 'x_phoenix', slot: 'accessory', name: 'Pluma de Fénix', price: 2200, stats: { atk: 6, crit: 10 }, desc: 'Una llama viva gira a tu lado.', pet: '#ffa03a' },

    { id: 'hair_castano', slot: 'hair', name: 'Pelo castaño', price: 0, stats: {}, hair: 'castano', desc: 'Natural.' },
    { id: 'hair_negro', slot: 'hair', name: 'Pelo negro', price: 40, stats: {}, hair: 'negro', desc: 'Elegante.' },
    { id: 'hair_rubio', slot: 'hair', name: 'Pelo rubio', price: 40, stats: {}, hair: 'rubio', desc: 'Dorado como el trigo.' },
    { id: 'hair_pelirrojo', slot: 'hair', name: 'Pelo pelirrojo', price: 40, stats: {}, hair: 'pelirrojo', desc: 'Fogoso.' },
    { id: 'hair_plateado', slot: 'hair', name: 'Pelo plateado', price: 80, stats: {}, hair: 'plateado', desc: 'Sabio y misterioso.' },
    { id: 'hair_azul', slot: 'hair', name: 'Pelo azul', price: 80, stats: {}, hair: 'azul', desc: 'Protagonista de JRPG.' },
    { id: 'hair_rosa', slot: 'hair', name: 'Pelo rosa', price: 80, stats: {}, hair: 'rosa', desc: 'Inolvidable.' },
    { id: 'hair_verde', slot: 'hair', name: 'Pelo verde', price: 80, stats: {}, hair: 'verde', desc: 'Uno con el bosque.' }
  ];

  const TONICS = [
    { id: 't_atk', stat: 'atk', amount: 1, name: 'Tónico de Fuerza', desc: '+1 ATK permanente' },
    { id: 't_def', stat: 'def', amount: 1, name: 'Tónico de Hierro', desc: '+1 DEF permanente' },
    { id: 't_vit', stat: 'vit', amount: 2, name: 'Tónico Vital', desc: '+2 VIT permanente' }
  ];
  const tonicPrice = (n) => 80 + 40 * n;

  const DIFFICULTY = {
    1: { name: 'Fácil', xp: 15, gold: 10, color: '#8be38b' },
    2: { name: 'Normal', xp: 30, gold: 20, color: '#7ac8ff' },
    3: { name: 'Difícil', xp: 60, gold: 40, color: '#ffb84a' },
    4: { name: 'Épica', xp: 120, gold: 80, color: '#ff6ad5' }
  };

  const TYPES = {
    tarea: { name: 'Tarea', icon: '✦', color: '#7ac8ff' },
    evento: { name: 'Evento', icon: '◆', color: '#ffd447' },
    habito: { name: 'Hábito', icon: '❖', color: '#8be38b' }
  };

  const xpNext = (lvl) => 40 + 20 * lvl;
  const baseStats = (lvl) => ({ atk: 4 + 2 * lvl, def: 2 + lvl, vit: 8 + 2 * lvl, crit: 5 });

  const HUNT_CAP = 100; // oro máximo por día cazando monstruos

  return { BIOMES, BOSSES, ITEMS, TONICS, tonicPrice, DIFFICULTY, TYPES, xpNext, baseStats, HUNT_CAP };
})();
