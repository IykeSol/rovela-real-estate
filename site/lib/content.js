export const address = 'https://rovela-real-estate.vercel.app';
export const phone = { shown: '0812 683 2604', link: 'tel:+2348126832604' };
export const whatsapp = 'https://wa.me/2348126832604?text=' + encodeURIComponent('Hello Rovela, I want to ask about a property. ');
// The name of the Telegram bot, without @. The link stays hidden until n8n/connect-telegram.js sets it.
const bot = process.env.NEXT_PUBLIC_TELEGRAM_BOT || '';
export const telegram = /^\w{5,32}$/.test(bot) ? 'https://t.me/' + bot : '';
// Set in Vercel, or in .env.local on your computer. Without it, the website shows only the phone number.
export const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL || '';

export const pages = [
  { href: '/', name: 'Home' },
  { href: '/services', name: 'Services' },
  { href: '/about', name: 'About us' },
  { href: '/before-you-pay', name: 'Before you pay' },
  { href: '/questions', name: 'Questions' },
  { href: '/contact', name: 'Contact' },
];

// The choices under "When do you need it?". The server adds the chosen one to the message.
export const times = {
  now: 'As soon as possible',
  month: 'Within a month',
  quarter: 'In 1 to 3 months',
  later: 'In more than 3 months',
  open: 'No date yet',
};

// How each link starts the visitor's message.
export const starts = {
  buy: 'I want to buy ',
  rent: 'I want to rent ',
  sell: 'I want to sell ',
  invest: 'I want to invest in property. ',
  house: "I'm looking for a house with its own compound in ",
  flat: "I'm looking for a flat in ",
  land: "I'm looking for land in ",
  office: "I'm looking for office space in ",
};

export const services = [
  { id: 'buy', name: 'Buying', photo: '/images/buy.webp', alt: 'Family reading together among moving boxes', button: 'Write about buying',
    short: 'Start with the area, the rooms and what you can spend. If you only know one of the three, start there.',
    long: 'A house, a flat or a plot of land. Tell us what the place has to do for you, and an agent will talk through what fits and arrange viewings.',
    tell: ['The areas you would live in, and any you would not', 'Your budget, even as a rough range', 'Whether you are paying at once or in parts'] },
  { id: 'rent', name: 'Renting', photo: '/images/rent.webp', alt: 'Living room with tall windows at sunset', button: 'Write about renting',
    short: 'Tell us your yearly budget and the month you need to move. Those two save everyone the most time.',
    long: 'Rent is only part of the first payment. Ask us for the full amount, with every fee listed, before you agree to a place.',
    tell: ['Your budget for the year', 'The month you need to move in', 'Who is moving with you, and anything you must have, such as parking'] },
  { id: 'sell', name: 'Selling', photo: '/images/sell.webp', alt: 'Modern house above a garden with palm trees', button: 'Write about selling',
    short: "Describe the property as you'd describe it to a buyer at the gate: where it is, its size and its condition.",
    long: 'Buyers ask about the papers early. Having them ready makes every conversation after that shorter.',
    tell: ['Where the property is, and its size', 'Its condition, and whether anyone lives there now', 'Which title documents you have'] },
  { id: 'invest', name: 'Investing', photo: '/images/invest.webp', alt: 'Bridge and boats on the water at Victoria Island, Lagos', button: 'Write about investing',
    short: "Say how much you'd like to put in and how long you can leave it. An agent will talk through the options with you.",
    long: 'Land, a home to rent out or a shop each ask for something different from you. Property can lose value as well as gain it, so start with what you can afford to leave alone.',
    tell: ['How much you would like to put in', 'How long you can leave it there', 'Whether you want rent coming in, or a place to sell later'] },
];

export const places = [
  { id: 'house', name: 'House with a compound', photo: '/images/house.webp', w: 1000, h: 1250, alt: 'White two-storey house with a pool' },
  { id: 'flat', name: 'Flat', photo: '/images/flat.webp', w: 1200, h: 800, alt: 'Block of flats with bright blue balconies' },
  { id: 'land', name: 'Land', photo: '/images/land.webp', w: 1200, h: 800, alt: 'Red earth road through green bush' },
  { id: 'office', name: 'Office or shop', photo: '/images/office.webp', w: 900, h: 1125, alt: 'Office blocks and rooftops in Lagos' },
];

export const questions = [
  { group: 'Writing to us', items: [
    { q: 'What should I put in my message?', a: "The place, the size, your budget and when you need it. Leave out anything you aren't sure about yet.", home: true },
    { q: "Can I write if I'm only looking around?", a: "Yes. Say you're just looking and we'll treat it that way.", home: true },
    { q: 'Can I write in Pidgin?', a: 'Yes. English, Pidgin, French or a mix all work.' },
    { q: 'What happens after I send it?', a: 'An automatic reply appears on the page, usually within seconds, and shows what we understood. You can answer it right there. We also email you a confirmation. An agent then contacts you by phone or email.' },
    { q: 'Can I call instead?', a: `Yes. Our number is ${phone.shown}.`, home: true },
  ] },
  { group: 'Property', items: [
    { q: 'Can you help me sell my property?', a: 'Yes. Tell us where it is, its size and its condition, and an agent will contact you.', home: true },
    { q: 'Are the photos on this website real listings?', a: 'No. They show a style of place. Ask us what is available now.' },
    { q: 'Why is there no price in the first reply?', a: "Prices change, and a wrong one wastes your time. An agent gives you figures after reading what you're looking for." },
  ] },
  { group: 'Your details', items: [
    { q: 'What do you do with my details?', a: 'We save them so an agent can contact you. The privacy page explains the rest.' },
    { q: 'Can you delete them?', a: 'Yes. Contact us and ask.' },
  ] },
];
