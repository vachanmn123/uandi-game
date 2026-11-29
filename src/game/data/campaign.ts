/**
 * Where the 30-second cut sends people at the end.
 *
 * The fundraiser is the whole reason the short version exists, so it lives in
 * one place: swap `fundraiser` and every share link follows without touching a
 * stage. The volunteer link stays pointed at the U&I site — a demo can ask for
 * money, but it should send people who want to teach to the charity itself.
 */
export const CAMPAIGN = {
  fundraiser:
    "https://www.ketto.org/fundraiser/Vachan-MN-for-U-and-I-Trust-1193215" +
    "?utm_medium=copy&shby=1&utm_source=internal&utm_campaign=Vachan-MN-for-U-and-I-Trust-1193215",
  volunteer: "https://uandi.org.in/volunteer",
  site: "https://uandi.org.in",
} as const;
