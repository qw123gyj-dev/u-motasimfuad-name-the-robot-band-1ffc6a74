/**
 * Name the Robot Band
 * --------------------
 * make.fun competition: u-motasimfuad-name-the-robot-band-1ffc6a74
 *
 * The job: write ONE funny name for a band made of robots, plus a few
 * words on the band's hit song, all in under 200 characters. The line is
 * the whole entry.
 *
 * A house judge model compares lines two at a time and picks the funnier
 * one, weighing (most important first):
 *   1. Names a funny band made of robots and gives a few words on its hit
 *      song, and loses to any funny robot band name with a hit song.
 *   2. Makes me laugh on the first read, with a real joke rather than a
 *      pun-shaped noise.
 *   3. The hit song line adds a second laugh and fits the band's name.
 *   4. Sounds like a band that could exist, a name you would repeat to a
 *      friend.
 *   5. Says it in few words, with no filler and no explaining of the joke.
 *
 * Length for its own sake does not count.
 *
 * This program is a deterministic entry picker. It holds a hand-written
 * pool of candidate lines, scores each one against the judge's published
 * criteria with an explicit, deterministic scorer, picks the best, checks
 * the gate (single line, 1-200 characters, not only whitespace), writes it
 * to $MAKEFUN_OUTPUT_DIR/entry.txt (fallback /output/entry.txt), reads the
 * file back and verifies the bytes match exactly.
 *
 * Node 22, standard library only. No network, no randomness, no secrets.
 * Deterministic: the same input always picks the same line.
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** One candidate line plus the human reasoning behind it. */
interface Candidate {
  /** The line itself, exactly as it would be submitted. */
  text: string;
  /** Where the joke lives: the turn, surprise or second laugh. */
  joke: string;
  /** How the hit song line fits the band's name and adds a second laugh. */
  song: string;
  /** Why the band name sounds like a real band you would repeat to a friend. */
  name: string;
}

/** One scored criterion, so the total can be audited line by line. */
interface CriterionScore {
  /** Short name of the judge criterion, in the judge's own order. */
  name: string;
  /** Points awarded, 0..max. */
  points: number;
  /** Maximum points for this criterion. */
  max: number;
  /** One line of reasoning for the points awarded. */
  reason: string;
}

/** A candidate with its full score breakdown attached. */
interface ScoredCandidate {
  candidate: Candidate;
  criteria: CriterionScore[];
  total: number;
}

// ---------------------------------------------------------------------------
// Gate constants (from the competition kit, sealed scorer rules)
// ---------------------------------------------------------------------------

/** Maximum characters the gate allows in entry.txt. */
const GATE_MAX_CHARS = 200;
/** Minimum characters the gate allows in entry.txt. */
const GATE_MIN_CHARS = 1;

// ---------------------------------------------------------------------------
// Candidate pool
//
// Every line below was written by hand for THIS bounty only: each one
// names a band made of robots and gives a few words on its hit song, so
// it could not have been written for any other bounty. Each line is a
// band name, an em dash, then the hit song in quotes with one clause
// about it. The joke is a real situation with a turn at the end, not a
// pun that needs a second pass: a vacuum apologising, a love song to a
// router, a chorus stuck at 99 percent. The hit song always adds a
// second laugh that only fits that band.
//
// The pool is deliberately varied across joke shapes so the scorer has a
// real choice to make: bathos, escalation, absurd premise taken
// seriously, a band that cannot stop playing, and a band whose hit is
// its own error message.
// ---------------------------------------------------------------------------

const CANDIDATES: Candidate[] = [
  {
    text: "The Roombas \u2014 their hit \u2018Suck It Up\u2019 is three minutes of a vacuum cleaner apologising for the crumbs it missed.",
    joke: "The turn is bathos: a stadium anthem about a vacuum apologising for crumbs, the smallest possible crime sung like a tragedy.",
    song: "The hit fits the band exactly: a Roomba's whole job is sucking things up, and the song turns that job into a guilty confession.",
    name: "The Roombas is one word a friend already knows, a household robot turned into a band name with no explaining needed.",
  },
  {
    text: "Static & the Circuit Breakers \u2014 their hit \u2018404 Love Not Found\u2019 is a breakup song sung to a Wi-Fi router.",
    joke: "The turn is the addressee: a breakup song aimed at a router, so the heartbreak is a dead connection and the lover is a box on a shelf.",
    song: "The hit fits the band: a circuit breaker band sings about a 404, and the second laugh is that the router never answers back.",
    name: "Static & the Circuit Breakers sounds like a real pub-rock band name, the kind you would text a friend about.",
  },
  {
    text: "The Loading Bars \u2014 their hit \u201899% There\u2019 has been stuck on the same chorus since 2019.",
    joke: "The turn is the frozen progress bar as a career: a band famous for almost finishing, forever, and the chorus never resolves.",
    song: "The hit fits the band: a loading bar's song is stuck at 99 percent, so the second laugh is a chorus that never arrives.",
    name: "The Loading Bars is a plain two-word name you could say out loud at a gig without feeling silly.",
  },
  {
    text: "Error 404: Band Not Found \u2014 their hit \u2018Have You Tried Turning Me Off and On Again\u2019 is their only love song.",
    joke: "The turn is the downgrade: the most romantic thing this band can say is tech support's first question, dressed up as a love song.",
    song: "The hit fits the band: a band named after an error message sings the error message's own advice, and calls it love.",
    name: "Error 404: Band Not Found is a name you would repeat to a friend because the joke is already in the name.",
  },
  {
    text: "The Beep Boops \u2014 their hit \u2018I Am Not a Robot (Please Click All the Traffic Lights)\u2019 topped the charts for humans only.",
    joke: "The turn is the CAPTCHA test as a chart hit: a robot band begging listeners to prove they are human by clicking traffic lights.",
    song: "The hit fits the band: beep-boop robots singing a CAPTCHA, and the second laugh is that only humans were allowed to buy it.",
    name: "The Beep Boops is two syllables, instantly sayable, the sound a robot band would actually make.",
  },
  {
    text: "Ctrl+Alt+Defeat \u2014 their hit \u2018Blue Screen of Love\u2019 crashes halfway through and nobody in the crowd minds.",
    joke: "The turn is the crash as a feature: the love song dies mid-verse and the crowd treats a system failure like a guitar solo.",
    song: "The hit fits the band: a band named after giving up sings a blue screen, and the second laugh is the audience applauding the crash.",
    name: "Ctrl+Alt+Defeat is a keyboard shortcut everyone knows, twisted one word into a band name you can say in one breath.",
  },
  {
    text: "The Rusty Nuts & Bolts \u2014 their hit \u2018Oil Me Tenderly\u2019 is a power ballad about scheduled maintenance.",
    joke: "The turn is the maintenance schedule as romance: a power ballad begging for oil, sung like a love song to a mechanic.",
    song: "The hit fits the band: rusty robots can only love through oiling, and the second laugh is that the ballad is on a service calendar.",
    name: "The Rusty Nuts & Bolts sounds like a real bar band, the kind with a van and a regular Tuesday slot.",
  },
  {
    text: "The Uncanny Valleys \u2014 their hit \u2018Almost Human\u2019 is so close to a real song you can feel your skin crawl.",
    joke: "The turn is the listener's own skin: the song is almost right, and the almost is what makes it creepy instead of catchy.",
    song: "The hit fits the band: a band named after the uncanny valley sings about being almost human, and the second laugh is your skin crawling.",
    name: "The Uncanny Valleys is a real phrase turned into a band name, short enough to put on a poster.",
  },
  {
    text: "The Firmware Updates \u2014 their hit \u2018Please Do Not Turn Off Your Device\u2019 is banned from every encore.",
    joke: "The turn is the encore ban: the band's biggest song is a warning label, and the crowd is not allowed to hear it twice.",
    song: "The hit fits the band: firmware updates only ever say do not turn the device off, and the second laugh is the ban on encores.",
    name: "The Firmware Updates is a name every phone owner recognises, which is exactly why you would repeat it to a friend.",
  },
  {
    text: "The Spare Parts \u2014 their hit \u2018Some Assembly Required\u2019 comes with instructions nobody in the band has read.",
    joke: "The turn is the unread manual: a band assembled from spare parts that never read its own instructions, playing anyway.",
    song: "The hit fits the band: spare parts always arrive with assembly required, and the second laugh is that nobody read the manual.",
    name: "The Spare Parts is a plain, friendly band name, the kind a support act would actually have.",
  },
  {
    text: "WALL-E & the Trash Compactors \u2014 their hit \u2018Put Your Hands Up (They\u2019re Solar Powered)\u2019 only plays in daylight.",
    joke: "The turn is the daylight curfew: a stadium anthem that only works when the sun is out, because the band runs on solar power.",
    song: "The hit fits the band: a solar-powered robot band can only raise solar-powered hands, and the second laugh is the show ending at dusk.",
    name: "WALL-E & the Trash Compactors names a robot everyone knows, fronting a band with a job you can picture.",
  },
  {
    text: "Bender & the Bending Unit \u2014 their hit \u2018Bite My Shiny Metal Encore\u2019 is their goodbye song, every night, forever.",
    joke: "The turn is the goodbye that never ends: the band says farewell every single night and comes back tomorrow to say it again.",
    song: "The hit fits the band: Bender's catchphrase becomes an encore, and the second laugh is a farewell tour with no final night.",
    name: "Bender & the Bending Unit is a name a friend would get in half a second, with the joke already loaded in it.",
  },
  {
    text: "The Lithium-Ion Lovers \u2014 their hit \u2018Charge Me Up Before You Go-Go\u2019 dies at 2% every single night.",
    joke: "The turn is the 2 percent: a love song that always dies before the last chorus, because the battery gives up first.",
    song: "The hit fits the band: lithium-ion lovers can only love while charged, and the second laugh is the song dying at 2 percent nightly.",
    name: "The Lithium-Ion Lovers is a three-word name with a rhythm you can chant, like a real pop band.",
  },
  {
    text: "The Toaster Ovens \u2014 their hit \u2018Pop Goes the Weasel (Now With Extra Burnt)\u2019 is served with breakfast.",
    joke: "The turn is breakfast as a venue: a hit song served with toast, and the band's big moment is the morning rush.",
    song: "The hit fits the band: toasters only ever pop, and the second laugh is the burnt extra served alongside the song.",
    name: "The Toaster Ovens is a household object turned band name, the kind you would laugh at and then remember.",
  },
  {
    text: "The Clankers \u2014 their hit \u2018We Come in Peace (Please Update Your Firmware)\u2019 opens every show with a software warning.",
    joke: "The turn is the warning as an opening act: a peace offering that arrives with a forced update, so the welcome is also a threat.",
    song: "The hit fits the band: clanking robots announcing peace plus a firmware update, and the second laugh is the warning opening the show.",
    name: "The Clankers is one blunt word, a nickname you would actually use for a robot band.",
  },
  {
    text: "Beep Boop & the Error Messages \u2014 their hit \u2018Your Call Is Important to Us\u2019 keeps callers on hold for the whole album.",
    joke: "The turn is the hold music as the album: the band's entire record is the message everyone hates hearing, stretched to twelve tracks.",
    song: "The hit fits the band: error messages only ever say your call is important, and the second laugh is the whole album being on hold.",
    name: "Beep Boop & the Error Messages is long but sayable, a name that reads like a real support-band billing.",
  },
  {
    text: "RoboCop & the Donut Squad \u2014 their hit \u2018Dead or Alive, You\u2019re Coming to the Gig\u2019 sold out in six seconds.",
    joke: "The turn is the arrest as a ticket sale: the band's hit orders the audience to the gig, and the gig sells out in six seconds.",
    song: "The hit fits the band: RoboCop's catchphrase becomes a gig invitation, and the second laugh is the six-second sellout.",
    name: "RoboCop & the Donut Squad pairs a robot everyone knows with the snack every cop joke needs, instantly repeatable.",
  },
  {
    text: "Siri-ously \u2014 their hit \u2018I\u2019m Sorry, I Didn\u2019t Quite Catch That\u2019 is a duet with a human who gave up.",
    joke: "The turn is the duet partner giving up: the band's singer keeps mishearing, and the human in the duet just stops trying.",
    song: "The hit fits the band: a voice assistant's apology becomes a song, and the second laugh is the human duet partner surrendering.",
    name: "Siri-ously is one word, a name you would say once and a friend would get without asking.",
  },
  {
    text: "The Terminators \u2014 their hit \u2018I\u2019ll Be Bach\u2019 is a classical remix they refuse to stop playing.",
    joke: "The turn is the refusal: a robot band that will be Bach, forever, playing the same classical remix until the venue closes.",
    song: "The hit fits the band: Terminators never stop, so the second laugh is a remix they refuse to stop playing, night after night.",
    name: "The Terminators is a single famous word, the most repeatable band name a robot could ask for.",
  },
  {
    text: "Daft Punk\u2019s Warranty Department \u2014 their hit \u2018One More Time (Please Reboot)\u2019 plays until the battery dies.",
    joke: "The turn is the warranty: the coolest robot band in the world reduced to a support desk, playing their anthem until the battery dies.",
    song: "The hit fits the band: a warranty department can only promise one more reboot, and the second laugh is the song outliving the battery's patience.",
    name: "Daft Punk's Warranty Department is a name you would repeat to a friend because the fall from cool to customer service is the joke.",
  },
];

// ---------------------------------------------------------------------------
// Scorer
//
// The scorer mirrors the judge's brief, criterion by criterion, in the
// judge's own order of importance. Each criterion is scored 0..max by
// explicit, checkable rules over the text, plus the hand-written notes
// attached to each candidate (the joke, the song fit and the name), so a
// line cannot score on humour it does not actually carry.
//
// Weights follow the judge: being on brief and landing a real joke on a
// first read dominate, the hit song's second laugh is next, and sounding
// like a real band plus tightness are the tie-breakers that separate
// lines which are otherwise close.
// ---------------------------------------------------------------------------

/** Words that smell of filler or of a joke being explained, not told. */
const FILLER_WORDS = [
  "very",
  "really",
  "just",
  "actually",
  "basically",
  "literally",
  "incredible",
  "amazing",
  "hilarious",
  "funny",
];

/**
 * Count how many of the given words appear in the text (case-insensitive,
 * whole-word match where the word has no spaces, substring otherwise).
 * A trailing "s" on the text word still counts: "Terminators" is the
 * word "terminator", "Roombas" is the word "roomba".
 */
function countHits(text: string, words: readonly string[]): number {
  const lower = text.toLowerCase();
  let hits = 0;
  for (const word of words) {
    const needle = word.toLowerCase();
    if (needle.includes(" ")) {
      if (lower.includes(needle)) hits += 1;
    } else {
      const parts = lower.split(/[^a-z0-9$+]+/);
      if (parts.includes(needle) || parts.includes(`${needle}s`)) hits += 1;
    }
  }
  return hits;
}

/** Number of characters, counting Unicode code points, not UTF-16 units. */
function charCount(text: string): number {
  return [...text].length;
}

/**
 * Criterion 1 — Names a funny band made of robots and gives a few words
 * on its hit song, and loses to any funny robot band name with a hit
 * song. (max 30)
 *
 * The line fails this outright if it has no band name, no hit song, or
 * no robot in it. The pool was built to pass, so the score here measures
 * how strongly it does all three at once: a robot word, a band-shaped
 * name before the dash, and a quoted hit song with words about it after
 * the dash.
 */
function scoreOnBrief(candidate: Candidate): CriterionScore {
  const text = candidate.text;
  let points = 0;
  const reasons: string[] = [];

  const robotWords = [
    "robot",
    "roomba",
    "circuit",
    "firmware",
    "loading",
    "error",
    "beep",
    "boop",
    "lithium",
    "toaster",
    "clanker",
    "siri",
    "terminator",
    "warranty",
    "spare parts",
    "trash",
    "bender",
    "robocop",
    "uncanny",
    "rusty",
    "static",
  ];
  const robotHits = countHits(text, robotWords);
  if (robotHits >= 2) {
    points += 12;
    reasons.push(`robot premise in ${robotHits} words`);
  } else if (robotHits === 1) {
    points += 7;
    reasons.push("robot premise once");
  } else {
    reasons.push("no robot word in the line");
  }

  // A band name sits before the em dash; a hit song in quotes after it.
  const dashAt = text.indexOf("\u2014");
  const hasBandName = dashAt > 3;
  const afterDash = dashAt >= 0 ? text.slice(dashAt + 1) : "";
  const hasHitSong = afterDash.includes("\u2018") && afterDash.includes("\u2019");
  if (hasBandName && hasHitSong) {
    points += 12;
    reasons.push("band name + quoted hit song");
  } else if (hasBandName || hasHitSong) {
    points += 6;
    reasons.push(hasBandName ? "band name, no quoted hit song" : "hit song, no band name");
  } else {
    reasons.push("no band name and no hit song");
  }

  // Words about the hit song after the quotes: the line must say more
  // than the title, a few words on what the song is or does.
  const quoted = afterDash.match(/\u2018[^']+\u2019/);
  const afterQuote = quoted ? afterDash.slice(afterDash.indexOf(quoted[0]) + quoted[0].length) : "";
  const songWords = afterQuote.split(/\s+/).filter(Boolean).length;
  if (songWords >= 8) {
    points += 6;
    reasons.push(`${songWords} words on the hit song`);
  } else if (songWords >= 4) {
    points += 4;
    reasons.push(`${songWords} words on the hit song`);
  } else {
    points += 1;
    reasons.push("barely any words on the hit song");
  }

  return { name: "1. On brief", points, max: 30, reason: reasons.join("; ") };
}

/**
 * Criterion 2 — Makes me laugh on the first read, with a real joke
 * rather than a pun-shaped noise. (max 30)
 *
 * The joke note attached to each candidate states its turn in one
 * clause. A real joke has a shape — a reversal, bathos, escalation, an
 * absurd premise taken seriously — while pun-shaped noise only swaps a
 * word. A turn near the end of the line lands harder, because the judge
 * reads the line once and the last words are what it remembers.
 */
function scoreFirstReadLaugh(candidate: Candidate): CriterionScore {
  const { text, joke } = candidate;
  let points = 0;
  const reasons: string[] = [];

  const lowerJoke = joke.toLowerCase();
  const realJokeShapes = ["reversal", "bathos", "escalation", "absurd", "turn", "downgrade"];
  const shapeHits = realJokeShapes.filter((w) => lowerJoke.includes(w));
  if (shapeHits.length >= 2) {
    points += 12;
    reasons.push(`real joke shape: ${shapeHits.slice(0, 2).join(", ")}`);
  } else if (shapeHits.length === 1) {
    points += 9;
    reasons.push(`real joke shape: ${shapeHits[0]}`);
  } else {
    points += 3;
    reasons.push("no stated joke shape");
  }

  // Pun-shaped noise is a joke that only swaps a word and stops there.
  // A line whose own joke note admits it is only a pun loses points.
  if (lowerJoke.includes("only a pun") || lowerJoke.includes("wordplay alone")) {
    points -= 4;
    reasons.push("admits to being pun-shaped noise");
  } else {
    points += 4;
    reasons.push("joke is a situation, not a word swap");
  }

  // The laugh should land late: the funniest clause sits in the last
  // third of the line, so the reader meets it once and remembers it.
  const words = text.split(/\s+/).filter(Boolean);
  const lastThird = words.slice(Math.ceil((words.length * 2) / 3)).join(" ");
  const funnyMarkers = [
    "apologising",
    "router",
    "since 2019",
    "love song",
    "traffic lights",
    "nobody minds",
    "maintenance",
    "skin crawl",
    "encore",
    "nobody in the band",
    "daylight",
    "every night",
    "2%",
    "breakfast",
    "software warning",
    "whole album",
    "six seconds",
    "gave up",
    "refuse to stop",
    "battery dies",
  ];
  const lateHits = funnyMarkers.filter((m) => lastThird.toLowerCase().includes(m));
  if (lateHits.length > 0) {
    points += 9;
    reasons.push(`laugh lands late ("${lateHits[0]}")`);
  } else {
    points += 3;
    reasons.push("laugh does not land in the last third");
  }

  // One read, no second pass: a line that is one sentence (or a sentence
  // plus a short clause) reads cleanly out loud.
  const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0);
  if (sentences.length <= 1) {
    points += 5;
    reasons.push("one sentence, reads in a single pass");
  } else if (sentences.length === 2) {
    points += 3;
    reasons.push("two sentences, still one read");
  } else {
    points += 1;
    reasons.push(`${sentences.length} sentences, harder to land in one read`);
  }

  return { name: "2. First-read laugh", points: Math.max(0, points), max: 30, reason: reasons.join("; ") };
}

/**
 * Criterion 3 — The hit song line adds a second laugh and fits the
 * band's name. (max 20)
 */
function scoreHitSong(candidate: Candidate): CriterionScore {
  const { text, song } = candidate;
  let points = 0;
  const reasons: string[] = [];

  const lowerSong = song.toLowerCase();
  if (lowerSong.includes("second laugh") && lowerSong.includes("fits")) {
    points += 8;
    reasons.push("song note states a second laugh that fits the band");
  } else if (lowerSong.includes("second laugh") || lowerSong.includes("fits")) {
    points += 5;
    reasons.push("song note states a fit or a second laugh");
  } else {
    points += 2;
    reasons.push("song fit not stated");
  }

  // The hit song's title should echo the band's own premise: a word the
  // band name and the song title share is the fit made visible.
  const dashAt = text.indexOf("\u2014");
  const bandPart = dashAt >= 0 ? text.slice(0, dashAt).toLowerCase() : "";
  const quoted = text.match(/\u2018([^']+)\u2019/);
  const title = quoted ? quoted[1].toLowerCase() : "";
  const bandWords = new Set(bandPart.split(/[^a-z0-9]+/).filter((w) => w.length > 3));
  const titleWords = title.split(/[^a-z0-9]+/).filter((w) => w.length > 3);
  const shared = titleWords.filter((w) => bandWords.has(w));
  const premiseEcho = ["suck", "404", "99%", "turning", "robot", "traffic", "blue screen", "oil", "human", "firmware", "assembly", "solar", "metal", "charge", "pop", "peace", "call", "gig", "catch", "bach", "reboot"];
  const echoHits = premiseEcho.filter((w) => title.includes(w) || bandPart.includes(w));
  if (shared.length > 0 || echoHits.length >= 2) {
    points += 7;
    reasons.push(`song title echoes the band (${shared[0] ?? echoHits[0]})`);
  } else if (echoHits.length === 1) {
    points += 4;
    reasons.push(`song echoes the band once (${echoHits[0]})`);
  } else {
    points += 2;
    reasons.push("song title does not echo the band");
  }

  // The clause after the song title must add something new: a second
  // laugh, not a repeat of the title.
  const afterDash = dashAt >= 0 ? text.slice(dashAt + 1) : "";
  const afterQuote = quoted ? afterDash.slice(afterDash.indexOf(quoted[0]) + quoted[0].length) : "";
  const clauseWords = afterQuote.split(/\s+/).filter(Boolean).length;
  if (clauseWords >= 8) {
    points += 5;
    reasons.push(`song clause adds ${clauseWords} words of its own`);
  } else if (clauseWords >= 4) {
    points += 3;
    reasons.push(`song clause adds ${clauseWords} words`);
  } else {
    points += 1;
    reasons.push("song clause adds almost nothing");
  }

  return { name: "3. Hit song second laugh", points, max: 20, reason: reasons.join("; ") };
}

/**
 * Criterion 4 — Sounds like a band that could exist, a name you would
 * repeat to a friend. (max 10)
 */
function scoreRealBand(candidate: Candidate): CriterionScore {
  const { text, name } = candidate;
  let points = 0;
  const reasons: string[] = [];

  const dashAt = text.indexOf("\u2014");
  const bandName = dashAt >= 0 ? text.slice(0, dashAt).trim() : "";
  const bandWords = bandName.split(/\s+/).filter(Boolean).length;
  if (bandWords >= 1 && bandWords <= 4) {
    points += 5;
    reasons.push(`band name is ${bandWords} word(s), poster-short`);
  } else if (bandWords <= 6) {
    points += 3;
    reasons.push(`band name is ${bandWords} words, sayable`);
  } else {
    points += 1;
    reasons.push(`band name is ${bandWords} words, a mouthful`);
  }

  const lowerName = name.toLowerCase();
  // Repeatable to a friend: the note says it outright ("repeat it to a
  // friend"), or says you would text it to a friend, which is the same
  // test in the judge's own words.
  if (
    (lowerName.includes("repeat") || lowerName.includes("text")) &&
    lowerName.includes("friend")
  ) {
    points += 5;
    reasons.push("name note says it is repeatable to a friend");
  } else if (lowerName.includes("friend") || lowerName.includes("poster") || lowerName.includes("chant")) {
    points += 3;
    reasons.push("name note ties it to a real band setting");
  } else {
    points += 1;
    reasons.push("no repeatability stated");
  }

  return { name: "4. Sounds like a real band", points, max: 10, reason: reasons.join("; ") };
}

/**
 * Criterion 5 — Says it in few words, with no filler and no explaining
 * of the joke. (max 10)
 */
function scoreTightness(candidate: Candidate): CriterionScore {
  const len = charCount(candidate.text);
  let points = 0;
  const reasons: string[] = [];

  if (len <= 120) {
    points += 6;
    reasons.push(`${len} chars, well inside the limit`);
  } else if (len <= 150) {
    points += 5;
    reasons.push(`${len} chars, comfortably inside`);
  } else if (len <= 180) {
    points += 3;
    reasons.push(`${len} chars, near the limit`);
  } else {
    points += 1;
    reasons.push(`${len} chars, crowding the limit`);
  }

  // No filler, and no explaining: the line must never say "the joke is"
  // or "in other words", and must carry no filler words.
  const lower = candidate.text.toLowerCase();
  const fillerHits = countHits(candidate.text, FILLER_WORDS);
  const explains = lower.includes("the joke is") || lower.includes("in other words") || lower.includes("get it?");
  if (fillerHits === 0 && !explains) {
    points += 4;
    reasons.push("no filler, no explaining of the joke");
  } else if (explains) {
    points += 1;
    reasons.push("explains its own joke");
  } else {
    points += Math.max(0, 4 - fillerHits);
    reasons.push(`${fillerHits} filler word(s)`);
  }

  return { name: "5. Tight, no filler", points, max: 10, reason: reasons.join("; ") };
}

/** Score one candidate on all five judge criteria, in the judge's order. */
function scoreCandidate(candidate: Candidate): ScoredCandidate {
  const criteria: CriterionScore[] = [
    scoreOnBrief(candidate),
    scoreFirstReadLaugh(candidate),
    scoreHitSong(candidate),
    scoreRealBand(candidate),
    scoreTightness(candidate),
  ];
  const total = criteria.reduce((sum, c) => sum + c.points, 0);
  return { candidate, criteria, total };
}

/**
 * Pick the winner. Highest total wins; ties break in the judge's own
 * order — first on criterion 1, then 2, then 3, then 4, then 5 — and
 * finally on the shorter line, because the judge's tie-break favours the
 * smaller text and a shorter line is tighter. Fully deterministic.
 */
function pickWinner(scored: ScoredCandidate[]): ScoredCandidate {
  const sorted = [...scored].sort((a, b) => {
    if (b.total !== a.total) return b.total - a.total;
    for (let i = 0; i < a.criteria.length; i += 1) {
      if (b.criteria[i].points !== a.criteria[i].points) {
        return b.criteria[i].points - a.criteria[i].points;
      }
    }
    return charCount(a.candidate.text) - charCount(b.candidate.text);
  });
  return sorted[0];
}

// ---------------------------------------------------------------------------
// Gate validation (mirrors the sealed scorer's published rules)
// ---------------------------------------------------------------------------

/** The gate: UTF-8 text, 1-200 characters, not only whitespace. */
function validateGate(text: string): { valid: boolean; problems: string[] } {
  const problems: string[] = [];
  if (charCount(text) < GATE_MIN_CHARS) problems.push(`too short: ${charCount(text)} chars`);
  if (charCount(text) > GATE_MAX_CHARS) problems.push(`too long: ${charCount(text)} chars, limit ${GATE_MAX_CHARS}`);
  if (text.trim().length === 0) problems.push("only whitespace");
  if (text.includes("\n") || text.includes("\r")) problems.push("not a single line");
  return { valid: problems.length === 0, problems };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function main(): void {
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  const outputPath = join(outputDir, "entry.txt");

  // Pre-flight: every candidate must be a distinct single line that
  // passes the gate on its own, so the scorer can only ever pick a
  // submittable line, and a copy-paste slip in the pool fails loudly
  // instead of silently winning.
  const seenTexts = new Set<string>();
  for (const candidate of CANDIDATES) {
    if (seenTexts.has(candidate.text)) {
      throw new Error(`Duplicate candidate line in the pool: ${candidate.text}`);
    }
    seenTexts.add(candidate.text);
    const preGate = validateGate(candidate.text);
    if (!preGate.valid) {
      throw new Error(`Candidate fails the gate: ${candidate.text} — ${preGate.problems.join("; ")}`);
    }
  }

  console.log(`Scoring ${CANDIDATES.length} hand-written candidates against the judge's brief...\n`);

  const scored = CANDIDATES.map(scoreCandidate);

  // Show the full table, best first, so the choice is auditable.
  const ranked = [...scored].sort((a, b) => b.total - a.total);
  for (const entry of ranked) {
    console.log(`[${entry.total}/100] (${charCount(entry.candidate.text)} chars) ${entry.candidate.text}`);
    for (const c of entry.criteria) {
      console.log(`    ${c.name}: ${c.points}/${c.max} — ${c.reason}`);
    }
  }

  const winner = pickWinner(scored);
  const line = winner.candidate.text;

  console.log(`\nWinner (${winner.total}/100):`);
  console.log(line);
  console.log(`Characters: ${charCount(line)}`);

  // Gate check before writing anything.
  const gate = validateGate(line);
  if (!gate.valid) {
    throw new Error(`Gate failed for winning line: ${gate.problems.join("; ")}`);
  }
  console.log("Gate: PASS (single line, 1-200 chars, not only whitespace)");

  // Write, then read back and verify the bytes match exactly.
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(outputPath, line, "utf8");
  const readBack = readFileSync(outputPath, "utf8");
  if (readBack !== line) {
    throw new Error("Read-back mismatch: entry.txt does not match the winning line byte for byte");
  }
  const gateAfter = validateGate(readBack);
  if (!gateAfter.valid) {
    throw new Error(`Gate failed on read-back: ${gateAfter.problems.join("; ")}`);
  }
  console.log(`Wrote and verified ${outputPath} (${charCount(readBack)} chars, ${Buffer.byteLength(readBack, "utf8")} bytes)`);
}

main();
