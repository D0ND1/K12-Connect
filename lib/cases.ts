export type LockState = "open" | "watch" | "clear";

export type QueueStatus = "unnamed" | "confirm" | "transition" | "closed" | "simulated";

export type Source = {
  label: string;
  href?: string;
  detail: string;
};

export type Lock = {
  state: LockState;
  title: string;
  body: string;
};

export type Desk = {
  who: string;
  seat: string;
  does: string;
};

export type Trap = {
  rankerSees: string;
  namedSees: string;
};

export type SchoolCase = {
  id: string;
  status: QueueStatus;
  pin?: boolean;
  kicker: string;
  title: string;
  summary: string;
  ask: string;
  window: string;
  students: number;
  studentLabel: string;
  lowIncomePct: number | null;
  fileDollars: number;
  planDollars: number | null;
  spentLabel: string;
  urgency: number;
  desk: Desk;
  trap: Trap;
  locks: {
    ledger: Lock;
    kids: Lock;
    meter: Lock;
    who: Lock;
  };
  sources: Source[];
};

export const STATUS_LABEL: Record<QueueStatus, string> = {
  unnamed: "Money with no school",
  confirm: "Needs a status check",
  transition: "Already voted to close",
  closed: "Done — not a cut",
  simulated: "Event planted file",
};

export const builtOn = "December 5, 2026";

export const closingLine =
  "Every other team will build on the record. We make the money name a school.";

export const cases: SchoolCase[] = [
  {
    id: "the-line",
    status: "unnamed",
    pin: true,
    kicker: "The pool every other card draws from",
    title: "Implementation of Long-Term Facilities Plan at Several Schools",
    summary:
      "The adopted FY27–31 capital plan puts $664,650,000 on one school line and does not name a building. Every dollar of it is scheduled for FY28–31. Nothing is booked through FY27. The event's own project map drops the line entirely, because the row has no building attached.",
    ask: "Name the schools this line will pay for, and the year each one starts, before the FY28 capital plan is filed. Until that list exists, a ranking of buildings is a guess about money that has no address.",
    window: "FY28–31 for the spending. The split becomes public when a later plan names a project or the Council votes a loan order.",
    students: 44416,
    studentLabel: "Students in the district, 2026",
    lowIncomePct: 68.3,
    fileDollars: 0,
    planDollars: 664650000,
    spentLabel: "$0 through FY27 in the adopted plan",
    urgency: 2,
    desk: {
      who: "Mayor Michelle Wu",
      seat: "Files the five-year capital plan. The administration decides the split.",
      does: "Only the mayor can propose which schools this line covers. The City Council can reduce or reject a later loan order. It cannot insert a school the mayor left off. The School Committee does not appropriate capital.",
    },
    trap: {
      rankerSees:
        "Event map education total ~$579M after de-duplication — no facilities-plan row at all.",
      namedSees:
        "$664.65M unnamed line in the adopted plan. Add it → ~$1.24B, matching the city's published BPS capital share.",
    },
    locks: {
      ledger: {
        state: "open",
        title: "Ledger",
        body: "Authorizations on the adopted project page: $224,200,549 already in hand, $5,000,000 in FY27, $435,449,451 still ahead. Total $664,650,000. Status: Implementation Underway. The event map's education rows add to $659.9 million if each duplicate is counted, and $579.2 million if each project is counted once. Add the missing line to the deduped total and you get $1.24 billion, which is the city's published 'over $1.2 billion, almost 30% of the capital plan.' The file did not show a cut. It showed a row with no building.",
      },
      kids: {
        state: "watch",
        title: "Kids",
        body: "District enrollment in the event file: 54,312 in 2015, 44,416 in 2026. The money spends in FY28–31, so the students who matter are the ones still in a building then. A 2016 condition score cannot tell you that. Sort the queue by students when you have to choose which unnamed school to ask about first.",
      },
      meter: {
        state: "clear",
        title: "Meter",
        body: "There is no building on this line, so an energy total cannot justify it. The invoice scan of the public monthly file stays off this card on purpose. A spike only means something after a person confirms which account belongs to which school.",
      },
      who: {
        state: "open",
        title: "Who",
        body: "Mayor's budget office owns the split. School Committee gets a copy for the mid-December budget update. Ways and Means opened FY28 talk on November 19, 2026 — confirm the posted agenda before naming a day.",
      },
    },
    sources: [
      {
        label: "Adopted project page",
        href: "https://www.boston.gov/sites/default/files/file/2026/10/Education_2.pdf",
        detail: "City of Boston, FY27 capital, Education volume. The $664,650,000 line, the authorization split, and $0 spent through FY27.",
      },
      {
        label: "Budget narrative",
        href: "https://www.boston.gov/departments/budget/education-fy27",
        detail: "Over $1.2 billion for BPS, almost 30% of the FY27–31 capital plan. Names Shaw-Taylor, Ruth Batson, Madison Park, Carter, P.J. Kennedy, and the heat-pump work. Does not list the buildings inside the $664.65 million.",
      },
      {
        label: "Event map",
        href: "https://github.com/Enlaye/Grokathon/blob/main/data/schools/PUBLIC_capital_plan_fy27.csv",
        detail: "No row contains 'facilities plan.' Deduped education total $579,188,087. Raw total $659,927,256, inflated by projects repeated once per school.",
      },
      {
        label: "How the line grew",
        href: "https://bostonpolicyinstitute.substack.com/p/fy27-budget-season-preview-17b-boston",
        detail: "Boston Policy Institute, April 16, 2026. The same project was about $124 million in the prior five-year plan.",
      },
    ],
  },
  {
    id: "mel-king",
    status: "unnamed",
    kicker: "Decision is this month. Construction, if invited, is 2031.",
    title: "Melvin H. King South End Academy",
    summary:
      "Eighty students, 91% of them low income, in buildings the district itself calls among the lowest quality it has. The School Committee and the City Council already voted to send a statement of interest to the state. The only dollar figure on the event map is a $500,000 design line, status To Be Scheduled.",
    ask: "If the MSBA invites Mel King at its December meeting, say whether 90 Warren Ave is paid from the $664.65 million line, and what share the city still owes. If the MSBA declines, say that in the same week. The public plan is otherwise a $500,000 placeholder.",
    window: "MSBA answer expected this December. Eligibility, if invited, starts July 2027. The April 15 memo says construction would not start until 2031.",
    students: 80,
    studentLabel: "Students in 2026",
    lowIncomePct: 91.3,
    fileDollars: 500000,
    planDollars: null,
    spentLabel: "$276,650 spent on the design line",
    urgency: 1,
    desk: {
      who: "Delavern Stanislaus",
      seat: "Chief of Capital Planning. He wrote the April 15 statement-of-interest memo to the School Committee.",
      does: "The MSBA board invites or declines. Superintendent Mary Skipper owns the recommendation. Later city money still needs the mayor to file it and the Council to vote it. Brian McLaughlin, Public Facilities, told the committee the 2025 state reimbursement rate would be just over 61%.",
    },
    trap: {
      rankerSees:
        "$500k design line, To Be Scheduled — a rounding error next to Madison Park's $100M.",
      namedSees:
        "80 students, 91.3% low income, SOI already voted, MSBA answer due this December, construction 2031 if invited — and still no published share of the $664.65M.",
    },
    locks: {
      ledger: {
        state: "open",
        title: "Ledger",
        body: "Three campuses: Peterborough Street, St. Mary's Street, and 90 Warren Ave. St. Mary's is already vacated. Peterborough vacates in 2026–27. The school consolidates at Warren Ave. The state memo says all three buildings are among the lowest-quality in the district, and the equity statement puts the overall building score 19 points under the district average. Priorities filed: systems (including heating and ventilation) and an obsolete building. The event map's 'Mel King Academy Design' line is $500,000, To Be Scheduled. That number is the design placeholder. It is not a published construction budget, and it is not evidence the project was cut from a larger named line.",
      },
      kids: {
        state: "open",
        title: "Kids",
        body: "Eighty students in 2026, low-income share 91.3%, the highest of any open card here. The school's own long-term picture, stated at the April 15 committee meeting, is about 100 students in a grades 5–12 therapeutic program. A sort by headcount buries this school under high schools of 1,000. A sort by 'worst building' misses that the vote that matters is this month and the building, if it is built, is five years out. Both numbers stay on the card. The toggle only changes the order.",
      },
      meter: {
        state: "watch",
        title: "Meter",
        body: "The statement of interest already says the systems need replacement. That is enough to ask. It is not enough to attach a gas bill. This address history is the kind that carries more than one account, and a spike can be a second meter. The state Accelerated Repair door pays for roofs, windows and doors, and heat pumps. It does not pay for a boiler swap. Mel King is not one of the three schools already in the 2025 heat-pump appropriation. The live path is the Core program this SOI opened.",
      },
      who: {
        state: "open",
        title: "Who",
        body: "School Committee and Council already voted the SOI (April 15, 2026). Next public fact is the MSBA December answer. Until then, ask Stanislaus how Warren Ave sits against the $664.65M line — do not call the design placeholder a cut.",
      },
    },
    sources: [
      {
        label: "School Committee memo",
        href: "https://resources.finalsite.net/images/v1776096100/bostonpublicschoolsorg/shnijhann1oega0uroff/2026MSBACoreProgramMemo.pdf",
        detail: "April 15, 2026. From Delavern Stanislaus to the School Committee, copied to Superintendent Skipper. Campuses, priorities 5 and 7, 2031 construction if accepted.",
      },
      {
        label: "Committee minutes",
        href: "https://resources.finalsite.net/images/v1778004759/bostonpublicschoolsorg/tdlempgj7snf665m9whi/BSCMeetingMinutes41526.pdf",
        detail: "Enrollment discussed around 100 students. Reimbursement 'just over 61%' for 2025, from Brian McLaughlin of Public Facilities.",
      },
      {
        label: "Council order",
        href: "https://boston.legistar.com/LegislationDetail.aspx?ID=7972473&GUID=E2072986-7516-4AAB-AEEC-15DC11837B3F",
        detail: "Docket 2026-0763. Order to submit the SOI for 90 Warren Ave. Passed April 15, 2026.",
      },
      {
        label: "BPS project page",
        href: "https://www.bostonpublicschools.org/about-bps/capital-planning/new-builds-renos",
        detail: "Senior study visit done. The district says it expects the MSBA's answer in December.",
      },
      {
        label: "Equity statement",
        href: "https://resources.finalsite.net/images/v1776096115/bostonpublicschoolsorg/fklqnqshwbp68pivacrc/2026MSBACoreProgramEquityImpactStatement.pdf",
        detail: "Overall building score 19 points below the district average.",
      },
    ],
  },
  {
    id: "core-three",
    status: "confirm",
    kicker: "Design lines are real. Construction dollars are inside the unnamed reserve until someone splits it.",
    title: "Madison Park, Ruth Batson, and Shaw-Taylor",
    summary:
      "The city's own FY27 narrative says these three are moving with the MSBA Core program. On the event map they look unrelated: one $100 million design line, and two design lines near $2 million with nothing spent.",
    ask: "Publish the construction share of the $664.65 million line that belongs to each of the three. Leave the design lines as design lines. Families should be able to read one number per school.",
    window: "Already in feasibility and design. The next time the numbers have to be public is the FY28 plan, or any loan order that names one of them.",
    students: 2077,
    studentLabel: "Students in 2026, three schools",
    lowIncomePct: 83.9,
    fileDollars: 104700000,
    planDollars: null,
    spentLabel: "Madison Park design has $6.1 million spent. The other two lines show $0.",
    urgency: 4,
    desk: {
      who: "Delavern Stanislaus, copied to the mayor's budget office",
      seat: "Capital planning owns the MSBA files. The budget office owns the unnamed line.",
      does: "A staff confirmation is enough to mark the design lines as 'held, not cut.' The split of construction dollars still has to be published by the administration.",
    },
    trap: {
      rankerSees:
        "Three unrelated design lines: $100M, $2.5M, $2.2M — looks like Batson and Shaw-Taylor were cut.",
      namedSees:
        "City narrative lists all three as MSBA Core. Construction dollars sit inside the unnamed reserve until the city publishes the split.",
    },
    locks: {
      ledger: {
        state: "watch",
        title: "Ledger",
        body: "Event map: Madison Park Technical Vocational High School Design, $100,000,000, Study Underway, $6,118,547 spent. Ruth Batson Academy, $2,500,000, In Design, $0 spent. Shaw School and Taylor School Study and Design, $2,200,000, In Design, $0 spent. The adopted plan's sentence on the $664.65 million line includes a strategic reserve for MSBA Core projects, and the narrative lists these three by name as the projects in that pipeline. Read together, the small lines are the visible design work. The construction money is the open question, not a cut someone already made.",
      },
      kids: {
        state: "open",
        title: "Kids",
        body: "2026 enrollment: Madison Park 1,024 (81.5% low income), Ruth Batson 584 (84.4%), Shaw-Taylor 469 (88.3%). Together 2,077 students. Sort by the dollars written on the design lines and Ruth Batson looks forgotten next to Madison Park. Sort by students and all three stay in the room. The toggle is that switch.",
      },
      meter: {
        state: "clear",
        title: "Meter",
        body: "These are design-phase Core projects. A utility spike would not change the ask, and it should not be stapled to a feasibility study.",
      },
      who: {
        state: "watch",
        title: "Who",
        body: "Capital planning + mayor's budget office. Honest status today: design is named, construction dollars are not yet split out in public. If someone has a document with the split, that document ends the question.",
      },
    },
    sources: [
      {
        label: "FY27 narrative",
        href: "https://www.boston.gov/sites/default/files/file/2026/10/FY27_Education_1.pdf",
        detail: "Names Shaw-Taylor, Ruth Batson, and Madison Park as the three schools in study and design with MSBA.",
      },
      {
        label: "The reserve sentence",
        href: "https://www.boston.gov/sites/default/files/file/2026/10/Education_2.pdf",
        detail: "The $664.65 million project is improvements at several schools 'as well as a strategic reserve for MSBA Core projects.'",
      },
      {
        label: "Event map",
        href: "https://github.com/Enlaye/Grokathon/blob/main/data/schools/PUBLIC_capital_plan_fy27.csv",
        detail: "The three design lines, with Madison Park's spend and the two zero-spend rows.",
      },
    ],
  },
  {
    id: "placeholders",
    status: "unnamed",
    kicker: "Four lines stuck at half a million, status To Be Scheduled",
    title: "Blackstone, Allston, Roxbury, and the West Roxbury complex",
    summary:
      "Each one is a $500,000 line with no start year. One of them has students we can count today. The other names do not match a 2026 school cleanly. A search for the old name will miss them, the way a search for McKinley misses Mel King.",
    ask: "For each line, one sentence: inside the $664.65 million, waiting on a future state round, or the whole plan. Attach the current building name if it changed.",
    window: "No date on any of the four. That is the finding.",
    students: 572,
    studentLabel: "Blackstone students we can count in 2026",
    lowIncomePct: 88.1,
    fileDollars: 1999999,
    planDollars: null,
    spentLabel: "Blackstone, Allston, and Roxbury show $0 spent. West Roxbury shows $214,212.",
    urgency: 5,
    desk: {
      who: "Chief of Capital Planning, then the mayor's budget office",
      seat: "Staff can confirm the name match. Only the administration can say the line is funded.",
      does: "First confirm which titles are real buildings with students. Money questions go to the budget office with the $664.65M card.",
    },
    trap: {
      rankerSees:
        "Four half-million lines stuck at To Be Scheduled — easy 'cuts' list.",
      namedSees:
        "Only Blackstone clearly matches a 2026 school with kids. The rest need a name match before anyone talks money.",
    },
    locks: {
      ledger: {
        state: "open",
        title: "Ledger",
        body: "Event map, all 'To Be Scheduled': Blackstone School Renovation $500,000; Allston Elementary School Design $500,000; Roxbury Elementary School Study $500,000; West Roxbury Education Complex $499,999.50. None of these titles appear as a named project in the FY27 narrative that accompanies the $664.65 million line. Absence from that narrative is the question. It is not, by itself, a cancellation.",
      },
      kids: {
        state: "watch",
        title: "Kids",
        body: "Blackstone Elementary: 572 students in 2026, 88.1% low income. Allston Elementary and Roxbury Elementary do not match a 2026 school name in the enrollment file — they may be planned schools, mergers, or renamed buildings. West Roxbury Academy's last enrollment row with a headcount in this file is 2015 (579). There is no 2026 row. Rank these four by a condition index and you will invent students. Confirm the building before you count the kids.",
      },
      meter: {
        state: "clear",
        title: "Meter",
        body: "No invoice attached. Blackstone can enter the later energy scan after account→building is confirmed. Not evidence today.",
      },
      who: {
        state: "open",
        title: "Who",
        body: "Capital planning for the name match (McKinley → Mel King pattern). Budget office for funding if the building is real and still open.",
      },
    },
    sources: [
      {
        label: "Event map",
        href: "https://github.com/Enlaye/Grokathon/blob/main/data/schools/PUBLIC_capital_plan_fy27.csv",
        detail: "Four To Be Scheduled rows at $500,000.",
      },
      {
        label: "Enrollment file",
        href: "https://github.com/Enlaye/Grokathon/blob/main/data/schools/PUBLIC_enrollment_history.csv",
        detail: "Blackstone 2026 headcount and low-income share. No 2026 row for a school named Allston Elementary, Roxbury Elementary, or West Roxbury Academy.",
      },
    ],
  },
  {
    id: "closures",
    status: "transition",
    kicker: "The committee already voted. The card stops a renovation, and starts a transition file.",
    title: "Charlestown High, Greater Egleston, East Boston Early Education Center",
    summary:
      "On December 2, 2026 the School Committee voted to close these three. Eight hundred thirty-eight students still have an 18-month move ahead of them. A condition ranking that now says 'renovate' fights a decision the committee just made.",
    ask: "Keep these buildings out of the $664.65 million renovation list. Write down where the 838 students go, and what the buildings become, while the committee that voted is still seated.",
    window: "Closures reported for June 2028. Chair Jeri Robinson's term, and Quoc Tran's, end in January 2027.",
    students: 838,
    studentLabel: "Students still enrolled, 2026",
    lowIncomePct: 75.1,
    fileDollars: 0,
    planDollars: null,
    spentLabel: "No capital line on the event map for these closures",
    urgency: 3,
    desk: {
      who: "Mary Skipper, for the transition plan. Jeri Robinson, for the committee record.",
      seat: "The superintendent recommends. The School Committee is the body that closes a school. The mayor supported the vote in a joint statement and does not need to re-vote it.",
      does: "Capital staff do not reopen the closure. They confirm no design money is still headed at the buildings. The committee owes families the receiving-school list.",
    },
    trap: {
      rankerSees:
        "Three buildings with condition scores that still invite renovation ideas.",
      namedSees:
        "School Committee closed them Dec 2, 2026. 838 students need a transition file, not a capital ranking.",
    },
    locks: {
      ledger: {
        state: "clear",
        title: "Ledger",
        body: "The vote is the record. Boston 25 reported a 6–1 vote to close Charlestown High, Greater Egleston High, and the East Boston Early Education Center by June 2028, after public comment. The mayor and the superintendent's joint statement says the School Committee had to decide, and that families get an 18-month transition, the same pattern as the last three cycles. There is no renovation line for these three on the event map. Good. Do not create one.",
      },
      kids: {
        state: "open",
        title: "Kids",
        body: "2026: Charlestown High 646 students (78.6% low income), Greater Egleston 53 (81.1%), East Boston EEC 139 (56.8%). The building score is the wrong unit. The unit is 838 students who need a seat that exists in 2028. This is the student-hours idea doing the job a ranker cannot: the same boiler in a school of 80 and a school of 646 are not the same problem, and a school that will be empty is a third problem.",
      },
      meter: {
        state: "clear",
        title: "Meter",
        body: "An energy spike does not reopen a closure vote. If a receiving school is overcrowded or has a broken system, that shows up as its own card.",
      },
      who: {
        state: "open",
        title: "Who",
        body: "Superintendent owns the transition plan. Committee record sits with Chair Robinson through January 2027. Two seats turn over then — get the receiving-school list on paper before the chair changes.",
      },
    },
    sources: [
      {
        label: "The vote",
        href: "https://www.boston25news.com/news/local/boston-school-committee-votes-close-3-schools-despite-heated-opposition-families-teachers/45XNJARJYZD77EZRTFNDPGK6UA/",
        detail: "Boston 25, on the December 2, 2026 meeting. Three schools, June 2028, joint statement from Mayor Wu and Superintendent Skipper.",
      },
      {
        label: "Agenda",
        href: "https://content.boston.gov/sites/default/files/file/2026/11/AGENDA%20BSC%2012%2002%202026%20MEETING.pdf",
        detail: "School Committee agenda for December 2, 2026, including Long-Term Facilities Plan recommendations.",
      },
      {
        label: "Who leaves in January",
        href: "https://www.bmrb.org/wp-content/uploads/2026/11/RU110426.pdf",
        detail: "Boston Municipal Research Bureau, November 4, 2026. Chair Jeri Robinson and member Quoc Tran, terms ending January 2027. Lists the current seven members.",
      },
    ],
  },
  {
    id: "heat",
    status: "confirm",
    kicker: "The meter idea, scoped to the repair the state will actually co-fund",
    title: "Heat pumps and roofs at Muñiz, Orchard Gardens, and Mildred Avenue",
    summary:
      "The Council appropriated $1.1 million on April 15, 2026 for heat-pump conversion and roof replacement at these three schools. The event map shows the same $1.1 million three times and $0 spent. Counted naively, that is a $3.3 million project that has not started. It is one design appropriation, eight months old.",
    ask: "Confirm Mildred Avenue's scope in one sentence. The loan order names all three schools for heat pumps and roofs. The capital-plan highlight describes heat-pump projects at Muñiz and Orchard Gardens. Those two public documents should not disagree by a school.",
    window: "Design is the current phase. Spending shows up when Public Facilities starts paying invoices.",
    students: 1753,
    studentLabel: "Students in the three schools, 2026",
    lowIncomePct: 85.5,
    fileDollars: 1100000,
    planDollars: 1100000,
    spentLabel: "$0 on the event map. Appropriation is real.",
    urgency: 6,
    desk: {
      who: "Public Facilities Department",
      seat: "The Council already voted the money. PFD spends it, on behalf of the schools.",
      does: "PFD confirms the scope sentence. They do not re-litigate the appropriation. A designer scope sheet ends the Mildred question.",
    },
    trap: {
      rankerSees:
        "Three identical $1.1M rows, $0 spent — looks like $3.3M stalled.",
      namedSees:
        "One $1.1M appropriation (12–0). Deduped. Mildred's scope is the only real open sentence.",
    },
    locks: {
      ledger: {
        state: "watch",
        title: "Ledger",
        body: "Docket 2026-0571 passed 12–0 on April 15, 2026: $1,100,000 for heat pump conversion and roof replacement at Margarita Muñiz Academy, Mildred Avenue K-8, and Orchard Gardens, eligible for MSBA funds. The event map repeats that title on three rows. Deduping is the difference between $1.1 million and $3.3 million. The capital highlights, published with the FY27 plan, say the 2025 Accelerated Repair round accepted heat-pump projects at Muñiz and Orchard Gardens and that design is about to start. Mildred is in the loan order and thinner in the highlight. That gap is the whole task.",
      },
      kids: {
        state: "clear",
        title: "Kids",
        body: "2026: Orchard Gardens 716 (83.4% low income), Mildred Avenue 557 (84.9%), Muñiz 480 (89.4%). Together 1,753 students. They are already the schools the city chose. The sort-by-students toggle is how you notice a worse building that was not chosen — it does not reopen this appropriation.",
      },
      meter: {
        state: "watch",
        title: "Meter",
        body: "Bills-as-sensor, cut to what the state will co-fund in 2026: roofs, windows and doors, and heat pumps. Boilers are the old ARP scope. Full invoice scan stays later — one address can hold several gas accounts, and a 2021 multi-account spike already looked like a scandal on a first pass (TechBoston trap). No invoice is evidence until account→building is confirmed. These three schools are the funded response to bad heating, on the record.",
      },
      who: {
        state: "watch",
        title: "Who",
        body: "Public Facilities. One sentence: is Mildred heat pumps, roof, or both? The loan order currently says both.",
      },
    },
    sources: [
      {
        label: "Loan order",
        href: "https://www.bostonpolitics.org/matter/42097",
        detail: "Docket 2026-0571. $1.1 million. Passed April 15, 2026, 12–0. Names all three schools.",
      },
      {
        label: "Capital highlights",
        href: "https://www.boston.gov/sites/default/files/file/2026/10/Plan%20development%20and%20investment%20highlights_0.pdf",
        detail: "ARP now takes heat-pump applications. Names Muñiz and Orchard Gardens as the 2025 heat-pump projects entering design.",
      },
      {
        label: "Event map",
        href: "https://github.com/Enlaye/Grokathon/blob/main/data/schools/PUBLIC_capital_plan_fy27.csv",
        detail: "Title 'ARP 2025: Roof and Heat Pumps at 3 Schools', $1,100,000, In Design, repeated on three rows, $0 spent.",
      },
    ],
  },
  {
    id: "adams",
    status: "confirm",
    kicker: "$0 spent is not the same sentence as 'nothing is happening'",
    title: "Adams Elementary windows, doors, and access",
    summary:
      "The event map says In Construction, $19,996,706, $0 spent. The Council appropriated $20.2 million for this work on April 15, 2026, by a 12–0 vote, and named Public Facilities as the department that spends it.",
    ask: "Ask Public Facilities whether invoices have started. Keep the project in the queue as a billing question. Take it off any list of stalled or cancelled work.",
    window: "Appropriation is eight months old. Construction status is already on the city's project page.",
    students: 222,
    studentLabel: "Students in 2026",
    lowIncomePct: 68.5,
    fileDollars: 19996706,
    planDollars: 20200000,
    spentLabel: "$0 in the event map. $20.2 million appropriated.",
    urgency: 8,
    desk: {
      who: "Public Facilities Department",
      seat: "Named in the loan order as the department that expends the funds, on behalf of the schools.",
      does: "A yes or no on billing closes the card. The School Committee does not have a second vote to cast.",
    },
    trap: {
      rankerSees:
        "In Construction, $20M, $0 spent — stalled project.",
      namedSees:
        "Council appropriated $20.2M on April 15, 2026. $0 spent is a billing question for PFD, not a cancellation.",
    },
    locks: {
      ledger: {
        state: "watch",
        title: "Ledger",
        body: "Docket 2026-0570, April 15, 2026, 12–0: $20,200,000 for window and door replacement at Adams, MSBA-eligible, including access upgrades the city paired with the Accelerated Repair work. The event row matches the total within ordinary rounding and says In Construction. The $0 spent figure is a timing fact. Treating it as a stalled project manufactures a problem the appropriation already answered.",
      },
      kids: {
        state: "clear",
        title: "Kids",
        body: "Adams Elementary: 222 students in 2026, 68.5% low income. They are why the project exists. They are not a reason to re-rank it against schools that have no appropriation.",
      },
      meter: {
        state: "clear",
        title: "Meter",
        body: "Windows and doors are already the scope the state co-funds. An energy bill would be a later check on whether the work changed the building, after invoices exist. It is not a reason to doubt the project now.",
      },
      who: {
        state: "watch",
        title: "Who",
        body: "Public Facilities answers once: have invoices started, or is billing under a different project number?",
      },
    },
    sources: [
      {
        label: "Loan order",
        href: "https://www.bostonpolitics.org/matter/42096",
        detail: "Docket 2026-0570. $20.2 million. Passed April 15, 2026, 12–0.",
      },
      {
        label: "Why the scope grew",
        href: "https://www.boston.gov/sites/default/files/file/2026/10/Plan%20development%20and%20investment%20highlights_0.pdf",
        detail: "The city is using Accelerated Repair at Adams to cover code and access work triggered by the window and door replacement.",
      },
    ],
  },
  {
    id: "excel",
    status: "confirm",
    kicker: "Right-size before anyone draws a project",
    title: "Excel High School",
    summary:
      "Ninety students in 2026. The school had 519 in 2016 and 660 at its peak in 2012. It has no project line on the event map. The committee did not include it in the December 2 closures.",
    ask: "Before anyone files a building project for Excel, the School Committee says whether the school stays. The committee's own facilities rule is to avoid investing in a building that is likely to close. This card asks for that sentence. It does not recommend a closure.",
    window: "No project is in motion. The committee reorganizes in January 2027. That is the cheap moment to answer.",
    students: 90,
    studentLabel: "Students in 2026",
    lowIncomePct: 78.9,
    fileDollars: 0,
    planDollars: null,
    spentLabel: "No line in the event map",
    urgency: 7,
    desk: {
      who: "Boston School Committee",
      seat: "Closures and mergers are the committee's vote. The budget office should not invent a project while that vote is unmade.",
      does: "Superintendent Skipper would recommend any change. Until then: do not design a renovation against an empty plan.",
    },
    trap: {
      rankerSees:
        "A building with a condition history and no project — candidate for investment.",
      namedSees:
        "90 students in 2026 (519 in 2016). Committee rule: don't invest in buildings likely to close. Ask that sentence first.",
    },
    locks: {
      ledger: {
        state: "clear",
        title: "Ledger",
        body: "No Excel project in the FY27 event map, and none in the narrative list of schools the $664.65 million is described as covering. There is nothing to accuse the city of cutting. The risk runs the other way: a ranking built on an old condition score will propose work for a school the enrollment record says is almost empty.",
      },
      kids: {
        state: "open",
        title: "Kids",
        body: "Event enrollment: 660 in 2012, 519 in 2016, 301 in 2025, 90 in 2026, 78.9% low income. The drop is the fact. Ninety students still need a good building. They may need it inside another school. That is the committee's question, and it is the student-hours question in its sharpest form: a small number of students can still be the whole story if the building around them is about to be the wrong investment.",
      },
      meter: {
        state: "clear",
        title: "Meter",
        body: "Do not green-light a boiler or a heat pump from a gas chart while the School Committee has not said the school stays. Energy work follows the decision. It does not lead it.",
      },
      who: {
        state: "watch",
        title: "Who",
        body: "School Committee clerk / facilities record — not a capital spreadsheet. One sentence is enough: staying, merging, or not yet decided. Chair Robinson's term ends January 2027.",
      },
    },
    sources: [
      {
        label: "Enrollment file",
        href: "https://github.com/Enlaye/Grokathon/blob/main/data/schools/PUBLIC_enrollment_history.csv",
        detail: "Excel High School, org 00350522. 2012 through 2026 headcount.",
      },
      {
        label: "December 2 closures",
        href: "https://www.boston25news.com/news/local/boston-school-committee-votes-close-3-schools-despite-heated-opposition-families-teachers/45XNJARJYZD77EZRTFNDPGK6UA/",
        detail: "Excel was not one of the three schools closed that night.",
      },
    ],
  },
  {
    id: "finished",
    status: "closed",
    kicker: "Missing from the spreadsheet because the work is done",
    title: "P.J. Kennedy, Carter, and Sarah Roberts",
    summary:
      "The FY27 narrative says these are finished: the P.J. Kennedy addition, the Carter School opening in fall 2026 with the MSBA, and the new Sarah Roberts. None of them has a renovation line on the event map. A search that treats 'missing' as 'cut' will reopen all three.",
    ask: "Mark them finished from the city narrative so the next pass does not reopen them as cuts. Keep Kennedy Academy Envelope separate from P.J. Kennedy.",
    window: "Already open. Carter welcomed students in fall 2026. Sarah Roberts is in the 2026 enrollment file. P.J. Kennedy's addition is reported complete.",
    students: 1019,
    studentLabel: "Students in the three schools, 2026",
    lowIncomePct: null,
    fileDollars: 0,
    planDollars: null,
    spentLabel: "No open renovation line. That is the correct row.",
    urgency: 9,
    desk: {
      who: "A capital-planning staffer",
      seat: "Capital planning can close this from the narrative. No committee time.",
      does: "Closes the false alarm. If someone later confuses Kennedy Academy's envelope study with P.J. Kennedy, the log already says they are different projects.",
    },
    trap: {
      rankerSees:
        "Missing from FY27 map = cut or forgotten.",
      namedSees:
        "City narrative says finished. Kennedy Academy Envelope is a different school from P.J. Kennedy.",
    },
    locks: {
      ledger: {
        state: "clear",
        title: "Ledger",
        body: "The budget narrative lists the completed P.J. Kennedy expansion, the Carter opening, and the completed Sarah Roberts in the same paragraph. Philbrick Elementary has enrollment through the middle of the last decade and no 2026 row; Sarah Roberts has 684 students in 2026. That is a merger showing up as a new name, which is the Mel King problem in reverse. Separately, the event map has 'Kennedy Academy Envelope,' $1,892,212, Study Underway. That is not the Patrick J. Kennedy Elementary addition. Same word, different school. Joining on the word Kennedy produces a false alarm the way a repeated bridge number does.",
      },
      kids: {
        state: "clear",
        title: "Kids",
        body: "2026: Sarah Roberts 684, P.J. Kennedy Elementary 285, Carter 50. They have seats. The card exists so a ranker does not spend their condition score a second time.",
      },
      meter: {
        state: "clear",
        title: "Meter",
        body: "Nothing to scan. A new building's first utility year is a baseline, not a finding.",
      },
      who: {
        state: "clear",
        title: "Who",
        body: "Capital planning. Mark them finished from the narrative so the next pass does not reopen them as cuts. Kennedy Academy Envelope is a different school.",
      },
    },
    sources: [
      {
        label: "What the city says is done",
        href: "https://www.boston.gov/departments/budget/education-fy27",
        detail: "Carter opened fall 2026. P.J. Kennedy addition completed. Sarah Roberts completed. Horace Mann move and Frederick and Brighton work called out separately as underway.",
      },
      {
        label: "The name collision",
        href: "https://github.com/Enlaye/Grokathon/blob/main/data/schools/PUBLIC_capital_plan_fy27.csv",
        detail: "Kennedy Academy Envelope is its own row. Patrick J. Kennedy Elementary is not on the map.",
      },
    ],
  },
  {
    id: "techboston",
    status: "simulated",
    kicker: "Organizers' planted contradiction. Real school, simulated boiler file.",
    title: "TechBoston Academy boiler",
    summary:
      "Real school, 869 students. By the event's own simulated FCI it sits among the 13 healthiest of 141 buildings (three-way tie at 0.136). The same planted layer rates the boiler Good and logs 126 boiler tickets in two years against a median building of about 4. This card stays behind the planted-trap filter so it cannot outrank a real December vote.",
    ask: "If a live work-order system ever matches the planted file, the fundable ask is a heat-pump conversion or a Core statement of interest. It is not an Accelerated Repair boiler grant. That program no longer pays for boilers. And it is not an argument from the gas bill.",
    window: "No public decision is open. Do not spend the demo's first minute here.",
    students: 869,
    studentLabel: "Real 2026 enrollment. The tickets are simulated.",
    lowIncomePct: 84.9,
    fileDollars: 0,
    planDollars: null,
    spentLabel: "No boiler line on the real capital map",
    urgency: 10,
    desk: {
      who: "A facilities staffer, and only after the live system is checked",
      seat: "Simulated work orders are not city publications.",
      does: "Check the live system before using TechBoston as evidence. Useful answers: not in live WOs, or matches live WOs → heat-pump / Core path. A gas-bill screenshot is not useful.",
    },
    trap: {
      rankerSees:
        "Simulated FCI 0.136 — among the 13 healthiest of 141 buildings (three-way tie).",
      namedSees:
        "Planted: boiler rated Good with 126 tickets vs median ~4. Real enrollment 869. Do not open with gas bills. ARP does not fund boilers.",
    },
    locks: {
      ledger: {
        state: "watch",
        title: "Ledger",
        body: "Real: TechBoston Academy, org 00350657, 869 students in 2026, 84.9% low income, and no boiler project on the public capital map. Simulated, in the event's SIMULATED files: boiler rated Good, 126 boiler tickets in 24 months, minutes describing repeated winter failures. The planted pattern is useful as a test of the four locks. It is not a finding about the city's capital plan.",
      },
      kids: {
        state: "watch",
        title: "Kids",
        body: "869 students is a real weight. It would move this card up the student sort immediately, which is why the simulated switch defaults to off. Turn it on in the last twenty seconds of a demo if you want to show the same four locks surviving a file the organizers wrote to be wrong.",
      },
      meter: {
        state: "clear",
        title: "Meter",
        body: "Do not use the energy file. The address has carried more than one gas account, including a very large 2021 spike that does not prove a boiler failed. This is the rule the later invoice scan has to obey, written on the card that tempted people to break it.",
      },
      who: {
        state: "watch",
        title: "Who",
        body: "Facilities / capital planning only after a live WO check. ARP funds roofs, windows/doors, heat pumps — not boilers. Real failure path is Muñiz (heat pump) or Mel King (Core), not an old boiler grant.",
      },
    },
    sources: [
      {
        label: "Real enrollment",
        href: "https://github.com/Enlaye/Grokathon/blob/main/data/schools/PUBLIC_enrollment_history.csv",
        detail: "TechBoston Academy, 869 students in 2026.",
      },
      {
        label: "Where the tickets live",
        href: "https://github.com/Enlaye/Grokathon/blob/main/data/schools/SIMULATED_work_orders.csv",
        detail: "Simulated work orders. The 126-ticket figure is from that layer, checked in earlier passes against the event files. It is not a city publication.",
      },
      {
        label: "What the state funds now",
        href: "https://www.boston.gov/sites/default/files/file/2026/10/Plan%20development%20and%20investment%20highlights_0.pdf",
        detail: "Accelerated Repair as used by Boston in FY27: roofs, windows, and heat pumps.",
      },
    ],
  },
];

export function money(n: number): string {
  if (n >= 1_000_000_000) return `$${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000) {
    const m = n / 1_000_000;
    return `$${m >= 100 ? m.toFixed(0) : m.toFixed(m >= 10 ? 1 : 2)}M`;
  }
  if (n >= 1000) return `$${Math.round(n / 1000)}k`;
  if (n === 0) return "$0";
  return `$${n.toLocaleString("en-US")}`;
}

export function studentsLabel(n: number): string {
  return n.toLocaleString("en-US");
}
