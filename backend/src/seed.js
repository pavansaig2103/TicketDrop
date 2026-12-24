import { Event, Seat, User, Booking } from "./models/index.js";
import { hash } from "./security.js";
const shows = [
  [
    "Neon Nights",
    "Electronic Music Festival",
    "Hyderabad",
    "Ravindra Bharathi Grounds",
    "Electronic",
    "Immersive lighting and headline DJ sets across a vast open-air festival stage.",
    ["VIP Front Row", 4999, 60],
    ["Premium", 2499, 160],
    ["General Admission", 999, 380],
    "#9d174d",
  ],
  [
    "Echoes of India",
    "Live Music Experience",
    "Hyderabad",
    "Shilpakala Vedika",
    "Fusion",
    "Indian fusion, live instrumentalists and cinematic stage production.",
    ["Royal Lounge", 3999, 45],
    ["Gold", 1999, 120],
    ["Silver", 899, 240],
    "#b45309",
  ],
  [
    "Midnight Laughs",
    "Stand-Up Comedy Special",
    "Hyderabad",
    "The Moonshine Project",
    "Comedy",
    "An intimate theatre night with a central stage and a stellar comedy lineup.",
    ["Platinum", 2499, 32],
    ["Gold", 1499, 68],
    ["Standard", 699, 120],
    "#6d28d9",
  ],
  [
    "Champions Arena",
    "Live Sports Experience",
    "Hyderabad",
    "Gachibowli Indoor Stadium",
    "Sports",
    "Arena energy, big-screen action and premium views around the central court.",
    ["Courtside", 5999, 48],
    ["Premium Stand", 2499, 180],
    ["General Stand", 999, 420],
    "#0369a1",
  ],
  [
    "Starlight Symphony",
    "Orchestral Concert",
    "Hyderabad",
    "Jubilee Hills Convention Centre",
    "Classical",
    "A sweeping orchestral program in a formal concert hall with stage-facing seats.",
    ["VIP", 4999, 36],
    ["Orchestra", 2499, 130],
    ["Balcony", 1199, 170],
    "#4338ca",
  ],
  [
    "FutureVerse",
    "Technology & Innovation Summit",
    "Hyderabad",
    "HITEX Exhibition Centre",
    "Technology",
    "A day of bold ideas, product showcases and conversations shaping what comes next.",
    ["Executive", 7999, 40],
    ["Premium", 3999, 110],
    ["Standard", 1499, 300],
    "#0f766e",
  ],
];
const additionalShows = [
  {
    title: "Velvet Skyline Sessions",
    eventType: "Rooftop Jazz & Soul Night",
    city: "Hyderabad",
    venue: "Skyline Social, Jubilee Hills",
    genre: "Music",
    posterKey: "rooftop-rhythm",
    description: "Golden hour rolls into a late-night live set as Hyderabad musicians blend smoky saxophone, brushed drums and warm neo-soul vocals above the city. Settle in for two intimate performance sets, a short intermission and a relaxed after-hours close. Rooftop seating is grouped by ticket tier, with the clearest skyline views from the lounge section.",
    duration: "4 hours",
    daysFromNow: 34,
    tiers: [
      { name: "Skyline Lounge", price: 2899, totalSeats: 40 },
      { name: "Reserved Table", price: 1499, totalSeats: 100 },
      { name: "General Entry", price: 599, totalSeats: 180 },
    ],
  },
  {
    title: "Deccan After Dark",
    eventType: "Street Food & Night Bazaar",
    city: "Hyderabad",
    venue: "People's Plaza, Necklace Road",
    genre: "Food & Drink",
    posterKey: "deccan-night-bazaar",
    description: "A lively open-air food trail brings local kitchens, independent makers and late-night music together along the lakefront. Follow the aroma from live dosa counters to charcoal grills, regional sweets and small-batch chai, then stay for acoustic sets and a lantern-lit bazaar. Browse more than forty stalls at your own pace; tasting vouchers are available as an add-on at the entrance.",
    duration: "6 hours",
    daysFromNow: 39,
    tiers: [
      { name: "Food Trail Pass", price: 1499, totalSeats: 100 },
      { name: "Family Entry", price: 799, totalSeats: 240 },
      { name: "Evening Entry", price: 399, totalSeats: 400 },
    ],
  },
  {
    title: "Glow State: Light Garden",
    eventType: "Immersive Light Art Festival",
    city: "Hyderabad",
    venue: "HITEX Exhibition Centre",
    genre: "Art & Culture",
    posterKey: "glow-state",
    description: "Step into a sequence of immersive light rooms where colour, sound and motion transform the space around you. Walk the luminous pathway, trigger responsive installations, discover work by emerging visual artists and finish beneath a canopy of moving lights. Timed entry keeps each session comfortable, and the final room opens into a quiet lounge for photos and a breather.",
    duration: "3 hours",
    daysFromNow: 45,
    tiers: [
      { name: "After Dark Plus", price: 2299, totalSeats: 80 },
      { name: "Immersive Entry", price: 1199, totalSeats: 220 },
      { name: "Student Entry", price: 599, totalSeats: 320 },
    ],
  },
];

async function seedAdditionalEvents() {
  const organizer = await User.findOne({ email: "organizer@ticketdrop.demo" });
  for (const show of additionalShows) {
    const existing = await Event.findOne({ title: show.title, demo: true });
    if (existing) continue;
    const { daysFromNow, ...eventFields } = show;
    const event = await Event.create({
      ...eventFields,
      eventDate: new Date(Date.now() + daysFromNow * 86400000),
      demo: true,
      organizerId: organizer?._id,
      status: "published",
    });
    const seats = event.tiers.flatMap((tier, tierIndex) =>
      Array.from({ length: tier.totalSeats }, (_, index) => ({
        eventId: event._id,
        seatNumber: `${String.fromCharCode(65 + tierIndex)}-${String(index + 1).padStart(3, "0")}`,
        tier: tier.name,
        price: tier.price,
        status: "available",
      })),
    );
    await Seat.insertMany(seats, { ordered: true });
    console.log(`Seeded ${event.title} (${seats.length} seats)`);
  }
}

async function seedDemo() {
  if (process.env.NODE_ENV === "production") {
    await seedAdditionalEvents();
    return;
  }
  const accounts = [
    ["Demo Buyer", "buyer@ticketdrop.demo", "buyer"],
    ["Demo Organizer", "organizer@ticketdrop.demo", "organizer"],
    ["Demo Admin", "admin@ticketdrop.demo", "admin"],
  ];
  for (const [name, email, role] of accounts)
    if (!(await User.exists({ email }))) {
      await User.create({
        name,
        email,
        passwordHash: await hash("TicketDrop123!"),
        role,
      });
    }
  // Keep the fictional demo's category filters and subtitle fields in sync without touching non-demo records.
  for (const [title, eventType, , , genre] of shows)
    await Event.updateOne({ title, demo: true }, { $set: { eventType, genre } });
  if (!(await Event.exists({}))) {
    const org = await User.findOne({ email: "organizer@ticketdrop.demo" });
    for (let i = 0; i < shows.length; i++) {
      const [title, eventType, city, venue, genre, description, a, b, c, color] =
        shows[i];
      const event = await Event.create({
        title,
        eventType,
        genre,
        city,
        venue,
        description,
        eventDate: new Date(Date.now() + (i + 20) * 86400000),
        duration: i === 5 ? "8 hours" : "3 hours",
        demo: true,
        organizerId: org?._id,
        status: "published",
        tiers: [a, b, c].map(([name, price, totalSeats]) => ({
          name,
          price,
          totalSeats,
        })),
      });
      const docs = [];
      for (const [tier, price, count] of [a, b, c])
        for (let n = 1; n <= count; n++)
          docs.push({
            eventId: event._id,
            seatNumber: `${tier.split(" ")[0].slice(0, 2).toUpperCase()}-${String(n).padStart(3, "0")}`,
            tier,
            price,
            status: "available",
          });
      await Seat.insertMany(docs, { ordered: false });
      console.log(`Seeded ${title} (${docs.length} seats) ${color}`);
    }
  }

  await seedAdditionalEvents();

  // Reserve a stable, varied sample of seats on demo events. These are real
  // confirmed demo bookings, so inventory and sales metrics agree and the
  // reserved seats cannot be selected by a new buyer. Never seed on production.
  const buyer = await User.findOne({ email: "buyer@ticketdrop.demo" });
  if (buyer) {
    for (const event of await Event.find({ demo: true })) {
      if (await Booking.exists({ eventId: event._id, demo: true })) continue;
      const bookedSeats = [];
      const tiers = await Seat.distinct("tier", { eventId: event._id });
      for (let tierIndex = 0; tierIndex < tiers.length; tierIndex++) {
        const tier = tiers[tierIndex];
        const available = await Seat.find({ eventId: event._id, tier, status: "available" })
          .sort({ seatNumber: 1 });
        if (!available.length) continue;
        const target = Math.max(2, Math.floor(available.length * (0.11 + ((tierIndex * 7 + event.title.length) % 13) / 100)));
        // Select seats spread across the tier instead of blocking a single row.
        const step = available.length / target;
        for (let i = 0; i < target; i++) bookedSeats.push(available[Math.floor(i * step)]);
      }
      if (!bookedSeats.length) continue;
      const ticketSeats = bookedSeats.map((seat) => ({
        seatId: seat._id,
        seatNumber: seat.seatNumber,
        tier: seat.tier,
        price: seat.price,
      }));
      await Booking.create({
        bookingCode: `TD-DEMO-${event._id.toString().slice(-8).toUpperCase()}`,
        eventId: event._id,
        userId: buyer._id,
        buyerDetails: { name: "Sample Guest", email: "guest@example.demo", phone: "9000000000" },
        seats: ticketSeats,
        totalAmount: ticketSeats.reduce((sum, seat) => sum + seat.price, 0),
        status: "confirmed",
        demo: true,
      });
      await Seat.updateMany({ _id: { $in: bookedSeats.map((seat) => seat._id) }, status: "available" }, { $set: { status: "booked" } });
      console.log(`Seeded ${ticketSeats.length} sample booked seats for ${event.title}`);
    }
  }
}

export { seedDemo, seedAdditionalEvents };
