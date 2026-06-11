import { logger } from "./logger";

const OVERPASS_ENDPOINTS = [
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  "https://overpass.openstreetmap.fr/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass-api.de/api/interpreter",
];

const CITY_BBOXES: Record<string, string> = {
  // India
  "bangalore": "12.7341,77.3791,13.1736,77.8242",
  "bengaluru": "12.7341,77.3791,13.1736,77.8242",
  "mumbai": "18.8927,72.7756,19.2684,73.0183",
  "delhi": "28.4041,76.8385,28.8834,77.3491",
  "new delhi": "28.4041,76.8385,28.8834,77.3491",
  "chennai": "12.8231,80.0698,13.2517,80.3342",
  "hyderabad": "17.2403,78.2635,17.6019,78.6433",
  "pune": "18.4196,73.7282,18.6414,74.0137",
  "kolkata": "22.4155,88.2266,22.6561,88.4841",
  "ahmedabad": "22.9078,72.4563,23.1367,72.6949",
  "surat": "21.0874,72.7389,21.2790,72.9296",
  "jaipur": "26.7680,75.6875,27.0600,75.9618",
  "lucknow": "26.7400,80.8045,26.9800,81.0445",
  "kochi": "9.8727,76.2108,10.1070,76.4084",
  "coimbatore": "10.8728,76.9145,11.0978,77.1395",
  "agra": "27.0756,77.9497,27.2564,78.1307",
  "hubli": "15.2773,75.0564,15.4246,75.2491",

  // USA
  "new york": "40.4774,-74.2591,40.9176,-73.7004",
  "los angeles": "33.7037,-118.6682,34.3373,-118.1553",
  "chicago": "41.6445,-87.9401,42.0230,-87.5237",
  "houston": "29.5230,-95.7835,30.1107,-95.0681",
  "dallas": "32.6178,-96.9993,33.0168,-96.5594",
  "phoenix": "33.2901,-112.3243,33.9123,-111.9258",
  "miami": "25.5584,-80.6731,25.9776,-80.1186",
  "seattle": "47.3575,-122.4594,47.7343,-122.2361",
  "atlanta": "33.5527,-84.5769,33.8879,-84.2891",
  "boston": "42.2279,-71.1912,42.3968,-70.9604",
  "philadelphia": "39.8671,-75.2803,40.1379,-74.9557",
  "san francisco": "37.6879,-122.5304,37.8324,-122.3477",
  "denver": "39.6143,-105.1099,39.9142,-104.5997",
  "las vegas": "36.0085,-115.3253,36.3718,-114.9633",
  "san diego": "32.5343,-117.2827,33.1144,-116.9051",
  "minneapolis": "44.8896,-93.3290,45.0508,-93.1944",
  "portland": "45.4323,-122.8367,45.6523,-122.4726",

  // UK & Ireland
  "london": "51.2868,0.0039,51.6919,0.3340",
  "manchester": "53.3411,-2.3416,53.5471,-2.1086",
  "birmingham": "52.3870,-1.9862,52.5870,-1.7462",
  "glasgow": "55.7727,-4.4086,55.9727,-4.0286",
  "edinburgh": "55.8620,-3.3935,56.0620,-3.0635",
  "leeds": "53.6920,-1.7440,53.9520,-1.4040",
  "liverpool": "53.3180,-3.0970,53.5180,-2.8570",
  "bristol": "51.3557,-2.7213,51.5557,-2.4813",
  "dublin": "53.2748,-6.4147,53.4101,-6.0985",

  // Continental Europe
  "paris": "48.7157,2.0877,49.0022,2.5754",
  "berlin": "52.3386,13.0902,52.6755,13.7611",
  "amsterdam": "52.2783,4.7285,52.4315,5.0793",
  "rome": "41.6560,12.3407,42.0122,12.7040",
  "madrid": "40.2936,-3.8889,40.6438,-3.5226",
  "barcelona": "41.2972,2.0524,41.4962,2.2985",
  "vienna": "48.1180,16.1827,48.3231,16.5773",
  "prague": "49.9419,14.2248,50.1773,14.7072",
  "warsaw": "52.0985,20.8510,52.3680,21.2711",
  "munich": "48.0615,11.3606,48.2481,11.7229",
  "milan": "45.3920,9.0388,45.5368,9.2786",
  "brussels": "50.7969,4.2500,50.9280,4.4801",
  "stockholm": "59.2026,17.7534,59.5085,18.2395",
  "frankfurt": "50.0166,8.5720,50.2279,8.8171",
  "zurich": "47.3025,8.4498,47.4348,8.6463",
  "lisbon": "38.6925,-9.2315,38.8020,-9.0856",
  "athens": "37.9148,23.6040,38.0648,23.8040",
  "budapest": "47.3498,18.9182,47.6298,19.2382",
  "bucharest": "44.3130,25.9700,44.5630,26.2700",
  "copenhagen": "55.5500,12.2000,55.8000,12.7000",
  "helsinki": "60.0820,24.7330,60.3520,25.1830",
  "oslo": "59.7952,10.4952,60.0952,10.9952",

  // Middle East & Gulf
  "dubai": "25.0021,55.0074,25.3925,55.5780",
  "abu dhabi": "24.2680,54.3580,24.6480,54.7580",
  "riyadh": "24.5260,46.4980,24.9260,46.9780",
  "jeddah": "21.3440,39.0660,21.7440,39.4660",
  "doha": "25.1800,51.4000,25.4200,51.6400",
  "kuwait city": "29.2630,47.8810,29.5030,48.1210",
  "muscat": "23.4520,58.2580,23.7920,58.5980",

  // Southeast Asia
  "singapore": "1.1304,103.6230,1.4662,104.0945",
  "kuala lumpur": "3.0134,101.5483,3.3054,101.8403",
  "jakarta": "-6.3691,106.6700,-6.0491,107.0400",
  "manila": "14.3590,120.8610,14.7890,121.1210",
  "bangkok": "13.5410,100.3290,13.9710,100.7990",
  "ho chi minh city": "10.5260,106.5520,10.9260,106.8920",
  "hanoi": "20.9050,105.6380,21.2250,106.0180",

  // Australasia
  "sydney": "-34.1733,150.5209,-33.5781,151.3430",
  "melbourne": "-37.9714,144.5934,-37.5622,145.5126",
  "brisbane": "-27.7672,152.6659,-27.2672,153.1659",
  "perth": "-32.2522,115.6174,-31.7522,116.1174",
  "auckland": "-36.9880,174.6440,-36.7180,174.9140",

  // Canada
  "toronto": "43.5805,-79.6392,43.8555,-79.1155",
  "vancouver": "49.1952,-123.2712,49.3752,-123.0212",
  "montreal": "45.4092,-73.9749,45.7092,-73.4749",
  "calgary": "50.8422,-114.4217,51.2422,-113.8217",

  // Africa
  "nairobi": "-1.4440,36.6500,-1.1640,36.9300",
  "lagos": "6.4065,3.0650,6.7065,3.4650",
  "cairo": "29.9450,31.1660,30.2450,31.4660",
  "johannesburg": "-26.3520,27.8510,-26.0520,28.1510",
  "cape town": "-34.2560,18.3380,-33.7560,18.9380",
};

interface RawFeature {
  tags?: Record<string, string>;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
}

function getBbox(city: string, country: string, customBbox?: string): string {
  if (customBbox) return customBbox;
  const key = city.toLowerCase();
  return CITY_BBOXES[key] || "";
}

function buildQuery(bbox: string): string {
  return `[out:json][timeout:30];
(
  node["name"]["amenity"](${bbox});
  node["name"]["office"](${bbox});
  node["name"]["shop"](${bbox});
  node["name"]["craft"](${bbox});
  way["name"]["amenity"](${bbox});
  way["name"]["office"](${bbox});
  way["name"]["shop"](${bbox});
);
out body qt;`;
}

export interface ScrapedBusiness {
  name: string;
  phone: string | null;
  address: string | null;
  website: string | null;
  rating: number | null;
  source: string;
  city: string;
  country: string;
  category: string;
}

export async function scrapeCity(
  city: string,
  country: string,
  customBbox?: string,
): Promise<ScrapedBusiness[]> {
  const bbox = getBbox(city, country, customBbox);
  if (!bbox) {
    logger.warn({ city }, "No bbox for city, returning empty");
    return [];
  }

  const query = buildQuery(bbox);

  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const resp = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent": "SigmaLeads/1.0 (lead-generation-tool)",
          "Accept": "application/json, */*",
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: AbortSignal.timeout(45_000),
      });

      if (!resp.ok) {
        logger.warn({ endpoint, status: resp.status }, "Overpass returned non-OK");
        continue;
      }

      const data = await resp.json() as { elements?: RawFeature[] };
      const elements = data.elements || [];

      const results: ScrapedBusiness[] = [];
      const seenNames = new Set<string>();

      for (const el of elements) {
        const tags = el.tags || {};
        const name = tags["name"];
        if (!name || seenNames.has(name.toLowerCase())) continue;
        seenNames.add(name.toLowerCase());

        const phone = tags["phone"] || tags["contact:phone"] || null;
        const website = tags["website"] || tags["contact:website"] || tags["url"] || null;
        const street = tags["addr:street"] || "";
        const housenumber = tags["addr:housenumber"] || "";
        const suburb = tags["addr:suburb"] || tags["addr:city"] || "";
        const address = [housenumber, street, suburb].filter(Boolean).join(", ") || null;
        const category = tags["amenity"] || tags["office"] || tags["shop"] || tags["craft"] || "business";

        results.push({
          name,
          phone: phone || null,
          address: address || null,
          website: website || null,
          rating: null,
          source: "openstreetmap",
          city,
          country,
          category,
        });
      }

      logger.info({ city, count: results.length }, "Overpass scrape complete");
      return results;
    } catch (err) {
      logger.warn({ endpoint, err }, "Overpass endpoint failed");
    }
  }

  logger.error({ city }, "All Overpass endpoints failed");
  return [];
}
