export const LEVELS = [
  {
    id: "caliper-training",
    title: "Caliper Training",
    description: "Learn the basics of positioning the caliper and adjusting jaw width to match standard conduit diameters.",
    difficulty: "Easy",
    unlocked: true,
    conduitDiameter: 120,
    tolerance: 6.0,
  },
  {
    id: "precision-challenges",
    title: "Precision Challenges",
    description: "Measure tighter tolerances across varied conduit sizes with stricter accuracy requirements.",
    difficulty: "Medium",
    unlocked: false,
    conduitDiameter: 85,
    tolerance: 4.0,
  },
  {
    id: "high-pressure-challenge",
    title: "High Pressure Challenge",
    description: "Race against the clock to inspect and measure high-pressure conduits before system overload.",
    difficulty: "Hard",
    unlocked: false,
    conduitDiameter: 60,
    tolerance: 2.5,
  },
];
