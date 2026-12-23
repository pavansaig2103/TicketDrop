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
async function seedDemo() {
  if (process.env.NODE_ENV === "production") return;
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

export { seedDemo };
