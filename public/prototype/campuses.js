// Shared campus data for the map landing and school dashboard.
// School locations were geocoded from public street addresses (Nominatim).
// Enrollment figures are approximate, from recent MA DESE school profiles.
// District outlines are simplified MassGIS municipal boundaries, embedded so file:// works.
const LIVE_TOGGLE_KEY = "k12-prototype-show-real-data";

const DEMO_DISTRICTS = [
  {
    "id": "boston",
    "name": "Boston Public Schools",
    "city": "Boston"
  },
  {
    "id": "cambridge",
    "name": "Cambridge Public Schools",
    "city": "Cambridge"
  },
  {
    "id": "brookline",
    "name": "Public Schools of Brookline",
    "city": "Brookline"
  },
  {
    "id": "newton",
    "name": "Newton Public Schools",
    "city": "Newton"
  },
  {
    "id": "somerville",
    "name": "Somerville Public Schools",
    "city": "Somerville"
  },
  {
    "id": "arlington",
    "name": "Arlington Public Schools",
    "city": "Arlington"
  },
  {
    "id": "lexington",
    "name": "Lexington Public Schools",
    "city": "Lexington"
  },
  {
    "id": "medford",
    "name": "Medford Public Schools",
    "city": "Medford"
  }
];

const DEMO_SCHOOLS = [
  {
    "id": "boston-latin-school",
    "enrollment": 2424,
    "name": "Boston Latin School",
    "districtId": "boston",
    "district": "Boston Public Schools",
    "grades": "7\u201312",
    "initials": "BLS",
    "lon": -71.10127,
    "lat": 42.33787,
    "emoji": "\ud83d\ude04",
    "score": 4,
    "outOf": 5,
    "label": "Doing great"
  },
  {
    "id": "boston-latin-academy",
    "enrollment": 1742,
    "name": "Boston Latin Academy",
    "districtId": "boston",
    "district": "Boston Public Schools",
    "grades": "7\u201312",
    "initials": "BLA",
    "lon": -71.08437,
    "lat": 42.31613,
    "emoji": "\ud83d\ude42",
    "score": 4,
    "outOf": 5,
    "label": "Holding steady"
  },
  {
    "id": "english-high-school",
    "enrollment": 593,
    "name": "The English High School",
    "districtId": "boston",
    "district": "Boston Public Schools",
    "grades": "9\u201312",
    "initials": "EH",
    "lon": -71.10773,
    "lat": 42.30767,
    "emoji": "\ud83d\ude10",
    "score": 3,
    "outOf": 5,
    "label": "Needs attention"
  },
  {
    "id": "josiah-quincy-elementary",
    "enrollment": 792,
    "name": "Josiah Quincy Elementary School",
    "districtId": "boston",
    "district": "Boston Public Schools",
    "grades": "K\u20135",
    "initials": "JQ",
    "lon": -71.06499,
    "lat": 42.34841,
    "emoji": "\ud83d\ude04",
    "score": 5,
    "outOf": 5,
    "label": "Doing great"
  },
  {
    "id": "orchard-gardens-k8",
    "enrollment": 808,
    "name": "Orchard Gardens K-8 School",
    "districtId": "boston",
    "district": "Boston Public Schools",
    "grades": "K\u20138",
    "initials": "OG",
    "lon": -71.07755,
    "lat": 42.33046,
    "emoji": "\ud83d\ude1f",
    "score": 2,
    "outOf": 5,
    "label": "Urgent gaps"
  },
  {
    "id": "fenway-high-school",
    "enrollment": 390,
    "name": "Fenway High School",
    "districtId": "boston",
    "district": "Boston Public Schools",
    "grades": "9\u201312",
    "initials": "FH",
    "lon": -71.09898,
    "lat": 42.33063,
    "emoji": "\ud83d\ude42",
    "score": 4,
    "outOf": 5,
    "label": "Holding steady"
  },
  {
    "id": "cambridge-rindge-and-latin",
    "enrollment": 1987,
    "name": "Cambridge Rindge and Latin School",
    "districtId": "cambridge",
    "district": "Cambridge Public Schools",
    "grades": "9\u201312",
    "initials": "CRLS",
    "lon": -71.11067,
    "lat": 42.37392,
    "emoji": "\ud83d\ude04",
    "score": 4,
    "outOf": 5,
    "label": "Doing great"
  },
  {
    "id": "amigos-school",
    "enrollment": 407,
    "name": "Amigos School",
    "districtId": "cambridge",
    "district": "Cambridge Public Schools",
    "grades": "JK\u20138",
    "initials": "AM",
    "lon": -71.10828,
    "lat": 42.36304,
    "emoji": "\ud83d\ude42",
    "score": 4,
    "outOf": 5,
    "label": "Holding steady"
  },
  {
    "id": "fletcher-maynard-academy",
    "enrollment": 268,
    "name": "Fletcher Maynard Academy",
    "districtId": "cambridge",
    "district": "Cambridge Public Schools",
    "grades": "JK\u20135",
    "initials": "FM",
    "lon": -71.09591,
    "lat": 42.36674,
    "emoji": "\ud83d\ude10",
    "score": 3,
    "outOf": 5,
    "label": "Needs attention"
  },
  {
    "id": "morse-school",
    "enrollment": 295,
    "name": "Morse School",
    "districtId": "cambridge",
    "district": "Cambridge Public Schools",
    "grades": "JK\u20135",
    "initials": "MS",
    "lon": -71.11097,
    "lat": 42.35529,
    "emoji": "\ud83d\ude04",
    "score": 5,
    "outOf": 5,
    "label": "Doing great"
  },
  {
    "id": "baldwin-school",
    "enrollment": 340,
    "name": "Maria L. Baldwin School",
    "districtId": "cambridge",
    "district": "Cambridge Public Schools",
    "grades": "JK\u20135",
    "initials": "MB",
    "lon": -71.11636,
    "lat": 42.38209,
    "emoji": "\ud83d\ude1f",
    "score": 2,
    "outOf": 5,
    "label": "Urgent gaps"
  },
  {
    "id": "cambridgeport-school",
    "enrollment": 307,
    "name": "Cambridgeport School",
    "districtId": "cambridge",
    "district": "Cambridge Public Schools",
    "grades": "JK\u20135",
    "initials": "CP",
    "lon": -71.09758,
    "lat": 42.36947,
    "emoji": "\ud83d\ude42",
    "score": 4,
    "outOf": 5,
    "label": "Holding steady"
  },
  {
    "id": "brookline-high-school",
    "enrollment": 2087,
    "name": "Brookline High School",
    "districtId": "brookline",
    "district": "Public Schools of Brookline",
    "grades": "9\u201312",
    "initials": "BHS",
    "lon": -71.12626,
    "lat": 42.33126,
    "emoji": "\ud83d\ude04",
    "score": 4,
    "outOf": 5,
    "label": "Doing great"
  },
  {
    "id": "baker-school",
    "enrollment": 744,
    "name": "Edith C. Baker School",
    "districtId": "brookline",
    "district": "Public Schools of Brookline",
    "grades": "K\u20138",
    "initials": "EB",
    "lon": -71.15879,
    "lat": 42.30344,
    "emoji": "\ud83d\ude42",
    "score": 4,
    "outOf": 5,
    "label": "Holding steady"
  },
  {
    "id": "pierce-school",
    "enrollment": 726,
    "name": "John Pierce School",
    "districtId": "brookline",
    "district": "Public Schools of Brookline",
    "grades": "K\u20138",
    "initials": "JP",
    "lon": -71.12107,
    "lat": 42.33542,
    "emoji": "\ud83d\ude10",
    "score": 3,
    "outOf": 5,
    "label": "Needs attention"
  },
  {
    "id": "lawrence-school",
    "enrollment": 688,
    "name": "Amos A. Lawrence School",
    "districtId": "brookline",
    "district": "Public Schools of Brookline",
    "grades": "K\u20138",
    "initials": "AL",
    "lon": -71.11428,
    "lat": 42.33929,
    "emoji": "\ud83d\ude04",
    "score": 5,
    "outOf": 5,
    "label": "Doing great"
  },
  {
    "id": "lincoln-school-brookline",
    "enrollment": 516,
    "name": "William H. Lincoln School",
    "districtId": "brookline",
    "district": "Public Schools of Brookline",
    "grades": "K\u20138",
    "initials": "WL",
    "lon": -71.12833,
    "lat": 42.32855,
    "emoji": "\ud83d\ude1f",
    "score": 2,
    "outOf": 5,
    "label": "Urgent gaps"
  },
  {
    "id": "florida-ruffin-ridley",
    "enrollment": 641,
    "name": "Florida Ruffin Ridley School",
    "districtId": "brookline",
    "district": "Public Schools of Brookline",
    "grades": "K\u20138",
    "initials": "FR",
    "lon": -71.12367,
    "lat": 42.34492,
    "emoji": "\ud83d\ude42",
    "score": 4,
    "outOf": 5,
    "label": "Holding steady"
  },
  {
    "id": "newton-north-high",
    "enrollment": 2118,
    "name": "Newton North High School",
    "districtId": "newton",
    "district": "Newton Public Schools",
    "grades": "9\u201312",
    "initials": "NN",
    "lon": -71.20758,
    "lat": 42.34544,
    "emoji": "\ud83d\ude04",
    "score": 4,
    "outOf": 5,
    "label": "Doing great"
  },
  {
    "id": "newton-south-high",
    "enrollment": 1863,
    "name": "Newton South High School",
    "districtId": "newton",
    "district": "Newton Public Schools",
    "grades": "9\u201312",
    "initials": "NS",
    "lon": -71.19335,
    "lat": 42.31302,
    "emoji": "\ud83d\ude42",
    "score": 4,
    "outOf": 5,
    "label": "Holding steady"
  },
  {
    "id": "bigelow-middle",
    "enrollment": 486,
    "name": "Bigelow Middle School",
    "districtId": "newton",
    "district": "Newton Public Schools",
    "grades": "6\u20138",
    "initials": "BM",
    "lon": -71.18118,
    "lat": 42.35356,
    "emoji": "\ud83d\ude10",
    "score": 3,
    "outOf": 5,
    "label": "Needs attention"
  },
  {
    "id": "mason-rice",
    "enrollment": 409,
    "name": "Mason-Rice Elementary School",
    "districtId": "newton",
    "district": "Newton Public Schools",
    "grades": "K\u20135",
    "initials": "MR",
    "lon": -71.19935,
    "lat": 42.33259,
    "emoji": "\ud83d\ude04",
    "score": 5,
    "outOf": 5,
    "label": "Doing great"
  },
  {
    "id": "angier",
    "enrollment": 419,
    "name": "Angier Elementary School",
    "districtId": "newton",
    "district": "Newton Public Schools",
    "grades": "K\u20135",
    "initials": "AN",
    "lon": -71.23381,
    "lat": 42.32716,
    "emoji": "\ud83d\ude1f",
    "score": 2,
    "outOf": 5,
    "label": "Urgent gaps"
  },
  {
    "id": "brown-middle",
    "enrollment": 755,
    "name": "Charles E. Brown Middle School",
    "districtId": "newton",
    "district": "Newton Public Schools",
    "grades": "6\u20138",
    "initials": "CB",
    "lon": -71.191,
    "lat": 42.323,
    "emoji": "\ud83d\ude42",
    "score": 4,
    "outOf": 5,
    "label": "Holding steady"
  },
  {
    "id": "somerville-high",
    "enrollment": 1371,
    "name": "Somerville High School",
    "districtId": "somerville",
    "district": "Somerville Public Schools",
    "grades": "9\u201312",
    "initials": "SHS",
    "lon": -71.09569,
    "lat": 42.38677,
    "emoji": "\ud83d\ude04",
    "score": 4,
    "outOf": 5,
    "label": "Doing great"
  },
  {
    "id": "east-somerville-community",
    "enrollment": 701,
    "name": "East Somerville Community School",
    "districtId": "somerville",
    "district": "Somerville Public Schools",
    "grades": "PK\u20138",
    "initials": "ES",
    "lon": -71.0876,
    "lat": 42.38587,
    "emoji": "\ud83d\ude42",
    "score": 4,
    "outOf": 5,
    "label": "Holding steady"
  },
  {
    "id": "healey-school",
    "enrollment": 447,
    "name": "Arthur D. Healey School",
    "districtId": "somerville",
    "district": "Somerville Public Schools",
    "grades": "K\u20138",
    "initials": "AH",
    "lon": -71.09542,
    "lat": 42.3975,
    "emoji": "\ud83d\ude10",
    "score": 3,
    "outOf": 5,
    "label": "Needs attention"
  },
  {
    "id": "kennedy-school-somerville",
    "enrollment": 458,
    "name": "John F. Kennedy School",
    "districtId": "somerville",
    "district": "Somerville Public Schools",
    "grades": "K\u20138",
    "initials": "JK",
    "lon": -71.11595,
    "lat": 42.38979,
    "emoji": "\ud83d\ude04",
    "score": 5,
    "outOf": 5,
    "label": "Doing great"
  },
  {
    "id": "winter-hill",
    "enrollment": 421,
    "name": "Winter Hill Community Innovation School",
    "districtId": "somerville",
    "district": "Somerville Public Schools",
    "grades": "K\u20138",
    "initials": "WH",
    "lon": -71.08761,
    "lat": 42.38744,
    "emoji": "\ud83d\ude1f",
    "score": 2,
    "outOf": 5,
    "label": "Urgent gaps"
  },
  {
    "id": "west-somerville",
    "enrollment": 347,
    "name": "West Somerville Neighborhood School",
    "districtId": "somerville",
    "district": "Somerville Public Schools",
    "grades": "K\u20138",
    "initials": "WS",
    "lon": -71.12664,
    "lat": 42.40625,
    "emoji": "\ud83d\ude42",
    "score": 4,
    "outOf": 5,
    "label": "Holding steady"
  },
  {
    "id": "arlington-high",
    "enrollment": 1534,
    "name": "Arlington High School",
    "districtId": "arlington",
    "district": "Arlington Public Schools",
    "grades": "9\u201312",
    "initials": "AHS",
    "lon": -71.16067,
    "lat": 42.41802,
    "emoji": "\ud83d\ude04",
    "score": 4,
    "outOf": 5,
    "label": "Doing great"
  },
  {
    "id": "ottoson-middle",
    "enrollment": 1020,
    "name": "Ottoson Middle School",
    "districtId": "arlington",
    "district": "Arlington Public Schools",
    "grades": "6\u20138",
    "initials": "OM",
    "lon": -71.17565,
    "lat": 42.42112,
    "emoji": "\ud83d\ude42",
    "score": 4,
    "outOf": 5,
    "label": "Holding steady"
  },
  {
    "id": "bishop-elementary",
    "enrollment": 394,
    "name": "John A. Bishop Elementary School",
    "districtId": "arlington",
    "district": "Arlington Public Schools",
    "grades": "K\u20135",
    "initials": "JB",
    "lon": -71.15415,
    "lat": 42.42487,
    "emoji": "\ud83d\ude10",
    "score": 3,
    "outOf": 5,
    "label": "Needs attention"
  },
  {
    "id": "dallin-elementary",
    "enrollment": 415,
    "name": "Cyrus E. Dallin Elementary School",
    "districtId": "arlington",
    "district": "Arlington Public Schools",
    "grades": "K\u20135",
    "initials": "CD",
    "lon": -71.18784,
    "lat": 42.4177,
    "emoji": "\ud83d\ude04",
    "score": 5,
    "outOf": 5,
    "label": "Doing great"
  },
  {
    "id": "hardy-elementary",
    "enrollment": 408,
    "name": "Hardy Elementary School",
    "districtId": "arlington",
    "district": "Arlington Public Schools",
    "grades": "K\u20135",
    "initials": "HA",
    "lon": -71.14525,
    "lat": 42.40424,
    "emoji": "\ud83d\ude1f",
    "score": 2,
    "outOf": 5,
    "label": "Urgent gaps"
  },
  {
    "id": "lexington-high",
    "enrollment": 2305,
    "name": "Lexington High School",
    "districtId": "lexington",
    "district": "Lexington Public Schools",
    "grades": "9\u201312",
    "initials": "LHS",
    "lon": -71.23406,
    "lat": 42.44519,
    "emoji": "\ud83d\ude42",
    "score": 4,
    "outOf": 5,
    "label": "Holding steady"
  },
  {
    "id": "clarke-middle",
    "enrollment": 823,
    "name": "Jonas Clarke Middle School",
    "districtId": "lexington",
    "district": "Lexington Public Schools",
    "grades": "6\u20138",
    "initials": "JC",
    "lon": -71.22912,
    "lat": 42.43153,
    "emoji": "\ud83d\ude04",
    "score": 4,
    "outOf": 5,
    "label": "Doing great"
  },
  {
    "id": "diamond-middle",
    "enrollment": 791,
    "name": "William Diamond Middle School",
    "districtId": "lexington",
    "district": "Lexington Public Schools",
    "grades": "6\u20138",
    "initials": "WD",
    "lon": -71.22737,
    "lat": 42.4641,
    "emoji": "\ud83d\ude42",
    "score": 4,
    "outOf": 5,
    "label": "Holding steady"
  },
  {
    "id": "bowman",
    "enrollment": 548,
    "name": "Bowman Elementary School",
    "districtId": "lexington",
    "district": "Lexington Public Schools",
    "grades": "K\u20135",
    "initials": "BO",
    "lon": -71.21493,
    "lat": 42.42618,
    "emoji": "\ud83d\ude10",
    "score": 3,
    "outOf": 5,
    "label": "Needs attention"
  },
  {
    "id": "bridge",
    "enrollment": 512,
    "name": "Bridge Elementary School",
    "districtId": "lexington",
    "district": "Lexington Public Schools",
    "grades": "K\u20135",
    "initials": "BR",
    "lon": -71.24555,
    "lat": 42.4381,
    "emoji": "\ud83d\ude04",
    "score": 5,
    "outOf": 5,
    "label": "Doing great"
  },
  {
    "id": "hastings",
    "enrollment": 535,
    "name": "Maria Hastings Elementary School",
    "districtId": "lexington",
    "district": "Lexington Public Schools",
    "grades": "K\u20135",
    "initials": "MH",
    "lon": -71.25438,
    "lat": 42.44537,
    "emoji": "\ud83d\ude1f",
    "score": 2,
    "outOf": 5,
    "label": "Urgent gaps"
  },
  {
    "id": "medford-high",
    "enrollment": 1254,
    "name": "Medford High School",
    "districtId": "medford",
    "district": "Medford Public Schools",
    "grades": "9\u201312",
    "initials": "MHS",
    "lon": -71.12586,
    "lat": 42.43013,
    "emoji": "\ud83d\ude42",
    "score": 4,
    "outOf": 5,
    "label": "Holding steady"
  },
  {
    "id": "andrews-middle",
    "enrollment": 435,
    "name": "Madeleine Dugger Andrews Middle School",
    "districtId": "medford",
    "district": "Medford Public Schools",
    "grades": "6\u20138",
    "initials": "MDA",
    "lon": -71.09837,
    "lat": 42.41179,
    "emoji": "\ud83d\ude04",
    "score": 4,
    "outOf": 5,
    "label": "Doing great"
  },
  {
    "id": "mcglynn-middle",
    "enrollment": 464,
    "name": "John J. McGlynn Middle School",
    "districtId": "medford",
    "district": "Medford Public Schools",
    "grades": "6\u20138",
    "initials": "JM",
    "lon": -71.10873,
    "lat": 42.41611,
    "emoji": "\ud83d\ude42",
    "score": 4,
    "outOf": 5,
    "label": "Holding steady"
  },
  {
    "id": "brooks-elementary",
    "enrollment": 556,
    "name": "Brooks Elementary School",
    "districtId": "medford",
    "district": "Medford Public Schools",
    "grades": "PK\u20135",
    "initials": "BK",
    "lon": -71.12813,
    "lat": 42.42105,
    "emoji": "\ud83d\ude10",
    "score": 3,
    "outOf": 5,
    "label": "Needs attention"
  },
  {
    "id": "roberts-elementary",
    "enrollment": 586,
    "name": "Milton Fuller Roberts School",
    "districtId": "medford",
    "district": "Medford Public Schools",
    "grades": "PK\u20135",
    "initials": "MFR",
    "lon": -71.09947,
    "lat": 42.42181,
    "emoji": "\ud83d\ude04",
    "score": 5,
    "outOf": 5,
    "label": "Doing great"
  }
];

const DISTRICT_BOUNDARIES = {"source":"MassGIS Municipalities (town and city boundaries). Simplified and embedded for this prototype. Greater Boston school districts follow municipal lines.","attribution":"MassGIS (Bureau of Geographic Information), Commonwealth of Massachusetts","districts":{"brookline":{"type":"Polygon","coordinates":[[[-71.10655,42.34979],[-71.10714,42.34705],[-71.10552,42.34381],[-71.11058,42.34044],[-71.11156,42.33733],[-71.11053,42.33533],[-71.11325,42.3324],[-71.11654,42.32394],[-71.12371,42.32272],[-71.1401,42.30217],[-71.15211,42.29459],[-71.17894,42.31432],[-71.17007,42.32068],[-71.17048,42.32154],[-71.14985,42.33463],[-71.14874,42.33687],[-71.14616,42.33744],[-71.14661,42.33854],[-71.14194,42.34001],[-71.12858,42.34983],[-71.12287,42.35176],[-71.10655,42.34979]]]},"newton":{"type":"Polygon","coordinates":[[[-71.19521,42.36773],[-71.19222,42.36542],[-71.1963,42.3618],[-71.18368,42.35883],[-71.18213,42.36068],[-71.17527,42.35927],[-71.16751,42.36008],[-71.17392,42.35347],[-71.17485,42.35034],[-71.16668,42.3401],[-71.16922,42.33807],[-71.16753,42.33336],[-71.16141,42.33372],[-71.15689,42.33024],[-71.17048,42.32154],[-71.17007,42.32068],[-71.17894,42.31432],[-71.1647,42.30383],[-71.17861,42.29461],[-71.19125,42.28299],[-71.19089,42.28582],[-71.19316,42.28799],[-71.19501,42.28816],[-71.19636,42.28596],[-71.20524,42.28957],[-71.20754,42.29686],[-71.21178,42.30006],[-71.21124,42.30288],[-71.21295,42.30595],[-71.22086,42.30641],[-71.227,42.30849],[-71.22629,42.31412],[-71.22836,42.31901],[-71.23091,42.32073],[-71.23879,42.3218],[-71.24661,42.32102],[-71.25294,42.32676],[-71.25782,42.32451],[-71.25936,42.32661],[-71.26353,42.32601],[-71.27028,42.32873],[-71.27025,42.33098],[-71.26567,42.33127],[-71.26442,42.33447],[-71.25993,42.33482],[-71.25569,42.33929],[-71.26188,42.34192],[-71.25976,42.34611],[-71.26031,42.34819],[-71.25862,42.34936],[-71.26036,42.35366],[-71.25646,42.35491],[-71.25573,42.35375],[-71.25315,42.3559],[-71.21706,42.36657],[-71.20746,42.3641],[-71.19542,42.36783],[-71.19521,42.36773]]]},"arlington":{"type":"Polygon","coordinates":[[[-71.15365,42.4358],[-71.14989,42.43584],[-71.14635,42.42432],[-71.14267,42.42186],[-71.14286,42.41954],[-71.14008,42.41643],[-71.13244,42.41522],[-71.13222,42.40952],[-71.13509,42.40249],[-71.14359,42.39741],[-71.16379,42.40576],[-71.19429,42.41532],[-71.1953,42.41517],[-71.19424,42.41339],[-71.20264,42.41483],[-71.18228,42.43628],[-71.15365,42.4358]]]},"medford":{"type":"Polygon","coordinates":[[[-71.08564,42.44469],[-71.08945,42.42662],[-71.08588,42.41791],[-71.07341,42.4125],[-71.0728,42.40414],[-71.07659,42.4],[-71.07687,42.39737],[-71.07941,42.40038],[-71.0895,42.40099],[-71.09299,42.40276],[-71.09469,42.40133],[-71.09243,42.39909],[-71.09669,42.40045],[-71.10039,42.39622],[-71.11237,42.40023],[-71.11549,42.4029],[-71.11546,42.40512],[-71.12804,42.41071],[-71.12698,42.41231],[-71.12992,42.41333],[-71.12581,42.418],[-71.13077,42.41729],[-71.13216,42.41521],[-71.13846,42.41552],[-71.14685,42.42539],[-71.14989,42.43584],[-71.12907,42.43555],[-71.12715,42.43889],[-71.12198,42.43979],[-71.12414,42.44411],[-71.1194,42.45345],[-71.09499,42.44667],[-71.08564,42.44469]]]},"lexington":{"type":"Polygon","coordinates":[[[-71.21212,42.46624],[-71.21022,42.47073],[-71.20431,42.46584],[-71.20697,42.46362],[-71.18964,42.44983],[-71.18571,42.445],[-71.17789,42.4402],[-71.21126,42.40607],[-71.26723,42.42444],[-71.26615,42.42992],[-71.2727,42.4597],[-71.26152,42.47625],[-71.2566,42.4785],[-71.25199,42.48502],[-71.24091,42.49001],[-71.21212,42.46624]]]},"cambridge":{"type":"Polygon","coordinates":[[[-71.13457,42.40421],[-71.12284,42.39224],[-71.12097,42.39371],[-71.11706,42.38957],[-71.11819,42.38801],[-71.11549,42.38504],[-71.10314,42.37433],[-71.08609,42.37306],[-71.08544,42.37405],[-71.07597,42.37403],[-71.07429,42.37253],[-71.06712,42.37182],[-71.06398,42.36893],[-71.06948,42.36905],[-71.07795,42.35874],[-71.09304,42.35388],[-71.10432,42.3524],[-71.11246,42.3529],[-71.11652,42.35503],[-71.11769,42.36815],[-71.12417,42.36933],[-71.12861,42.37374],[-71.13272,42.3732],[-71.13197,42.36933],[-71.13915,42.3647],[-71.14367,42.36508],[-71.14427,42.36645],[-71.14101,42.36933],[-71.13999,42.37357],[-71.14393,42.37407],[-71.14363,42.37528],[-71.15437,42.37509],[-71.15623,42.38064],[-71.15505,42.3802],[-71.1552,42.38116],[-71.15777,42.38209],[-71.1604,42.38654],[-71.15789,42.38727],[-71.15711,42.39012],[-71.15845,42.39455],[-71.15206,42.40104],[-71.14359,42.39741],[-71.1363,42.40099],[-71.13463,42.40426],[-71.13457,42.40421]]]},"somerville":{"type":"Polygon","coordinates":[[[-71.12664,42.41815],[-71.12992,42.41333],[-71.12698,42.41231],[-71.12804,42.41071],[-71.11546,42.40512],[-71.11549,42.4029],[-71.11237,42.40023],[-71.10039,42.39622],[-71.09669,42.40045],[-71.09105,42.39837],[-71.08646,42.39946],[-71.07572,42.39531],[-71.07426,42.39056],[-71.08097,42.38232],[-71.0807,42.38104],[-71.07566,42.3802],[-71.07269,42.37322],[-71.10314,42.37433],[-71.11549,42.38504],[-71.11819,42.38801],[-71.11706,42.38957],[-71.12097,42.39371],[-71.12284,42.39224],[-71.13463,42.40426],[-71.13222,42.40952],[-71.13156,42.41684],[-71.12685,42.41816],[-71.12664,42.41815]]]},"boston":{"type":"Polygon","coordinates":[[[-71.07425,42.3905],[-71.06402,42.38361],[-71.06209,42.38523],[-71.06048,42.38489],[-71.06227,42.38343],[-71.05877,42.3849],[-71.04743,42.38242],[-71.0498,42.38165],[-71.04767,42.37991],[-71.05858,42.38124],[-71.04815,42.37922],[-71.04749,42.37692],[-71.04914,42.37805],[-71.04871,42.37522],[-71.05061,42.37512],[-71.04868,42.3734],[-71.0512,42.37326],[-71.04962,42.37189],[-71.0546,42.37441],[-71.05285,42.37245],[-71.06132,42.36961],[-71.06063,42.36724],[-71.05,42.36871],[-71.04876,42.36488],[-71.05088,42.36485],[-71.04817,42.36269],[-71.05076,42.36258],[-71.0479,42.36169],[-71.05073,42.36063],[-71.04766,42.36005],[-71.05061,42.35964],[-71.04845,42.35957],[-71.05031,42.35881],[-71.04921,42.35656],[-71.06121,42.34296],[-71.0448,42.35509],[-71.04097,42.35363],[-71.04274,42.35061],[-71.03998,42.35324],[-71.04083,42.34984],[-71.03774,42.35231],[-71.0376,42.34849],[-71.03421,42.35114],[-71.03475,42.34857],[-71.03212,42.35032],[-71.02324,42.34693],[-71.02559,42.34445],[-71.0219,42.3445],[-71.03846,42.34359],[-71.04184,42.33954],[-71.03986,42.33855],[-71.03896,42.34158],[-71.01415,42.342],[-71.00829,42.33595],[-71.01238,42.33384],[-71.01276,42.33781],[-71.01996,42.33817],[-71.0228,42.3346],[-71.01495,42.33058],[-71.02545,42.33266],[-71.03282,42.32876],[-71.04362,42.32896],[-71.0467,42.32693],[-71.04645,42.32392],[-71.0331,42.31646],[-71.03269,42.3134],[-71.03758,42.31029],[-71.04451,42.31426],[-71.04623,42.31311],[-71.04486,42.31013],[-71.04201,42.31001],[-71.04651,42.30445],[-71.04877,42.30779],[-71.05343,42.30635],[-71.04971,42.30216],[-71.04368,42.3024],[-71.04586,42.29599],[-71.04188,42.28932],[-71.04212,42.29337],[-71.03776,42.29083],[-71.04278,42.2771],[-71.0544,42.27702],[-71.05369,42.27182],[-71.06183,42.26721],[-71.06752,42.27151],[-71.08261,42.26864],[-71.08905,42.26977],[-71.09021,42.26665],[-71.09413,42.26713],[-71.1028,42.25979],[-71.11146,42.26077],[-71.11333,42.25899],[-71.10954,42.25541],[-71.10935,42.24799],[-71.12638,42.23916],[-71.1226,42.23444],[-71.13075,42.22791],[-71.14268,42.23598],[-71.14664,42.25576],[-71.15231,42.25834],[-71.15859,42.25515],[-71.17432,42.26718],[-71.17476,42.27584],[-71.18305,42.27585],[-71.19125,42.28299],[-71.1647,42.30383],[-71.15211,42.29459],[-71.1401,42.30217],[-71.12371,42.32272],[-71.11654,42.32394],[-71.11053,42.33533],[-71.11058,42.34044],[-71.10552,42.34381],[-71.10655,42.34979],[-71.12287,42.35176],[-71.12858,42.34983],[-71.15704,42.33039],[-71.16141,42.33372],[-71.16753,42.33336],[-71.16922,42.33807],[-71.16668,42.3401],[-71.17485,42.35034],[-71.17392,42.35347],[-71.16751,42.36008],[-71.1626,42.35851],[-71.13915,42.3647],[-71.13212,42.36915],[-71.13309,42.37274],[-71.13017,42.37396],[-71.12383,42.36916],[-71.11769,42.36815],[-71.11707,42.35587],[-71.11321,42.35312],[-71.09724,42.35319],[-71.07795,42.35874],[-71.06948,42.36905],[-71.06398,42.36893],[-71.07247,42.37266],[-71.07566,42.3802],[-71.0807,42.38104],[-71.07425,42.39055],[-71.07425,42.3905]]]}}};

function findDemoSchool(id) {
  if (!id || typeof DEMO_SCHOOLS === "undefined") return null;
  for (let i = 0; i < DEMO_SCHOOLS.length; i += 1) {
    if (DEMO_SCHOOLS[i].id === id) return DEMO_SCHOOLS[i];
  }
  return null;
}

function findDemoDistrict(id) {
  if (!id) return null;
  for (let i = 0; i < DEMO_DISTRICTS.length; i += 1) {
    if (DEMO_DISTRICTS[i].id === id) return DEMO_DISTRICTS[i];
  }
  return null;
}

function queryParam(name) {
  var value = null;
  try {
    var href = window.location.href || "";
    var search = window.location.search || "";
    if (!search && href.indexOf("?") !== -1) {
      search = href.slice(href.indexOf("?"));
      var hash = search.indexOf("#");
      if (hash !== -1) search = search.slice(0, hash);
    }
    value = new URLSearchParams(search).get(name);
    if (value) return decodeURIComponent(value);
  } catch (error) {
    value = null;
  }
  if (name === "school") {
    try {
      return localStorage.getItem("k12-selected-school");
    } catch (error) {
      return null;
    }
  }
  return null;
}

function rememberSchool(id) {
  try {
    if (id) localStorage.setItem("k12-selected-school", id);
  } catch (error) {}
}
