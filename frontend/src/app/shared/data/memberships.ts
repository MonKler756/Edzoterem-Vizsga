
export interface Membership {
  id: number;
  name: string;
  type: string;
  description: string;
  priceHuf: number | null;
}

export const MEMBERSHIPS: Membership[] = [
    {
      id: 1,
      name: 'Alkalmi belépő',
      type: 'Jegy',
      description: 'Azoknak, akik egy-egy alkalommal szeretnének edzeni.',
      priceHuf: 2500
    },
    {
      id: 2,
      name: '10 alkalmas bérlet',
      type: 'Bérlet',
      description: 'Azoknak, akik több alkalmat terveznek.',
      priceHuf: 18000
    },
    {
      id: 3,
      name: 'Havi korlátlan felnőtt bérlet',
      type: 'Bérlet',
      description: 'Azoknak, akik rendszeresen szeretnének edzeni.',
      priceHuf: 15000
    },
    {
      id: 4,
      name: 'Havi korlátlan diák bérlet',
      type: 'Bérlet',
      description: 'Azoknak, akik rendszeresen szeretnének edzeni.',
      priceHuf: 12000
    },
    {
      id: 5,
      name: 'Havi korlátlan Nyugdíjas bérlet',
      type: 'Bérlet',
      description: 'Azoknak, akik rendszeresen szeretnének edzeni.',
      priceHuf: 9500
    }
];
