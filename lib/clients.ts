import type { ButtonMove, ClientId, GameMode } from './types';

export const DAYS = 10;
export const SCOPE_MAX = 100;
export const DAILY_COST = 28;
export const START_CASH = 110;
export const START_SCOPE = 12;
export const FREE_TEXT_MAX = 400;
export const INVOICE_DUE_NIGHTS = 2;
export const NEXTWEEK_PAY_PATIENCE = 40;

export const CLIENT_ORDER: ClientId[] = ['logo', 'nextweek', 'quickcall'];

export interface RequestKind {
  id: string;
  brief: string;
  fee: number;
  scopeCost: number;
  /** Hardcoded fallback lines, already written in the client's voice. */
  script: string[];
}

export interface ClientConfig {
  id: ClientId;
  name: string;
  shortName: string;
  role: string;
  tagline: string;
  blurb: string;
  payLine: string;
  color: string;
  colorInk: string;
  colorSoft: string;
  payMode: 'instant' | 'invoice';
  startPatience: number;
  acceptPatience: number;
  pushback: { scope: number; patience: number };
  quote: {
    amount: (req: RequestKind) => number;
    acceptChance: number;
    success: { patience: number; scope: number };
    reject: { patience: number; scope: number };
  };
  ghost: {
    quietChance: number;
    nagChance: number;
    worseChance: number;
    quietScope: number;
    nag: { patience: number; scope: number };
    worse: { patience: number; scope: number };
  };
  /** Cash clawed back when this client walks out (capped at what they've actually paid). */
  exitClawback: number;
  /** Max cash a free-text "quote" verdict can win from this client. */
  freeQuoteCap: number;
  /** Used in the AI system prompt. */
  voice: string;
  ghostQuietText: string;
}

export const CLIENTS: Record<ClientId, ClientConfig> = {
  logo: {
    id: 'logo',
    name: 'Mr. Logo',
    shortName: 'Logo',
    role: 'Founder, LogoCo',
    tagline: 'Wants the logo bigger. Every time.',
    blurb: 'Cheap, cheerful and endless. Every request is a "tiny tweak".',
    payLine: 'Pays little, pays instantly',
    color: '#2F6BFF',
    colorInk: '#173E9E',
    colorSoft: '#E3ECFF',
    payMode: 'instant',
    startPatience: 55,
    acceptPatience: 5,
    pushback: { scope: -6, patience: -11 },
    quote: {
      amount: () => 8,
      acceptChance: 0.35,
      success: { patience: -4, scope: -5 },
      reject: { patience: -14, scope: -2 },
    },
    ghost: {
      quietChance: 0.4,
      nagChance: 0.4,
      worseChance: 0.2,
      quietScope: -3,
      nag: { patience: -9, scope: 2 },
      worse: { patience: -17, scope: 6 },
    },
    exitClawback: 10,
    freeQuoteCap: 10,
    voice: `Mr. Logo (id: logo) — founder of LogoCo. Cheap, cheerful, relentless. Wants the logo bigger, every time, and genuinely believes it is a tiny favour. Short, excitable sentences with exclamation marks; calls big jobs "a quick tweak" or "a tiny thing". Haggles without shame, is never truly angry, and bounces back instantly. Signature phrases: "Quick one!", "Can we make the logo bigger?", "Just make it pop."`,
    ghostQuietText:
      'You left Mr. Logo on read. He got distracted by a billboard with a very big logo on it. Quiet day.',
  },
  nextweek: {
    id: 'nextweek',
    name: 'Mrs. Next-Week',
    shortName: 'Next-Week',
    role: 'Founder, Maison Lumière',
    tagline: 'Will pay you next week. Promise.',
    blurb: 'Lovely, loaded and always "just adding one little thing". Pays well — eventually.',
    payLine: 'Pays well, two nights late',
    color: '#B23A7E',
    colorInk: '#7A2357',
    colorSoft: '#FBE5F1',
    payMode: 'invoice',
    startPatience: 50,
    acceptPatience: 6,
    pushback: { scope: -6, patience: -12 },
    quote: {
      amount: (req) => Math.max(20, Math.round(req.fee * 0.55)),
      acceptChance: 0.72,
      success: { patience: -3, scope: -5 },
      reject: { patience: -18, scope: -2 },
    },
    ghost: {
      quietChance: 0.42,
      nagChance: 0.38,
      worseChance: 0.2,
      quietScope: -3,
      nag: { patience: -10, scope: 2 },
      worse: { patience: -18, scope: 5 },
    },
    exitClawback: 0,
    freeQuoteCap: 40,
    voice: `Mrs. Next-Week (id: nextweek) — wealthy, polished, charmingly evasive owner of a boutique candle brand. Calls the developer "sweetie" or "darling". Lovely to talk to, forever adding work, and always pays "next week, I promise". When reminded about money she deflects, changes the subject to more work, or acts gently wounded. She never shouts; disappointment is her weapon, and when she is unhappy she stalls payment. Signature phrases: "Next week, sweetie.", "It's just a little something.", "You're a treasure."`,
    ghostQuietText:
      "You left Mrs. Next-Week on read. She's at brunch and hasn't noticed. Quiet day.",
  },
  quickcall: {
    id: 'quickcall',
    name: 'Mr. Quick Call',
    shortName: 'Quick Call',
    role: 'Founder, Syncly',
    tagline: 'Got five minutes? It eats the afternoon.',
    blurb: 'Headset on, calendar open. Every "quick sync" swallows a whole afternoon.',
    payLine: 'Pays for that "5-minute" call',
    color: '#0E9D8A',
    colorInk: '#0A6A5E',
    colorSoft: '#DBF5F0',
    payMode: 'instant',
    startPatience: 50,
    acceptPatience: 6,
    pushback: { scope: -8, patience: -17 },
    quote: {
      amount: () => 20,
      acceptChance: 0.5,
      success: { patience: -4, scope: -5 },
      reject: { patience: -18, scope: -2 },
    },
    ghost: {
      quietChance: 0.25,
      nagChance: 0.4,
      worseChance: 0.35,
      quietScope: -3,
      nag: { patience: -10, scope: 3 },
      worse: { patience: -18, scope: 7 },
    },
    exitClawback: 20,
    freeQuoteCap: 22,
    voice: `Mr. Quick Call (id: quickcall) — enthusiastic startup founder with a headset and no sense of time. Every request is "literally five minutes" and somehow eats an afternoon. Talks in urgent bursts using meeting jargon: "sync", "align", "circle back", "quick huddle", "blocked out". Gets puppyishly hurt when pushed back, lays on the charm when he wants something, and schedules over everything. Signature phrases: "Got five minutes?", "Super quick, I swear.", "It's literally just a quick call!"`,
    ghostQuietText:
      "You left Mr. Quick Call on read. He's on another call and forgot he called you. Quiet day.",
  },
};

export const REQUEST_KINDS: Record<ClientId, RequestKind[]> = {
  logo: [
    {
      id: 'bigger',
      brief: 'He wants the homepage logo at least twice as big, right in the middle of the hero.',
      fee: 12,
      scopeCost: 8,
      script: [
        "Quick one! The logo on the homepage needs to be BIGGER. Like, twice as big. Can you do that today?",
        "Hey hey! Just looked at the site — the logo's a bit small, no? Make it huge. Two minutes for you!",
      ],
    },
    {
      id: 'pop',
      brief: "He thinks the logo doesn't 'pop' enough and wants a drop shadow, a glow and a gold gradient.",
      fee: 12,
      scopeCost: 9,
      script: [
        "The logo's good, but it doesn't POP, you know? Add a shadow, a glow, maybe a gold gradient. Tiny tweak!",
        "Quick design thing! Can we make the logo pop more? My nephew says gold gradients pop. Let's do that.",
      ],
    },
    {
      id: 'everywhere',
      brief: 'He wants the logo in the header, the footer, the favicon and watermarked on every image.',
      fee: 14,
      scopeCost: 10,
      script: [
        "Small one: put the logo in the header, the footer, the little tab icon, and on top of all the photos. Everywhere!",
        "People keep scrolling past the logo! Let's put it in every corner of every page. And the photos. Watermark style.",
      ],
    },
    {
      id: 'font',
      brief: "He wants the logo wordmark in a different font because his cousin said the current one looks 'too corporate'.",
      fee: 10,
      scopeCost: 7,
      script: [
        "My cousin says the logo font looks too corporate. Can you swap it for something more... logo-y? By Friday?",
        "Tiny thing! Change the font in the logo. Not sure which one — you pick, you're the expert. Just make it pop.",
      ],
    },
    {
      id: 'redblue',
      brief: "He wants the logo colours changed to red and blue because 'it tested well with my nephew'.",
      fee: 11,
      scopeCost: 8,
      script: [
        "Market research says red and blue! My nephew tested it. Change the whole logo to red and blue, please!",
        "The logo colours are a bit... meh? Let's do red and blue. Bold! My nephew's got a great eye for this.",
      ],
    },
    {
      id: 'second',
      brief: "He wants a second logo for a new sub-brand called 'LogoCo Vintage', delivered today.",
      fee: 15,
      scopeCost: 10,
      script: [
        "Big day for us! I'm launching LogoCo Vintage, so we need a whole second logo. Same vibe, but vintage. By 6?",
        "Quick brainstorm — what if LogoCo had a sister brand? LogoCo Vintage! Could you design the logo today?",
      ],
    },
    {
      id: 'animate',
      brief: 'He wants the logo to spin when the page loads. Just a little spin. Maybe twice.',
      fee: 13,
      scopeCost: 9,
      script: [
        "Wouldn't the logo look amazing spinning when someone opens the site? Just a little spin. Maybe twice. Quick one!",
        "Hey! Can we make the logo spin? Not in a dizzy way, in a fun way. My nephew loves spinning logos.",
      ],
    },
    {
      id: 'icon',
      brief: 'He wants the logo turned into a mobile app icon and a matching PowerPoint template by tonight.',
      fee: 14,
      scopeCost: 9,
      script: [
        "We're going mobile! Turn the logo into an app icon, plus a PowerPoint template for my pitch. Tonight's fine, yeah?",
        "Tiny favour: app icon, letterhead, and a PowerPoint theme, all from the logo. Shouldn't take you more than an hour!",
      ],
    },
    {
      id: 'biggeragain',
      brief: 'He looked at the latest mockup and still thinks the logo could be bigger.',
      fee: 12,
      scopeCost: 8,
      script: [
        "So I looked at the new version. Love it. But I think the logo could still be a little bigger? Just a nudge!",
        "The mockup's great! Only note: bigger logo. I know we already did that, but this time it needs to be BIG.",
      ],
    },
    {
      id: 'sticker',
      brief: "He wants the logo on a QR-code flyer for his nephew's birthday, print-ready by 5.",
      fee: 11,
      scopeCost: 7,
      script: [
        "Not even work-work: a little flyer for my nephew's birthday, with a QR code and the logo really big. Print-ready by 5?",
        "Quick personal one! Can you throw together a flyer for my nephew's birthday? Logo up top, huge. You're a lifesaver!",
      ],
    },
  ],
  nextweek: [
    {
      id: 'showcase',
      brief:
        "She wants a full new 'Our Story' page with photos, a timeline and 'a little sparkle' before her investors' brunch.",
      fee: 55,
      scopeCost: 10,
      script: [
        "Sweetie, I have the loveliest idea for an 'Our Story' page — photos, a timeline, a little sparkle. I need it before brunch with the investors.",
        'Darling, my investors are coming for brunch and the website simply must tell my story properly. A new page, with sparkle. Thank you, sweetie.',
      ],
    },
    {
      id: 'booking',
      brief: "She wants an online booking system added to her site, 'just like Calendly, but ours'.",
      fee: 60,
      scopeCost: 12,
      script: [
        "I'd like a booking system on the website, sweetie — just like that Calendly thing, but ours. I'll send the money next week, as always.",
        'Darling, my clients keep calling to book appointments. Add one of those online calendars to the site, would you? Nothing fancy.',
      ],
    },
    {
      id: 'rewrite',
      brief: "She wants all the website copy rewritten 'in a posher voice' because she's confirmed the vision.",
      fee: 45,
      scopeCost: 9,
      script: [
        "The words on the website are a bit plain, sweetie. Rewrite everything in a posher voice — I'll know it when I read it. Next week's fine for payment.",
        "I've confirmed the vision, darling: the whole site needs to sound more expensive. Could you go through all of it? It's just words.",
      ],
    },
    {
      id: 'newsletter',
      brief:
        "She wants a newsletter sign-up pop-up, a logo animation and matching business cards, 'nothing major'.",
      fee: 50,
      scopeCost: 10,
      script: [
        "Just a few little things, sweetie: a sign-up pop-up, a pretty animation for the logo, and matching business cards. Nothing major, I promise.",
        'I do need people to get my newsletter, darling. A pop-up when they visit, a little logo animation, and maybe my card redesigned too?',
      ],
    },
    {
      id: 'store',
      brief: 'She wants a small online shop for her candles added to the site by the weekend.',
      fee: 65,
      scopeCost: 12,
      script: [
        "My candles are selling themselves, sweetie! I'll need a small shop on the website — products, payment, the lot — by the weekend. Invoice me, next week.",
        "Darling, the candle line is going online. Put a little shop on the site for me, would you? I'll pay you next week, with a lovely bonus.",
      ],
    },
    {
      id: 'photos',
      brief: "She wants the whole site redone around her new holiday photos — 'it's really just a swap'.",
      fee: 50,
      scopeCost: 10,
      script: [
        "The holiday photos are back, sweetie, and they're gorgeous! Could you redo the whole site around them? It's really just a swap.",
        "Darling, I need the website to feel like my holiday photos. Bigger images, new layout, a little glow. I'll pay you next week, as usual.",
      ],
    },
    {
      id: 'reels',
      brief:
        "She wants the homepage to 'feel like Instagram' with auto-playing reels, a floating chat button and gold trim.",
      fee: 48,
      scopeCost: 9,
      script: [
        'I want the homepage to feel like Instagram, sweetie — moving pictures, gold trim, a little chat button. Can you do that? Lovely.',
        "My decorator says my site isn't 'social' enough, darling. Reels that play on their own, a floating chat thing — like the young brands have.",
      ],
    },
    {
      id: 'clone',
      brief:
        "She wants the site to look like a luxury hotel website she saw — 'the same, but completely different'.",
      fee: 52,
      scopeCost: 10,
      script: [
        'I saw the most marvellous hotel website, sweetie. I want ours to look just like that — the same, but completely different.',
        "Darling, make the website feel like that five-star hotel I saw. Their fonts, their photos, their charm — only ours. I'll pay you next week.",
      ],
    },
    {
      id: 'speed',
      brief: "She got a newsletter saying her site is slow. She wants it 'fixed by lunch' and done properly.",
      fee: 58,
      scopeCost: 11,
      script: [
        'Someone sent me one of those newsletters saying my website is slow, sweetie. Fix it by lunch, would you? Properly, now.',
        "A man on the phone said my site takes too long to open, darling. I'm sure it's nothing, but make it fast, and make it lovely.",
      ],
    },
    {
      id: 'menu',
      brief:
        'She wants an interactive menu for her dinner party on Saturday on the website, with seating preferences.',
      fee: 44,
      scopeCost: 9,
      script: [
        "I'm hosting a little dinner party on Saturday, sweetie. Put the menu on the website, and let guests pick their seats. Just a little something.",
        "Darling, the table plan for my dinner party is a mess. Could the website handle the menu and seating? I'll pay you next week, naturally.",
      ],
    },
  ],
  quickcall: [
    {
      id: 'sync5',
      brief:
        "He wants a '5-minute call' to walk through the new homepage; he has a hard stop at 45 minutes.",
      fee: 26,
      scopeCost: 16,
      script: [
        "Hey! Got 5 minutes to walk through the new homepage? Literally super quick, I've got a hard stop at 45 minutes.",
        "Quick sync? Just 5 minutes to look at the homepage together. I've blocked a whole hour so we don't rush.",
      ],
    },
    {
      id: 'screen',
      brief: "He wants to 'just share screens for a sec' to look at the contact form together.",
      fee: 24,
      scopeCost: 15,
      script: [
        "Can we just share screens for a sec? It's really faster if we look at the contact form together. Like a minute!",
        "Got a second? I'm on the contact form and I think I see something. Let's jump on a quick screen share — five minutes, max!",
      ],
    },
    {
      id: 'huddle',
      brief: "He's booked a 'quick huddle' with his ops lead and wants you on it to answer any questions.",
      fee: 28,
      scopeCost: 18,
      script: [
        "Setting up a quick huddle with my ops lead so you can answer any questions. It's mostly just listening. Fifteen minutes, tops!",
        "Quick one — I'm hopping on a huddle with ops and they've got questions. Need you there! It's literally just a quick chat.",
      ],
    },
    {
      id: 'brainstorm',
      brief:
        "He wants a 'quick brainstorm' about the colour of the submit button; he's blocked out three hours.",
      fee: 25,
      scopeCost: 17,
      script: [
        "Brainstorm sesh! We're deciding on the colour of the submit button and I want your brain in the room. I've blocked three hours.",
        "Quick creative thing — let's brainstorm the submit button colour? I've got a whiteboard and snacks ready. Should be super quick.",
      ],
    },
    {
      id: 'standup',
      brief:
        "He wants you to join his team's daily stand-up 'going forward', first one today at 8 a.m.",
      fee: 22,
      scopeCost: 15,
      script: [
        "Team culture thing — could you join our daily stand-up going forward? It's at 8 a.m., first one's today. Literally 5 minutes a day!",
        "I keep forgetting to tell you things, so I added you to our stand-up! Every morning, 8 am sharp. Quickest meeting of the day, promise.",
      ],
    },
    {
      id: 'review',
      brief:
        "He wants a 'quick review call' before sending your work to his partner, who has 'a few thoughts'.",
      fee: 28,
      scopeCost: 18,
      script: [
        "Before I send this to my partner, let's do a quick review call. He's got a few thoughts, but honestly it's mostly you nodding. Ten minutes?",
        "Quick alignment! My partner wants to see the design together with us. Let's jump on a call so he can share his notes live.",
      ],
    },
    {
      id: 'coffee',
      brief:
        "He wants to 'grab a quick coffee to align' on the project scope; he says the first hour is on him.",
      fee: 24,
      scopeCost: 16,
      script: [
        "Grab a quick coffee to align on scope? It's on me! Should just be an hour, maybe a bit more if we get into the roadmap.",
        "Feel like we keep emailing! Let's grab a coffee and hash out the whole roadmap. First hour's on me, I promise.",
      ],
    },
    {
      id: 'training',
      brief:
        "He wants a short screen-share to teach his intern how to update the site — 'should take all afternoon, tops'.",
      fee: 27,
      scopeCost: 19,
      script: [
        "Quick favour! Can you show my intern how to update the site? Screen share, super casual. Should take all afternoon, tops.",
        'New intern starts today! Mind hopping on a screen share to walk them through everything? Nothing heavy, just the whole site.',
      ],
    },
    {
      id: 'urgent',
      brief: "He needs a 'five-minute emergency call' about tomorrow's launch, tonight at nine.",
      fee: 30,
      scopeCost: 20,
      script: [
        "EMERGENCY five-minute call about tomorrow's launch? Tonight at nine works best. I know it's late, it's literally just 5 minutes!",
        "Quick emergency! Launch is tomorrow and I'm panicking. Call me at 9pm? It'll be five minutes, maybe half an hour if I panic more.",
      ],
    },
    {
      id: 'demo',
      brief:
        "He wants you on a call while he demos the site live to his investors 'just in case'.",
      fee: 29,
      scopeCost: 18,
      script: [
        "Demoing the site to investors in an hour! Need you on the call just in case. You won't have to talk — probably. Ten minutes!",
        "Investor demo today! Can you be on the line in case they ask anything technical? It's mostly me talking, it'll only eat your morning.",
      ],
    },
  ],
};

export type ReactionKey =
  | 'accept'
  | 'pushback'
  | 'quote_win'
  | 'quote_lose'
  | 'ghost_nag'
  | 'ghost_worse'
  | 'charm'
  | 'delay'
  | 'rude'
  | 'off_topic'
  | 'leave';

export const REACTIONS: Record<ClientId, Record<ReactionKey, string[]>> = {
  logo: {
    accept: [
      "YES! You're a legend. Actually — could it be 20% bigger than that?",
      'Perfect! Love it. Quick thought: what if it was bigger?',
    ],
    pushback: [
      "Oh. Okay. I mean, it's just a logo... but fine, I'll live.",
      "Fair enough. I'll just tell the logo to grow from within.",
    ],
    quote_win: [
      "Ugh, fine, here's your money. Now you HAVE to make it big.",
      'Extra? For a logo? ...Okay, paid. But it better pop.',
    ],
    quote_lose: [
      "Pay extra? For a logo?! My nephew does logos on his laptop for free.",
      'A quote? Wow. I thought we were friends here.',
    ],
    ghost_nag: [
      "Hello?? Did you see my last three messages? The logo isn't going to enlarge itself!",
      "Hellooo? Just checking you're alive. And that you got my logo notes.",
    ],
    ghost_worse: [
      "Right, I panicked and made the logo bigger myself. In WordArt. It's kind of a lot. I'll send it over.",
      "I told everyone at the chamber of commerce you ghosted me. Also, I'm forwarding your number to my cousin.",
    ],
    charm: [
      "Ha! You always know what to say. Fine — but maybe 10% bigger? That's just a normal amount of bigger.",
      "You're the best, you know that? Okay, I trust your logo judgement. For now.",
    ],
    delay: [
      "No worries! I'll just wait here by my inbox. Refreshing every few minutes.",
      "All good, take your time! I'll be at my desk. With the logo. Waiting.",
    ],
    rude: [
      "...wow. I'm just asking for a bigger logo. I'm going to go sit in my car for a bit.",
      "Okay, that was mean. My nephew doesn't talk to me like that.",
    ],
    off_topic: [
      'Huh? Not sure what that means. Anyway — the logo. Bigger. Can we?',
      'Was that a test? I only understand logo talk, sorry.',
    ],
    leave: [
      "Fine! I'll take my logo elsewhere. My nephew has PowerPoint AND a laptop.",
      "You know what? LogoCo is walking. And I'm stopping my last cheque on the way out. If I can figure out how.",
    ],
  },
  nextweek: {
    accept: [
      "Wonderful, darling. You're a treasure. We'll sort out the money next week, as always.",
      'How lovely. I knew I could count on you, sweetie. Payment next week — I promise on my pearls.',
    ],
    pushback: [
      "Oh, sweetie. I didn't realise you were so... stretched. I'll remember that when your invoice comes up.",
      "How disappointing. I do hate hearing the word 'scope', darling. It sounds so... invoice-y.",
    ],
    quote_win: [
      "Of course, sweetie — a little extra is no trouble at all. I'll send the quote over now, and the rest next week, obviously.",
      "But of course, darling. Good work should be paid for. Here's the extra — the rest next week, as discussed.",
    ],
    quote_lose: [
      "A quote? For a tiny favour? How transactional. Let's discuss it next week, when I'm less disappointed.",
      "Sweetie, I don't pay extras. I pay next week. There's a difference.",
    ],
    ghost_nag: [
      "Sweetie? Hello? Did your internet go down? I do hope everything is alright with my website.",
      "Darling, you've gone very quiet. I'll assume you're busy making my website lovely.",
    ],
    ghost_worse: [
      "I rang your office and a very confused man answered. I've decided to hold all payments until you learn some manners.",
      "Ignoring me, sweetie? How brave. I'll be telling everyone at brunch how my little developer disappeared.",
    ],
    charm: [
      "Oh, you sweet talker. This is why I keep you, darling. Fine — I'll settle a little something and we'll talk next week.",
      "Ha! You're too charming, sweetie. Alright, you win this round. I'll have a look at that invoice.",
    ],
    delay: [
      "Take your time, darling. Next week is my favourite time anyway.",
      "Of course, sweetie. I'll just be here, with my candles, waiting.",
    ],
    rude: [
      'How dare you. I have never been spoken to like that by a vendor. My decorator is hearing about this.',
      "Well. I was going to pay you next week. Now I'm going to pay you... later.",
    ],
    off_topic: [
      "I'm not sure what that has to do with my website, sweetie, but I'll pretend I understood.",
      "Darling, you're speaking in riddles. Let's talk about my website, shall we?",
    ],
    leave: [
      "I think we've taken this as far as it can go, sweetie. My decorator's nephew does websites by the pool. And do keep the invoice — as a souvenir.",
      "This isn't working, darling. I'll find someone who understands me. Don't bother chasing the invoice — consider it a parting gift.",
    ],
  },
  quickcall: {
    accept: [
      "Amazing! You're the best. This one's literally five minutes, I swear. Okay, maybe fifteen.",
      "You're a lifesaver!! I'll send the invite now. It's just a quick one, super casual, bring your whole afternoon.",
    ],
    pushback: [
      "Oh — sure, sure, no worries. It's just that we're kind of blocked and I kind of already told everyone you'd jump on. But no pressure!",
      "Totally get it! I'll just move it to the one slot I have free. Which is the whole afternoon. But no stress!",
    ],
    quote_win: [
      'Yeah, yeah, invoice me, whatever — just keep the slot open. Actually, can we make it an hour?',
      "Done, paid! You're amazing. Can we start now and go till six?",
    ],
    quote_lose: [
      "Wait — you're charging for a five-minute call? I thought we were partners here.",
      "A fee? For a quick sync? That's not really the energy we're going for, honestly.",
    ],
    ghost_nag: [
      "Hey! Did you get my calendar invite? I sent three. One's for tomorrow at 7am.",
      "Heyy, you there? Just checking you saw the invite — it's recurring, by the way!",
    ],
    ghost_worse: [
      "So I panicked and booked the whole team into a call with your number. It's on your calendar. It's four hours long. Sorry!!",
      "You weren't answering, so I marked you as 'confirmed' on the all-hands. It's three hours with Q&A.",
    ],
    charm: [
      "Ha! Okay, okay — I'll take the call off the calendar. You win this round. But I'm booking a coffee, and you can't say no to coffee.",
      "You're a genius, you know that? Fine, I'll summarise it in an email. A short one. Probably.",
    ],
    delay: [
      "No problem! I'll just ping you again in five minutes. And then every five minutes.",
      "All good! I'll circle back at the top of the hour. And bottom of the hour. And lunch.",
    ],
    rude: [
      "Whoa. Okay. I'm literally just trying to align here. I'm putting this in the retro notes.",
      "Ouch. I'm going to need a minute. And maybe a quick call to talk about how that made me feel.",
    ],
    off_topic: [
      'Haha, random! Sorry, I missed that — I was checking my calendar. So, about that quick call...',
      "Love the energy! Not sure what it means, but I'm putting a pin in it. Quick call though — when are you free?",
    ],
    leave: [
      "Okay, I can take a hint. I'll find someone who's actually excited to hop on a call. We're done!",
      "Honestly? The energy's off. We're moving to my co-founder's cousin's agency. They LOVE calls.",
    ],
  },
};

export const BUTTON_LABELS: Record<ButtonMove, string> = {
  accept: 'Accept',
  pushback: 'Push back',
  quote: 'Quote extra',
  ghost: 'Ghost',
};

export const BUTTON_HINTS: Record<ButtonMove, string> = {
  accept: 'Scope ↑ · Mood ↑',
  pushback: 'Scope ↓ · Mood ↓',
  quote: 'Cash? · Mood ↓',
  ghost: 'Gamble',
};

export function getClient(id: ClientId): ClientConfig {
  return CLIENTS[id];
}

export function getRequestKinds(clientId: ClientId): RequestKind[] {
  return REQUEST_KINDS[clientId];
}

export function getKind(clientId: ClientId, kindId: string): RequestKind {
  const pool = REQUEST_KINDS[clientId];
  return pool.find((k) => k.id === kindId) ?? pool[0];
}

export function quoteAmountFor(clientId: ClientId, req: RequestKind): number {
  return Math.max(1, Math.round(CLIENTS[clientId].quote.amount(req)));
}

export function modeLabel(mode: GameMode): string {
  return mode === 'daily' ? 'Daily Client' : 'Random Run';
}
