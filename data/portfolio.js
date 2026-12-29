export const portfolioData = {
  person: {
    name: "Nathan Liu",
    handle: "@nafen",
    monogram: "NL",
    tagline:
      "Student in Toronto who runs, builds things for fun, and occasionally turns a school cafeteria into an eight-seat dining room.",
    school: "A.Y. Jackson Secondary School",
    location: "Toronto, Canada",
    timezone: "America/Toronto",
    email: "nathan.liu4@student.tdsb.on.ca",
    bioHeadline: "Making ventures, playful identities, and memorable bits.",
    bioParagraphs: [
      "I'm Nathan Liu, a student at A.Y. Jackson Secondary School in Toronto. This is my personal corner of the internet—not an agency pitch, just an index of what I'm building, running toward, and figuring out.",
      "Outside of class, I split my time between training on runs, working on early-stage companies like Pace and BoxStudio, volunteering at the Art Gallery of Ontario, and committing way too hard to funny ideas with friends."
    ],
    quickFacts: [
      { label: "Location", value: "Toronto, ON" },
      { label: "Studying", value: "A.Y. Jackson S.S." },
      { label: "Movement", value: "Running & Aquatics" },
      { label: "Ventures", value: "Pace · BoxStudio" }
    ]
  },

  profiles: [
    {
      id: "figma",
      label: "Figma",
      handle: "@nafen",
      note: "Design files, marks & experiments",
      url: "https://www.figma.com/@nafen"
    },
    {
      id: "instagram",
      label: "Instagram",
      handle: "@nafenisreallycool",
      note: "Snapshots, life & bits",
      url: "https://www.instagram.com/nafenisreallycool/"
    },
    {
      id: "duolingo",
      label: "Duolingo",
      handle: "@nafennnnn",
      note: "Daily language streaks",
      url: "https://www.duolingo.com/profile/nafennnnn"
    }
  ],

  works: [
    {
      id: "pace",
      index: "01",
      title: "Pace",
      category: "Venture · Brand",
      role: "CEO",
      year: "Present",
      accent: "#E83B1E",
      summary:
        "Active venture I lead as CEO—forward momentum and sharp geometry.",
      preview: {
        type: "wordmark",
        src: "assets/pace-wordmark-ink.png",
        alt: "Pace logo wordmark in ink",
        caption: "Identity Specimen · Pace"
      },
      chapters: [
        {
          id: "overview",
          label: "Overview",
          heading: "Built for forward motion.",
          body: "Pace is one of the companies I'm actively building right now, where I serve as CEO. Its visual identity pairs a cut-angle forward mark with clean neo-grotesk typography—designed to feel fast, grounded, and unmistakable at any scale.",
          highlights: [
            { label: "Role", value: "Chief Executive Officer" },
            { label: "Status", value: "Active Venture" },
            { label: "Palette", value: "Ink #151412 · Signal #E83B1E" }
          ]
        },
        {
          id: "identity",
          label: "Identity",
          heading: "A kinetic monogram.",
          body: "The Pace mark merges an angular P with an ascending track vector. It works equally well in stark monochrome ink on warm paper or reversed into high-visibility vermilion for bold brand touchpoints.",
          highlights: [
            { label: "Primary Mark", value: "Pace Ink Monogram" },
            { label: "Alternate", value: "Signal Vermilion Mark" },
            { label: "Direction", value: "Minimal · High-Contrast" }
          ]
        },
        {
          id: "notes",
          label: "Notes",
          heading: "More details coming soon.",
          body: "This dossier is structured to grow as Pace hits new milestones—product launches, build logs, and lessons learned will slot directly into these plates.",
          highlights: [
            { label: "Founded", value: "Toronto, ON" },
            { label: "Focus", value: "Product · Strategy · Brand" },
            { label: "Editable", value: "data/portfolio.js" }
          ]
        }
      ],
      plates: [
        {
          id: "pace-wordmark",
          kind: "specimen-logo",
          src: "assets/pace-wordmark-ink.png",
          alt: "Pace full wordmark",
          caption: "Plate 01 — Primary horizontal lockup in charcoal ink",
          surface: "paper"
        },
        {
          id: "pace-marks",
          kind: "dual-mark",
          leftSrc: "assets/pace-mark-ink.png",
          leftAlt: "Pace ink mark",
          leftLabel: "Mark · Ink",
          rightSrc: "assets/pace-mark-red.png",
          rightAlt: "Pace vermilion mark",
          rightLabel: "Mark · Signal",
          caption: "Plate 02 — Symbol studies in Ink (#151412) and Signal (#E83B1E)"
        },
        {
          id: "pace-poster",
          kind: "color-plate",
          src: "assets/pace-mark-red.png",
          alt: "Pace vermilion monogram on dark charcoal plate",
          caption: "Plate 03 — High-contrast reversed application",
          surface: "ink",
          tag: "PACE / IDENTITY SYSTEM"
        }
      ]
    },
    {
      id: "boxstudio",
      index: "02",
      title: "BoxStudio",
      category: "Venture · Studio",
      role: "Co-Founder",
      year: "Present",
      accent: "#1E3BFF",
      summary:
        "A creative company I co-founded—personified by Skip, our cobalt-blue running box mascot.",
      preview: {
        type: "mascot",
        src: "assets/skip-blue.png",
        alt: "Skip, the BoxStudio blue running box mascot",
        caption: "Mascot · Skip (Cobalt)"
      },
      chapters: [
        {
          id: "overview",
          label: "Overview",
          heading: "Playful craft, real momentum.",
          body: "BoxStudio is a company I co-founded to bring energetic, character-driven design and making together. Rather than taking ourselves too seriously, we anchored the brand around Skip—a friendly box caught permanently mid-stride.",
          highlights: [
            { label: "Role", value: "Co-Founder" },
            { label: "Mascot", value: "Skip" },
            { label: "Signature", value: "Cobalt Blue #1E3BFF" }
          ]
        },
        {
          id: "character",
          label: "Meet Skip",
          heading: "Designed to stay in motion.",
          body: "Skip strips character design down to its purest silhouette: a tilted rounded rectangle, two wide expressive eyes, and two legs mid-sprint. Crisp in solid ink SVG and electric in cobalt blue.",
          highlights: [
            { label: "Formats", value: "Vector SVG & Raster Marks" },
            { label: "Personality", value: "Curious · Kinetic · Bold" },
            { label: "Variants", value: "Skip Ink & Skip Blue" }
          ]
        },
        {
          id: "notes",
          label: "Notes",
          heading: "Studio archive in progress.",
          body: "As BoxStudio ships more projects and experiments, each release can live here as its own visual plate right beside Skip.",
          highlights: [
            { label: "Based in", value: "Toronto, ON" },
            { label: "Status", value: "Building & Iterating" },
            { label: "Editable", value: "data/portfolio.js" }
          ]
        }
      ],
      plates: [
        {
          id: "skip-cobalt",
          kind: "mascot-hero",
          src: "assets/skip-blue.png",
          alt: "Skip mascot in cobalt blue",
          caption: "Plate 01 — Skip in signature BoxStudio Cobalt (#1E3BFF)",
          surface: "paper"
        },
        {
          id: "skip-ink",
          kind: "mascot-hero",
          src: "assets/skip-ink.png",
          alt: "Skip mascot in ink black SVG",
          caption: "Plate 02 — Monochrome ink stamp (Skip Ink)",
          surface: "stone"
        },
        {
          id: "skip-pair",
          kind: "dual-mark",
          leftSrc: "assets/skip-ink.png",
          leftAlt: "Skip ink vector",
          leftLabel: "Skip · Ink",
          rightSrc: "assets/skip-blue.png",
          rightAlt: "Skip cobalt",
          rightLabel: "Skip · Cobalt",
          caption: "Plate 03 — Side-by-side silhouette & color contrast"
        }
      ]
    },
    {
      id: "three-course-meal",
      index: "03",
      title: "Three-Course School Meal",
      category: "For the Bit · Pop-Up",
      role: "Host & Organizer",
      year: "2026",
      accent: "#2F4F3E",
      summary:
        "An eight-seat, three-course dinner hosted right in the school cafeteria.",
      preview: {
        type: "photo",
        src: "assets/cafeteria-feast.png",
        alt: "Three-course meal set up across a school cafeteria table for eight people",
        caption: "Table for Eight · School Cafeteria"
      },
      chapters: [
        {
          id: "overview",
          label: "Overview",
          heading: "Fine dining, lunch period edition.",
          body: "I organized and set up an actual three-course meal for myself and seven other people right at school—complete with white ceramic dinner plates, stemmed glasses, stainless cutlery, and zero irony.",
          highlights: [
            { label: "Guests", value: "8 Seated (Me + 7 Friends)" },
            { label: "Courses", value: "3 Full Courses" },
            { label: "Motivation", value: "100% For the Bit" }
          ]
        },
        {
          id: "menu",
          label: "The Menu",
          heading: "Every course accounted for.",
          body: "Service opened with dressed garden salad and sparkling water poured into stemmed glasses, moved into rotisserie chicken with table-side tortilla chips and salsa on a metal tray, and closed with a boxed orchard apple pie.",
          highlights: [
            { label: "First", value: "Garden Salad w/ Dressing" },
            { label: "Main", value: "Rotisserie Chicken & Chips + Salsa" },
            { label: "Dessert", value: "Warm Orchard Apple Pie" }
          ]
        },
        {
          id: "takeaway",
          label: "Why It Matters",
          heading: "Commit to ridiculous ideas.",
          body: "Hauling glassware, plates, and three courses into a school lunchroom takes real logistics—and it turned an ordinary weekday lunch into a story everyone at the table still laughs about.",
          highlights: [
            { label: "Venue", value: "A.Y. Jackson Cafeteria" },
            { label: "Tableware", value: "Porcelain Plates & Stemware" },
            { label: "Review", value: "Pretty Funny" }
          ]
        }
      ],
      plates: [
        {
          id: "cafeteria-photo",
          kind: "photo",
          src: "assets/cafeteria-feast.png",
          alt: "Long wooden cafeteria table laid out with white ceramic plates, wine glasses, salad, rotisserie chicken, tortilla chips with salsa, and apple pie",
          caption: "Plate 01 — Full table service for eight during lunch"
        },
        {
          id: "tasting-menu",
          kind: "menu-card",
          caption: "Plate 02 — Archival tasting menu from the cafeteria pop-up",
          menu: {
            kicker: "A.Y. JACKSON CAFETERIA · TABLE FOR EIGHT",
            title: "Lunch Period Tasting Menu",
            courses: [
              {
                num: "I",
                name: "Garden Greens",
                desc: "Crisp bagged salad plated to order with table-side dressing."
              },
              {
                num: "II",
                name: "Rotisserie & Tray Service",
                desc: "Twin golden rotisserie chickens accompanied by stainless-tray tortilla chips & salsa."
              },
              {
                num: "III",
                name: "Orchard Apple Pie",
                desc: "1.1 kg baked apple pie presented straight from the Fresh Market box."
              }
            ],
            pairing: "Paired with chilled sparkling water served in genuine stemware."
          }
        }
      ]
    }
  ],

  experience: [
    {
      role: "CEO",
      org: "Pace",
      period: "Present",
      location: "Toronto, ON",
      detail: "Leading vision, identity, and early product execution."
    },
    {
      role: "Co-Founder",
      org: "BoxStudio",
      period: "Present",
      location: "Toronto, ON",
      detail: "Co-building a character-led creative studio and brand lab."
    },
    {
      role: "Summer Camp Volunteer",
      org: "Art Gallery of Ontario (AGO)",
      period: "2026",
      location: "Toronto, ON",
      detail: "Supported youth art camp programming and hands-on studio sessions."
    },
    {
      role: "Student",
      org: "A.Y. Jackson Secondary School",
      period: "Current",
      location: "Toronto, ON",
      detail: "Full-time high school student, runner, and occasional cafeteria restaurateur."
    }
  ],

  certifications: [
    {
      code: "NL",
      title: "National Lifeguard",
      issuer: "Lifesaving Society Canada",
      detail: "Certified in active surveillance, water rescue, and emergency response."
    },
    {
      code: "SFA",
      title: "Standard First Aid",
      issuer: "Certified",
      detail: "Comprehensive training for medical and trauma emergency situations."
    },
    {
      code: "EFA",
      title: "Emergency First Aid",
      issuer: "Certified",
      detail: "Rapid life-saving care and scene stabilization fundamentals."
    },
    {
      code: "CPR",
      title: "CPR Certified",
      issuer: "Certified",
      detail: "Cardiopulmonary resuscitation and AED response readiness."
    }
  ],

  toolsAndLife: {
    interests: [
      {
        title: "Running",
        note: "Clearing my head, chasing consistency, and enjoying the rhythm of miles around Toronto."
      },
      {
        title: "Creating Things",
        note: "From logos and playful mascots to startups and absurd lunchroom productions."
      }
    ],
    tools: [
      { name: "Figma", group: "Design", status: "Daily driver" },
      { name: "Brand Systems", group: "Craft", status: "Logos & marks" },
      { name: "Prototyping", group: "Making", status: "Web & ideas" },
      { name: "More tools soon", group: "Stack", status: "Ready to update" }
    ]
  }
};
