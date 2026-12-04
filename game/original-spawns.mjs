/* Recovered from the APK level3 scene's named ItemPosition transforms. Coordinates in original Unity space, rounded to millimetres. Container labels use immediate parent names; complete ItemsContainerBehaviour ancestry and membership still need verification. */
export const spawnMarkers = {
  "cable": [
    [
      "1743",
      "kitchen drawer 3",
      -47.377,
      14.047,
      41.461,
      "cocina_cajon3"
    ],
    [
      "1907",
      "garage cabinet",
      -49.034,
      14.047,
      36.93,
      "Garage_Cabinet (1)"
    ],
    [
      "1960",
      "kitchen drawer 0",
      -47.249,
      14.047,
      38.967,
      "cocina_cajon_0"
    ],
    [
      "2056",
      "kitchen shelf",
      -44.479,
      14.728,
      35.38,
      "school_zombie_estanteria_cocina"
    ],
    [
      "2326",
      "kitchen drawer 1",
      -47.208,
      14.047,
      39.962,
      "cocina_cajon1"
    ],
    [
      "2330",
      "school table",
      -21.157,
      10.503,
      42.899,
      "TableSchool01aOld (1)"
    ],
    [
      "2867",
      "kitchen drawer 2",
      -47.277,
      14.047,
      40.648,
      "cocina_cajon2"
    ],
    [
      "3225",
      "wood storage",
      -42.852,
      10.634,
      36.873,
      "Wood_Storage"
    ]
  ],
  "code": [
    [
      "2009",
      "dental drawer",
      -37.999,
      13.922,
      39.22,
      "Dental_drawer"
    ],
    [
      "2913",
      "kitchen drawer 1",
      -47.089,
      14.047,
      39.702,
      "cocina_cajon1"
    ],
    [
      "2931",
      "dental drawer 1",
      -37.886,
      13.759,
      39.504,
      "Dental_drawer1"
    ],
    [
      "3082",
      "dental drawer (1)",
      -37.966,
      14.029,
      39.751,
      "Dental_drawer (1)"
    ],
    [
      "1743",
      "kitchen drawer 3",
      -47.377,
      14.047,
      41.461,
      "cocina_cajon3"
    ],
    [
      "1960",
      "kitchen drawer 0",
      -47.249,
      14.047,
      38.967,
      "cocina_cajon_0"
    ],
    [
      "2867",
      "kitchen drawer 2",
      -47.277,
      14.047,
      40.648,
      "cocina_cajon2"
    ]
  ],
  "crowbar": [
    [
      "1847",
      "wood storage",
      -42.917,
      10.68,
      35.584,
      "Wood_Storage"
    ],
    [
      "2503",
      "gym container",
      -28.803,
      10.092,
      32.85,
      "GymItemContainer"
    ],
    [
      "3087",
      "locker container",
      -27.935,
      11.105,
      41.035,
      "LockerItemContainer"
    ]
  ],
  "goat": [
    [
      "1872",
      "goat head container",
      -16.712,
      15.155,
      43.078,
      "GoatHeadContainer"
    ],
    [
      "2041",
      "garage cabinet",
      -48.993,
      14.166,
      38.751,
      "CarageCabinet"
    ],
    [
      "2338",
      "toilet",
      -4.811,
      10.486,
      23.339,
      "Toilet01Old"
    ],
    [
      "2551",
      "vaulting horse",
      -7.562,
      11,
      26.023,
      "VaultingHorse01_LOD2"
    ]
  ],
  "blanket": [
    [
      "2221",
      "hospital bed",
      -23.258,
      14.325,
      42.396,
      "school_cama_hospital"
    ],
    [
      "3144",
      "vaulting horse",
      -7.508,
      10.937,
      26.12,
      "VaultingHorse01_LOD2"
    ]
  ]
};
export const fixedMarkers = {
  "scissors": {
    "transform": 2111,
    "position": [
      -8.299,
      10.66,
      42.83
    ]
  },
  "safeKey": {
    "transform": 2575,
    "parent": "QuickRigCharacter_Hips"
  },
  "masterKey": {
    "transform": 3177,
    "position": [
      -40.858,
      14.368,
      35.049
    ]
  }
};
export function chooseMarkers(random=Math.random){
 const items=Object.entries(spawnMarkers).sort((a,b)=>a[1].length-b[1].length); const used=new Set(),out={};
 function search(i){if(i===items.length)return true;const [name,slots]=items[i];const shuffled=slots.slice();for(let j=shuffled.length-1;j>0;j--){const k=Math.floor(random()*(j+1));[shuffled[j],shuffled[k]]=[shuffled[k],shuffled[j]];}for(const s of shuffled){const container=s[5];if(used.has(container))continue;used.add(container);out[name]={transform:Number(s[0]),label:s[1],position:s.slice(2,5),container};if(search(i+1))return true;used.delete(container);delete out[name];}return false;}
 if(!search(0))throw Error('No compatible spawn assignment');return out;
}
