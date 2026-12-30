export const footerGuides = [
  "kucukcekmece-student-housing",
  "altinbas-university-housing",
  "monthly-or-semester",
] as const;
const campusGuides = [
  "istanbul-aydin-housing",
  "sabahattin-zaim-housing",
  "gelisim-university-housing",
  "beykent-university-housing",
  "istanbul-kultur-housing",
  "istanbul-arel-housing",
  "medipol-university-housing",
] as const;
const travelGuide = "european-istanbul-housing";
const bookingGuides = [
  "public-or-private-dorm",
  "student-housing-deposit",
  "student-housing-verification",
  "arabic-speaking-students-istanbul",
] as const;
export const guides = [
  ...footerGuides,
  "istanbul-student-housing-prices",
  "student-room-types",
  "book-before-arrival",
  "istanbul-student-living-costs",
  "residence-or-apartment",
  "international-student-housing",
  ...campusGuides,
  travelGuide,
  ...bookingGuides,
] as const;
type GuideSlug = (typeof guides)[number];
export const filters: Partial<Record<GuideSlug, string>> = {
  "kucukcekmece-student-housing": "?district=K%C3%BC%C3%A7%C3%BCk%C3%A7ekmece&gender=male",
  "altinbas-university-housing": "?university=Altinbas+University",
};

// Keep local advice tied to the university's actual campus or transport instructions.
export const guideSources: Partial<Record<GuideSlug, readonly string[]>> = {
  "istanbul-aydin-housing": [
    "https://study.aydin.edu.tr/contact-us/",
    "https://library.aydin.edu.tr/tr-tr/Documents/ogrenci-el-kitabi.pdf#page=64",
  ],
  "sabahattin-zaim-housing": ["https://www.izu.edu.tr/ulasim"],
  "gelisim-university-housing": [
    "https://gsf.gelisim.edu.tr/tr/akademik-icerik-ulasim",
    "https://gbs.gelisim.edu.tr/icerik/misafir-ogrenci-icin-pratik-bilgiler-1",
  ],
  "beykent-university-housing": [
    "https://www.beykent.edu.tr/docs/default-source/default-document-library/ogrenci-el-kitapcigi-compressed.pdf?sfvrsn=8f853dbe_0#page=32",
  ],
  "istanbul-kultur-housing": ["https://aday.iku.edu.tr/yerleskeler"],
  "istanbul-arel-housing": ["https://oryantasyon.arel.edu.tr/kampusu-tani"],
  "medipol-university-housing": [
    "https://www.medipol.edu.tr/universite/yerleskelerimiz",
    "https://suheylunver.medipol.edu.tr/ulasim/",
  ],
  "european-istanbul-housing": ["https://iett.istanbul/tr/"],
  "public-or-private-dorm": [
    "https://kygm.gsb.gov.tr/Sayfalar/2678/2388/sikca-sorulan-sorular-yurt.aspx",
  ],
  "student-housing-verification": [
    "https://consumer.ftc.gov/consumer-alerts/2024/07/avoiding-rental-listing-scams",
  ],
};

export function relatedGuides(slug: GuideSlug) {
  if (slug === travelGuide)
    return [...campusGuides, ...footerGuides.slice(0, 2), "istanbul-student-living-costs"] as const;
  if (campusGuides.some((campus) => campus === slug))
    return [
      travelGuide,
      "student-room-types",
      "book-before-arrival",
      "student-housing-deposit",
    ] as const;
  return guides.filter(
    (other) => other !== slug && !campusGuides.some((campus) => campus === other),
  );
}
