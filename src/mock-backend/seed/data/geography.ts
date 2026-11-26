/** Synthetic geography for the seed (07 §1). Village lists not given in the spec are generated. */

export const STATE_NAMES = [
  'Assam',
  'Bihar',
  'Daman & Diu',
  'Goa',
  'Gujarat',
  'Haryana',
  'Jharkhand',
  'Karnataka',
  'Madhya Pradesh',
  'Maharashtra',
  'Telangana',
  'Tamil Nadu',
  'Uttar Pradesh',
  'West Bengal',
  'Rajasthan',
  'Odisha',
  'Punjab',
  'Uttarakhand',
] as const;

export interface BlockPlan {
  readonly name: string;
  /** Explicit village names; when shorter than `villageCount`, generated names fill the rest. */
  readonly villages: readonly string[];
  readonly villageCount: number;
}

export interface DistrictPlan {
  readonly state: (typeof STATE_NAMES)[number];
  readonly name: string;
  readonly blocks: readonly BlockPlan[];
}

const b = (name: string, villageCount: number, villages: readonly string[] = []): BlockPlan => ({
  name,
  villages,
  villageCount,
});

export const DISTRICT_PLANS: readonly DistrictPlan[] = [
  {
    state: 'Maharashtra',
    name: 'Pune Talegaon',
    blocks: [
      b('Talegaon', 7, [
        'Pusane',
        'Induri',
        'Varale',
        'Ambi',
        'Navlakh Umbre',
        'Kanhe',
        'Sudumbare',
      ]),
      b('Maval', 3),
    ],
  },
  {
    state: 'Maharashtra',
    name: 'Nira',
    blocks: [
      b('Khed', 6, ['Kohinde', 'Vashire', 'Kanhersar', 'Waki', 'Chas', 'Kadus']),
      b('Purandar', 3),
    ],
  },
  { state: 'Karnataka', name: 'Bengaluru REC', blocks: [b('Anekal', 4), b('Hoskote', 3)] },
  { state: 'Karnataka', name: 'Mysore REC', blocks: [b('Nanjangud', 4)] },
  { state: 'Karnataka', name: 'Chitradurga', blocks: [b('Hiriyur', 3), b('Challakere', 2)] },
  {
    state: 'Telangana',
    name: 'Hyderabad Catchment(BB)',
    blocks: [b('Medchal', 4), b('Shamirpet', 3)],
  },
  { state: 'Gujarat', name: 'Ahmedabad(BB)', blocks: [b('Sanand', 4)] },
  { state: 'Gujarat', name: 'Bharuch', blocks: [b('Jambusar', 3), b('Amod', 2)] },
  { state: 'Gujarat', name: 'Ankleshwar', blocks: [b('Hansot', 3)] },
  { state: 'Uttar Pradesh', name: 'Amroha', blocks: [b('Gajraula', 4), b('Hasanpur', 3)] },
  { state: 'Uttar Pradesh', name: 'Bulandshahr', blocks: [b('Sikandrabad', 3)] },
  { state: 'Uttar Pradesh', name: 'Muzaffarnagar', blocks: [b('Khatauli', 3), b('Budhana', 2)] },
  { state: 'West Bengal', name: 'Hooghly', blocks: [b('Chinsurah', 3)] },
  { state: 'West Bengal', name: 'Asansol(BB)', blocks: [b('Barabani', 3)] },
  { state: 'West Bengal', name: 'Bolpur(BB)', blocks: [b('Illambazar', 3)] },
  { state: 'Tamil Nadu', name: 'Chengalpattu', blocks: [b('Maduranthakam', 4)] },
  { state: 'Assam', name: 'Gauwahati(BB)', blocks: [b('Chandrapur', 3)] },
  { state: 'Bihar', name: 'Patna', blocks: [b('Danapur', 3), b('Phulwari', 3)] },
  { state: 'Goa', name: 'North Goa', blocks: [b('Bardez', 2)] },
  { state: 'Haryana', name: 'Gurugram', blocks: [b('Sohna', 3), b('Pataudi', 2)] },
  { state: 'Jharkhand', name: 'Ranchi', blocks: [b('Kanke', 3), b('Ormanjhi', 2)] },
  { state: 'Madhya Pradesh', name: 'Indore', blocks: [b('Depalpur', 3), b('Mhow', 2)] },
  { state: 'Rajasthan', name: 'Jaipur', blocks: [b('Sanganer', 3), b('Amber', 3)] },
  { state: 'Odisha', name: 'Khordha', blocks: [b('Jatni', 3)] },
  { state: 'Punjab', name: 'Ludhiana', blocks: [b('Khanna', 3)] },
  { state: 'Uttarakhand', name: 'Dehradun', blocks: [b('Vikasnagar', 3)] },
  { state: 'Daman & Diu', name: 'Daman', blocks: [b('Moti Daman', 2)] },
];

/** Syllables for generated village names (deterministic via the seeded RNG). */
export const VILLAGE_PREFIXES = [
  'Ram',
  'Shiv',
  'Kishan',
  'Bhavani',
  'Chand',
  'Sona',
  'Moti',
  'Lal',
  'Hari',
  'Gopal',
  'Durga',
  'Nand',
  'Ratan',
  'Bel',
  'Amba',
  'Sita',
  'Dev',
  'Keshav',
  'Madhav',
  'Uday',
  'Jai',
  'Indra',
  'Kamal',
  'Basant',
] as const;
export const VILLAGE_SUFFIXES = [
  'pur',
  'gaon',
  'wadi',
  'nagar',
  'khed',
  'pura',
  'garh',
  'wada',
  'pali',
  'ganj',
] as const;
