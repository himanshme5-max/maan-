export type CustomerReview = {
  id: string;
  name: string;
  rating: number;
  text: string;
  language: "en" | "pa" | "hi";
  source: "sample" | "google";
  date?: string;
};

export const SAMPLE_REVIEWS: CustomerReview[] = [
  {
    id: "shubhjeet-singh",
    name: "Shubhjeet Singh",
    rating: 5,
    text: "ਸਬਜ਼ੀਆਂ ਬਹੁਤ ਵਧੀਆ ਨੇ ਤੇ ਬਿਲਕੁਲ ਤਾਜ਼ੀਆਂ ਮਿਲੀਆਂ। ਘਰ ਸਾਰਿਆਂ ਨੂੰ ਪਸੰਦ ਆਈਆਂ",
    language: "pa",
    source: "sample",
  },
  {
    id: "anil-kumar-sharma",
    name: "Anil Kumar Sharma",
    rating: 4,
    text: "Sabziyan kaafi fresh thi aur quality bhi achi lagi. Delivery thodi aur fast ho sakti hai",
    language: "en",
    source: "sample",
  },
  {
    id: "neha-verma",
    name: "Neha Verma",
    rating: 5,
    text: "Really liked the freshness of the vegetables. The tomatoes were especially good.",
    language: "en",
    source: "sample",
  },
  {
    id: "sarabjit-singh",
    name: "Sarabjit Singh",
    rating: 5,
    text: "ਬਹੁਤ ਸੋਹਣਾ ਫਾਰਮ ਆ ਜੀ ਤੇ ਇੱਥੇ ਦੇ ਲੋਕ ਵੀ ਬਹੁਤ ਚੰਗੇ ਨੇ",
    language: "pa",
    source: "sample",
  },
  {
    id: "pooja-gupta",
    name: "Pooja Gupta",
    rating: 4,
    text: "सब्जियों की क्वालिटी काफी अच्छी है। खासकर गाजर और गोभी बहुत पसंद आई।",
    language: "hi",
    source: "sample",
  },
  {
    id: "rohit-mehta",
    name: "Rohit Mehta",
    rating: 5,
    text: "Visited the farm with my family. My kids loved seeing how vegetables are grown.",
    language: "en",
    source: "sample",
  },
  {
    id: "gurpreet-kaur",
    name: "Gurpreet Kaur",
    rating: 5,
    text: "ਘਰ ਵਰਗਾ ਮਾਹੌਲ ਤੇ ਬਹੁਤ ਵਧੀਆ ਸਬਜ਼ੀਆਂ। ਫਿਰ ਜ਼ਰੂਰ ਆਵਾਂਗੇ ਜੀ",
    language: "pa",
    source: "sample",
  },
  {
    id: "rakesh-kumar",
    name: "Rakesh Kumar",
    rating: 4,
    text: "Overall acha experience raha. Farm plot wala concept mujhe kaafi pasand aaya",
    language: "en",
    source: "sample",
  },
  {
    id: "simran-arora",
    name: "Simran Arora",
    rating: 5,
    text: "Fresh produce and very helpful people. Loved the farm visit.",
    language: "en",
    source: "sample",
  },
];

