import type { LanguageCode } from "@/lib/types/domain";

export interface TriageStrings {
  appTitle: string;
  subtitle: string;
  locationLabel: string;
  pinNh16: string;
  refreshGps: string;
  offlineToggleLabel: string;
  onlineLabel: string;
  offlineLabel: string;
  sections: {
    avpu: string;
    bleeding: string;
    head: string;
    airway: string;
    vehicle: string;
    entrapment: string;
  };
  avpuOptions: [string, string, string, string];
  bleedingOptions: [string, string, string, string];
  headOptions: [string, string, string];
  helmetLabel: string;
  helmetYes: string;
  helmetNo: string;
  airwayNormal: string;
  airwayBlocked: string;
  vehicleOptions: [string, string, string, string, string];
  victimCountLabel: string;
  entrappedNo: string;
  entrappedYes: string;
  rahVeerOptIn: string;
  rahVeerDesc: string;
  submitOnline: string;
  generateSms: string;
  smsDrawerTitle: string;
  smsDrawerSubtitle: string;
  openSmsApp: string;
  copyPacket: string;
  copied: string;
  receiptTitle: string;
  firstAidTitle: string;
  newReport: string;
  firstAid: {
    pressure: { title: string; detail: string };
    spine: { title: string; detail: string };
    airway: { title: string; detail: string };
    general: { title: string; detail: string };
  };
}

export const TRIAGE_I18N: Record<LanguageCode, TriageStrings> = {
  en: {
    appTitle: "Field Trauma Triage",
    subtitle: "Offline-resilient 108/112 emergency dispatch packet",
    locationLabel: "GPS Position",
    pinNh16: "Set NH-16 Khordha Bypass Pin",
    refreshGps: "Refresh GPS",
    offlineToggleLabel: "Test 4G Data Loss (Offline SMS Mode)",
    onlineLabel: "DATA ONLINE",
    offlineLabel: "SMS FAILOVER",
    sections: {
      avpu: "1. Consciousness (AVPU)",
      bleeding: "2. Active Bleeding",
      head: "3. Head / Neck & Helmet",
      airway: "4. Breathing / Airway",
      vehicle: "5. Vehicle Class & Victims",
      entrapment: "6. Entrapment",
    },
    avpuOptions: ["Alert", "Voice", "Pain", "Unresponsive"],
    bleedingOptions: ["None", "Moderate", "Severe", "Massive"],
    headOptions: ["No Injury", "Suspected", "Severe"],
    helmetLabel: "Helmet Worn",
    helmetYes: "Helmet Yes",
    helmetNo: "No Helmet / NA",
    airwayNormal: "Airway Clear",
    airwayBlocked: "Airway Compromised",
    vehicleOptions: ["Pedestrian", "2-Wheeler", "3-Wheeler", "Car", "Heavy Veh."],
    victimCountLabel: "Victims",
    entrappedNo: "Not Trapped",
    entrappedYes: "Victim Entrapped",
    rahVeerOptIn: "Rah-Veer Good Samaritan Proof-of-Aid",
    rahVeerDesc: "Opt in for Section 134A timestamped receipt (salted hash only, no PII stored).",
    submitOnline: "Transmit Live Dispatch Alert",
    generateSms: "Generate 51-Char SMS Packet",
    smsDrawerTitle: "Offline GSM-7 SMS Packet",
    smsDrawerSubtitle: "Zero-data emergency transmission to 112/108 gateway",
    openSmsApp: "Open SMS App (112)",
    copyPacket: "Copy Packet",
    copied: "Copied",
    receiptTitle: "Rah-Veer Proof-of-Aid Receipt",
    firstAidTitle: "Immediate Field Actions",
    newReport: "Start New Triage Report",
    firstAid: {
      pressure: {
        title: "Apply Firm Direct Pressure",
        detail: "Press clean cloth firmly over active bleeding without removing soaked layers.",
      },
      spine: {
        title: "Do Not Move Head or Neck",
        detail: "Keep the helmet on and stabilize the neck in line unless breathing is blocked.",
      },
      airway: {
        title: "Clear Obstructed Airway",
        detail: "Check mouth for visible debris and use gentle jaw thrust without tilting the neck.",
      },
      general: {
        title: "Keep Victim Warm and Visible",
        detail: "Place warning markers 50m upstream on NH-16 and monitor breathing continuously.",
      },
    },
  },
  hi: {
    appTitle: "फील्ड ट्रॉमा ट्राइएज",
    subtitle: "ऑफलाइन सक्षम 108/112 आपातकालीन डिस्पैच पैकेट",
    locationLabel: "GPS स्थिति",
    pinNh16: "NH-16 खुर्दा बाईपास पिन सेट करें",
    refreshGps: "GPS रीफ्रेश करें",
    offlineToggleLabel: "4G डेटा हानि परीक्षण (ऑफलाइन SMS मोड)",
    onlineLabel: "डेटा ऑनलाइन",
    offlineLabel: "SMS फेलओवर",
    sections: {
      avpu: "1. चेतना स्तर (AVPU)",
      bleeding: "2. सक्रिय रक्तस्राव",
      head: "3. सिर / गर्दन और हेलमेट",
      airway: "4. श्वास / वायुमार्ग",
      vehicle: "5. वाहन प्रकार और घायल संख्या",
      entrapment: "6. वाहन में फंसाव",
    },
    avpuOptions: ["सजग (Alert)", "आवाज़ पर", "दर्द पर", "बेहोश"],
    bleedingOptions: ["नहीं", "मध्यम", "गंभीर", "अत्यधिक"],
    headOptions: ["चोट नहीं", "संदिग्ध", "गंभीर"],
    helmetLabel: "हेलमेट पहना था",
    helmetYes: "हेलमेट हाँ",
    helmetNo: "नहीं / लागू नहीं",
    airwayNormal: "वायुमार्ग साफ़",
    airwayBlocked: "वायुमार्ग अवरुद्ध",
    vehicleOptions: ["पैदल यात्री", "दोपहिया", "तिपहिया", "कार", "भारी वाहन"],
    victimCountLabel: "घायल",
    entrappedNo: "फंसा नहीं है",
    entrappedYes: "अंदर फंसा है",
    rahVeerOptIn: "राह-वीर नेक मददगार प्रमाण-पत्र",
    rahVeerDesc: "धारा 134A समय-मुद्रित रसीद के लिए सहमति दें (केवल हैश, कोई व्यक्तिगत डेटा नहीं)।",
    submitOnline: "लाइव डिस्पैच अलर्ट भेजें",
    generateSms: "51-अक्षर SMS पैकेट बनाएं",
    smsDrawerTitle: "ऑफलाइन GSM-7 SMS पैकेट",
    smsDrawerSubtitle: "बिना इंटरनेट 112/108 गेटवे पर आपातकालीन संदेश",
    openSmsApp: "SMS ऐप खोलें (112)",
    copyPacket: "पैकेट कॉपी करें",
    copied: "कॉपी हो गया",
    receiptTitle: "राह-वीर सहायता प्रमाण रसीद",
    firstAidTitle: "तत्काल प्राथमिक उपचार",
    newReport: "नई ट्राइएज रिपोर्ट शुरू करें",
    firstAid: {
      pressure: {
        title: "सीधा और मजबूत दबाव डालें",
        detail: "रक्तस्राव वाले स्थान पर साफ़ कपड़े से लगातार दबाव बनाए रखें।",
      },
      spine: {
        title: "सिर या गर्दन न हिलाएं",
        detail: "जब तक श्वास अवरुद्ध न हो, हेलमेट न उतारें और गर्दन स्थिर रखें।",
      },
      airway: {
        title: "वायुमार्ग साफ़ करें",
        detail: "मुंह में कोई अवरोध देखें और गर्दन मोड़े बिना हल्के से जबड़ा ऊपर करें।",
      },
      general: {
        title: "घायल को सुरक्षित और गर्म रखें",
        detail: "NH-16 पर 50 मीटर पहले चेतावनी संकेत लगाएं और सांस पर नज़र रखें।",
      },
    },
  },
  or: {
    appTitle: "ଫିଲ୍ଡ ଟ୍ରମା ଟ୍ରାଇଏଜ୍",
    subtitle: "ଅଫଲାଇନ ସକ୍ଷମ 108/112 ଜରୁରୀକାଳୀନ ଡିସ୍ପାଚ୍ ପ୍ୟାକେଟ",
    locationLabel: "GPS ଅବସ୍ଥିତି",
    pinNh16: "NH-16 ଖୋର୍ଦ୍ଧା ବାଇପାସ୍ ପିନ୍ ସେଟ୍ କରନ୍ତୁ",
    refreshGps: "GPS ରିଫ୍ରେସ୍",
    offlineToggleLabel: "4G ଡାଟା ବନ୍ଦ ପରୀକ୍ଷା (ଅଫଲାଇନ SMS ମୋଡ୍)",
    onlineLabel: "ଡାଟା ଅନଲାଇନ",
    offlineLabel: "SMS ଫେଲଓଭର୍",
    sections: {
      avpu: "1. ଚେତନା ସ୍ତର (AVPU)",
      bleeding: "2. ରକ୍ତସ୍ରାବ",
      head: "3. ମୁଣ୍ଡ / ବେକ ଓ ହେଲମେଟ୍",
      airway: "4. ଶ୍ୱାସ / ବାୟୁପଥ",
      vehicle: "5. ଗାଡ଼ି ପ୍ରକାର ଓ ଆହତ ସଂଖ୍ୟା",
      entrapment: "6. ଗାଡ଼ି ଭିତରେ ଫସିବା",
    },
    avpuOptions: ["ସଜାଗ (Alert)", "ଡାକିଲେ", "କଷ୍ଟରେ", "ଅଚେତ"],
    bleedingOptions: ["ନାହିଁ", "ମଧ୍ୟମ", "ଗୁରୁତର", "ଅତ୍ୟଧିକ"],
    headOptions: ["ଆଘାତ ନାହିଁ", "ସନ୍ଦେହଜନକ", "ଗୁରୁତର"],
    helmetLabel: "ହେଲମେଟ୍ ପିନ୍ଧିଥିଲେ",
    helmetYes: "ହେଲମେଟ୍ ହଁ",
    helmetNo: "ନାହିଁ / ପ୍ରଯୁଜ୍ୟ ନୁହେଁ",
    airwayNormal: "ଶ୍ୱାସପଥ ସଫା",
    airwayBlocked: "ଶ୍ୱାସପଥ ଅବରୋଧ",
    vehicleOptions: ["ପଥଚାରୀ", "ଦୁଇଚକିଆ", "ତିନିଚକିଆ", "କାର୍", "ଭାରୀ ଗାଡ଼ି"],
    victimCountLabel: "ଆହତ",
    entrappedNo: "ଫସି ନାହାଁନ୍ତି",
    entrappedYes: "ଭିତରେ ଫସିଛନ୍ତି",
    rahVeerOptIn: "ରାହ-ବୀର ସହାୟତା ପ୍ରମାଣପତ୍ର",
    rahVeerDesc: "ଧାରା 134A ସମୟ-ଚିହ୍ନିତ ରସିଦ ପାଇଁ ସମ୍ମତି (କେବଳ ହ୍ୟାଶ୍, ବ୍ୟକ୍ତିଗତ ତଥ୍ୟ ନାହିଁ)।",
    submitOnline: "ଲାଇଭ୍ ଡିସ୍ପାଚ୍ ଆଲର୍ଟ ପଠାନ୍ତୁ",
    generateSms: "51-ଅକ୍ଷର SMS ପ୍ୟାକେଟ ତିଆରି କରନ୍ତୁ",
    smsDrawerTitle: "ଅଫଲାଇନ GSM-7 SMS ପ୍ୟାକେଟ",
    smsDrawerSubtitle: "ବିନା ଇଣ୍ଟରନେଟ୍ 112/108 ଗେଟୱେକୁ ଜରୁରୀକାଳୀନ ବାର୍ତ୍ତା",
    openSmsApp: "SMS ଆପ୍ ଖୋଲନ୍ତୁ (112)",
    copyPacket: "କପି କରନ୍ତୁ",
    copied: "କପି ହେଲା",
    receiptTitle: "ରାହ-ବୀର ସହାୟତା ରସିଦ",
    firstAidTitle: "ତତ୍କାଳ ପ୍ରାଥମିକ ଚିକିତ୍ସା",
    newReport: "ନୂଆ ରିପୋର୍ଟ ଆରମ୍ଭ କରନ୍ତୁ",
    firstAid: {
      pressure: {
        title: "ସିଧା ଓ ଦୃଢ଼ ଚାପ ଦିଅନ୍ତୁ",
        detail: "ରକ୍ତସ୍ରାବ ସ୍ଥାନରେ ସଫା କପଡ଼ାରେ ଲଗାତାର ଚାପ ଦେଇ ଧରନ୍ତୁ।",
      },
      spine: {
        title: "ମୁଣ୍ଡ କିମ୍ବା ବେକ ହଲାନ୍ତୁ ନାହିଁ",
        detail: "ଶ୍ୱାସ ନ ଅଟକିବା ପର୍ଯ୍ୟନ୍ତ ହେଲମେଟ୍ ଖୋଲନ୍ତୁ ନାହିଁ ଓ ବେକ ସ୍ଥିର ରଖନ୍ତୁ।",
      },
      airway: {
        title: "ଶ୍ୱାସପଥ ସଫା କରନ୍ତୁ",
        detail: "ମୁହଁରେ କୌଣସି ଅବରୋଧ ଥିଲେ ସାବଧାନରେ ବାହାର କରନ୍ତୁ, ବେକ ମୋଡ଼ନ୍ତୁ ନାହିଁ।",
      },
      general: {
        title: "ଆହତଙ୍କୁ ସୁରକ୍ଷିତ ରଖନ୍ତୁ",
        detail: "NH-16 ରେ 50 ମିଟର ପୂର୍ବରୁ ସତର୍କ ସଙ୍କେତ ରଖନ୍ତୁ ଓ ଶ୍ୱାସ ନିରୀକ୍ଷଣ କରନ୍ତୁ।",
      },
    },
  },
};

export const VEHICLE_CLASS_LABELS = [
  "Pedestrian",
  "Two-Wheeler",
  "Three-Wheeler",
  "Car",
  "Heavy Vehicle",
] as const;

export const AVPU_LABELS = ["Alert", "Voice", "Pain", "Unresponsive"] as const;
export const BLEEDING_LABELS = ["None", "Moderate", "Severe", "Massive"] as const;
export const HEAD_INJURY_LABELS = ["None", "Suspected", "Severe"] as const;
