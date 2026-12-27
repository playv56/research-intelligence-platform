// Apple Design Spring Physics Constants

export const AppleSprings = {
  // Critically damped default UI transitions (no overshoot, smooth settle)
  criticallyDamped: {
    type: "spring",
    damping: 28,
    stiffness: 300,
    mass: 0.8,
  },
  // Under-damped momentum releases (slight physical bounce)
  bounce: {
    type: "spring",
    damping: 18,
    stiffness: 280,
    mass: 0.9,
  },
  // Snappy quick response (cards, tooltips)
  snappy: {
    type: "spring",
    damping: 24,
    stiffness: 380,
    mass: 0.6,
  },
  // Sheet & Drawer entry transition
  sheet: {
    type: "spring",
    damping: 32,
    stiffness: 260,
    mass: 1.0,
  },
};
