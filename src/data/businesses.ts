export type MenuItem = {
  id: string; // must be unique across ALL businesses
  name: string;
  description: string;
  price: number;
  category: string;
};

export type Business = {
  id: string;
  name: string;
  cuisine: string;
  rating: number;
  prepMinutes: number; // earliest pickup = now + prepMinutes
  hours: { open: number; close: number }; // 24h clock, whole hours
  image: string;
  menu: MenuItem[];
};

// Placeholder photos. Swap for real URLs or require() local assets later.
const img = (seed: string) => `https://picsum.photos/seed/${seed}/800/500`;

export const BUSINESSES: Business[] = [
  {
    //add La Chancla and then a sub category of all the businesses on there. This would make it so much easier for pickup especially since it gets packed and usually no parking space. Have la chancla and then more businesses and then the customers ia able to slect a businesss and order thier food. 
    id: 'abuelas',
    name: "Abuela's Kitchen",
    cuisine: 'Mexican',
    rating: 4.8,
    prepMinutes: 20,
    hours: { open: 11, close: 20 },
    image: img('abuelas'),
    menu: [
      { id: 'ab-1', category: 'Mains', name: 'Carnitas tacos', description: 'Three slow-braised pork tacos with onion and cilantro.', price: 12.5 },
      { id: 'ab-2', category: 'Mains', name: 'Chicken enchiladas', description: 'Corn tortillas, salsa verde, queso fresco.', price: 14 },
      { id: 'ab-3', category: 'Drinks', name: 'Horchata', description: 'House-made rice and cinnamon drink.', price: 4 },
      { id: 'ab-4', category: 'Drinks', name: 'Jamaica agua fresca', description: 'Chilled hibiscus tea.', price: 4 },
    ],
  },
  {
    id: 'sunrise',
    name: 'Sunrise Bakery',
    cuisine: 'Bakery',
    rating: 4.6,
    prepMinutes: 15,
    hours: { open: 7, close: 15 },
    image: img('sunrise'),
    menu: [
      { id: 'sb-1', category: 'Pastries', name: 'Butter croissant', description: 'Baked fresh every morning.', price: 3.75 },
      { id: 'sb-2', category: 'Pastries', name: 'Guava pastelito', description: 'Flaky pastry with guava and cream cheese.', price: 3.5 },
      { id: 'sb-3', category: 'Coffee', name: 'Latte', description: 'Double shot with steamed milk.', price: 4.75 },
      { id: 'sb-4', category: 'Coffee', name: 'Cold brew', description: 'Steeped for 18 hours.', price: 4.5 },
    ],
  },
  {
    id: 'goldenwok',
    name: 'Golden Wok',
    cuisine: 'Chinese',
    rating: 4.4,
    prepMinutes: 25,
    hours: { open: 11, close: 21 },
    image: img('goldenwok'),
    menu: [
      { id: 'gw-1', category: 'Mains', name: 'Kung pao chicken', description: 'Peanuts, chili, and scallion over rice.', price: 13.5 },
      { id: 'gw-2', category: 'Mains', name: 'Beef chow fun', description: 'Wide rice noodles, wok-charred beef.', price: 14.5 },
      { id: 'gw-3', category: 'Sides', name: 'Pork dumplings (6)', description: 'Pan-fried with ginger soy dip.', price: 8 },
      { id: 'gw-4', category: 'Sides', name: 'Hot and sour soup', description: 'Tofu, mushroom, and bamboo shoots.', price: 5.5 },
    ],
  },
];
