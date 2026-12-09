export type ContactChannel = { label: string; href: string };

export type ClientContact = {
  address: string;
  methods: ContactChannel[];
  whatsApp?: string;
};

export type ClientProject = {
  title: string;
  detail: string;
  before: string;
  after: string;
  captions: string[];
  comparison: boolean;
  illustrative: boolean;
};

export type ClientProfile = {
  key: string;
  id: string;
  name: string;
  wordmark: string;
  title: string;
  logo: string | null;
  project: ClientProject;
  serviceList: string;
  serviceSummary?: string;
  cards: { title: string; image: string; item: string; detail: string }[];
  expanded: boolean;
  prices: string[][];
  priceNote: string;
  materials: string[];
  businessTitle: string;
  businessCopy: string;
  business: boolean;
  conditions: string;
  warranty: string | null;
  review: { author: string; quote: string } | null;
  contact: ClientContact;
  primaryIntent: string;
  intents: string[];
  formItems: string[];
};
