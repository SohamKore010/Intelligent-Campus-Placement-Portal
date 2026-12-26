// One random draw near 2,000 each. Persist the split and campus IDs so that
// restarts always map a sample serial to the same campus.
const campuses = [
  { _id: "6b2756b4e065285c59193c28", name: "Savitribai Phule Pune University", count: 2010 },
  { _id: "6b2756b4e065285c59193c29", name: "BATU", count: 1984 },
  { _id: "6b2756b4e065285c59193c2a", name: "Shivaji University", count: 2168 },
  { _id: "6b2756b4e065285c59193c2b", name: "Mumbai University", count: 1988 },
  { _id: "6b2756b4e065285c59193c2c", name: "DY Patil University", count: 1850 },
];

module.exports = { campuses };
