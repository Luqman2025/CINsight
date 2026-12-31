// CIN abbreviations, including historical jurisdictions. See README for sources.
export const states: Readonly<Record<string, string>> = {
  AN: 'Andaman and Nicobar Islands', AP: 'Andhra Pradesh', AR: 'Arunachal Pradesh',
  AS: 'Assam', BR: 'Bihar', CH: 'Chandigarh', CT: 'Chhattisgarh',
  DD: 'Daman and Diu', DL: 'Delhi', DN: 'Dadra and Nagar Haveli',
  GA: 'Goa', GJ: 'Gujarat', HP: 'Himachal Pradesh', HR: 'Haryana',
  JH: 'Jharkhand', JK: 'Jammu and Kashmir', KA: 'Karnataka', KL: 'Kerala',
  LD: 'Lakshadweep', MH: 'Maharashtra', ML: 'Meghalaya', MN: 'Manipur',
  MP: 'Madhya Pradesh', MZ: 'Mizoram', NL: 'Nagaland', OR: 'Odisha',
  PB: 'Punjab', PY: 'Puducherry', RJ: 'Rajasthan', SK: 'Sikkim',
  TG: 'Telangana', TN: 'Tamil Nadu', TR: 'Tripura', UP: 'Uttar Pradesh',
  UR: 'Uttarakhand', WB: 'West Bengal',
  // Additional variants in the Shah and Inspex guides.
  CG: 'Chhattisgarh', OD: 'Odisha', TS: 'Telangana', UT: 'Uttarakhand',
}

// ASI 2023–24 §3.3.3, supplemented with MCA's one person company class.
export const companyTypes: Readonly<Record<string, string>> = {
  PLC: 'Public limited',
  PTC: 'Private limited',
  OPC: 'One person company',
  GOI: 'Union government company',
  SGC: 'State government company',
  FLC: 'Foreign public limited (incorporated in India)',
  FTC: 'Foreign private limited (incorporated in India)',
  NPL: 'Nonprofit (Section 8 / former Section 25)',
  GAP: 'Guarantee and association (public)',
  GAT: 'Guarantee and association (private)',
  ULL: 'Unlimited liability (public)',
  ULT: 'Unlimited liability (private)',
}
