import type { LanguageCode } from "@/lib/types/domain";

export const LANGUAGE_OPTIONS: ReadonlyArray<{
  code: LanguageCode;
  nativeLabel: string;
  englishName: string;
}> = [
  { code: "en", nativeLabel: "English", englishName: "English" },
  { code: "or", nativeLabel: "ଓଡ଼ିଆ", englishName: "Odia" },
  { code: "hi", nativeLabel: "हिंदी", englishName: "Hindi" },
  { code: "bn", nativeLabel: "বাংলা", englishName: "Bengali" },
  { code: "te", nativeLabel: "తెలుగు", englishName: "Telugu" },
  { code: "ta", nativeLabel: "தமிழ்", englishName: "Tamil" },
  { code: "mr", nativeLabel: "मराठी", englishName: "Marathi" },
  { code: "kn", nativeLabel: "ಕನ್ನಡ", englishName: "Kannada" },
];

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
    subtitle: "Fast emergency report for 108 / 112 ambulance dispatch — works offline",
    locationLabel: "Incident Location",
    pinNh16: "NH-16 Bypass",
    refreshGps: "Use My GPS",
    offlineToggleLabel: "Test offline SMS mode",
    onlineLabel: "Online — Live Sync",
    offlineLabel: "Offline — SMS Backup",
    sections: {
      avpu: "Patient Responsiveness",
      bleeding: "Visible Bleeding",
      head: "Head, Neck & Helmet",
      airway: "Breathing",
      vehicle: "Vehicle & Number of Injured",
      entrapment: "Trapped in Vehicle",
    },
    avpuOptions: ["Awake & Alert", "Responds to Voice", "Responds to Pain", "Unresponsive"],
    bleedingOptions: ["No Bleeding", "Minor Bleeding", "Heavy Bleeding", "Severe / Uncontrolled"],
    headOptions: ["No Head Injury", "Possible Injury", "Severe Injury"],
    helmetLabel: "Helmet Worn",
    helmetYes: "Wearing Helmet",
    helmetNo: "No Helmet / N/A",
    airwayNormal: "Breathing Normally",
    airwayBlocked: "Blocked / Struggling",
    vehicleOptions: ["Pedestrian", "2-Wheeler", "3-Wheeler", "Car", "Heavy Vehicle"],
    victimCountLabel: "Injured People",
    entrappedNo: "Not Trapped",
    entrappedYes: "Trapped",
    rahVeerOptIn: "Good Samaritan Receipt",
    rahVeerDesc: "Anonymous timestamped record under Section 134A. No personal data stored.",
    submitOnline: "Send Emergency Alert",
    generateSms: "Open Offline SMS Backup",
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
        detail: "Place warning markers 50m upstream and monitor breathing continuously.",
      },
    },
  },
  hi: {
    appTitle: "फील्ड ट्रॉमा ट्राइएज",
    subtitle: "ऑफलाइन सक्षम 108/112 आपातकालीन डिस्पैच पैकेट",
    locationLabel: "GPS स्थिति",
    pinNh16: "हाईवे बाईपास पिन सेट करें",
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
    avpuOptions: ["सजग", "आवाज़ पर", "दर्द पर", "बेहोश"],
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
        detail: "50 मीटर पहले चेतावनी संकेत लगाएं और सांस पर नज़र रखें।",
      },
    },
  },
  or: {
    appTitle: "ଫିଲ୍ଡ ଟ୍ରମା ଟ୍ରାଇଏଜ୍",
    subtitle: "ଅଫଲାଇନ ସକ୍ଷମ 108/112 ଜରୁରୀକାଳୀନ ଡିସ୍ପାଚ୍ ପ୍ୟାକେଟ",
    locationLabel: "GPS ଅବସ୍ଥିତି",
    pinNh16: "ହାଇୱେ ବାଇପାସ୍ ପିନ୍ ସେଟ୍ କରନ୍ତୁ",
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
    avpuOptions: ["ସଜାଗ", "ଡାକିଲେ", "କଷ୍ଟରେ", "ଅଚେତ"],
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
        detail: "50 ମିଟର ପୂର୍ବରୁ ସତର୍କ ସଙ୍କେତ ରଖନ୍ତୁ ଓ ଶ୍ୱାସ ନିରୀକ୍ଷଣ କରନ୍ତୁ।",
      },
    },
  },
  ta: {
    appTitle: "கள விபத்து அவசர மதிப்பீடு",
    subtitle: "இணையமில்லா 108/112 அவசர தகவல் பொதி",
    locationLabel: "GPS இருப்பிடம்",
    pinNh16: "நெடுஞ்சாலை முனை பின் செய்",
    refreshGps: "GPS புதுப்பி",
    offlineToggleLabel: "4G தரவு இழப்பு சோதனை (ஆஃப்லைன் SMS)",
    onlineLabel: "தரவு இணைப்பு",
    offlineLabel: "SMS மாற்று வழி",
    sections: {
      avpu: "1. சுயநினைவு நிலை (AVPU)",
      bleeding: "2. ரத்தப்போக்கு",
      head: "3. தலை / கழுத்து மற்றும் ஹெல்மெட்",
      airway: "4. சுவாசம் / காற்றுப்பாதை",
      vehicle: "5. வாகன வகை & காயமடைந்தோர்",
      entrapment: "6. சிக்கிக் கொள்ளுதல்",
    },
    avpuOptions: ["விழிப்பு", "குரலுக்கு", "வலிக்கு", "மயக்கம்"],
    bleedingOptions: ["இல்லை", "மிதமானது", "தீவிரம்", "அதிகம்"],
    headOptions: ["காயம் இல்லை", "சந்தேகம்", "தீவிரம்"],
    helmetLabel: "ஹெல்மெட் அணிந்திருந்தார்",
    helmetYes: "ஹெல்மெட் ஆம்",
    helmetNo: "இல்லை / பொருந்தாது",
    airwayNormal: "சுவாசப்பாதை தெளிவு",
    airwayBlocked: "சுவாசத் தடை",
    vehicleOptions: ["பாதசாரி", "இருசக்கரம்", "மூன்று சக்கரம்", "கார்", "கனரக வாகனம்"],
    victimCountLabel: "காயமடைந்தோர்",
    entrappedNo: "சிக்கவில்லை",
    entrappedYes: "உள்ளே சிக்கியுள்ளார்",
    rahVeerOptIn: "ராஹ்-வீர் உதவியாளர் சான்று",
    rahVeerDesc: "பிரிவு 134A நேரமுத்திரை ரசீதுக்கு ஒப்புதல் (ஹேஷ் மட்டும், தனிப்பட்ட தரவு இல்லை).",
    submitOnline: "நேரலை அவசர எச்சரிக்கை அனுப்பு",
    generateSms: "51-எழுத்து SMS பொதி உருவாக்கு",
    smsDrawerTitle: "ஆஃப்லைன் GSM-7 SMS பொதி",
    smsDrawerSubtitle: "இணையமில்லா 112/108 அவசர செய்தி",
    openSmsApp: "SMS செயலி திற (112)",
    copyPacket: "நகலெடு",
    copied: "நகலெடுக்கப்பட்டது",
    receiptTitle: "ராஹ்-வீர் உதவிச் சான்று",
    firstAidTitle: "உடனடி முதலுதவி நடவடிக்கைகள்",
    newReport: "புதிய அறிக்கை தொடங்கு",
    firstAid: {
      pressure: {
        title: "நேரடியாக உறுதியாக அழுத்தவும்",
        detail: "ரத்தம் வடியும் இடத்தில் சுத்தமான துணியால் தொடர்ந்து அழுத்தம் கொடுக்கவும்.",
      },
      spine: {
        title: "தலை அல்லது கழுத்தை அசைக்காதீர்கள்",
        detail: "சுவாசத் தடை இல்லாதவரை ஹெல்மெட்டை அகற்றாமல் கழுத்தை நிலையாக வைக்கவும்.",
      },
      airway: {
        title: "சுவாசப்பாதையைத் தெளிவுபடுத்தவும்",
        detail: "வாயில் உள்ள தடையை நீக்கி, கழுத்தை வளைக்காமல் தாடையை மெதுவாக உயர்த்தவும்.",
      },
      general: {
        title: "பாதுகாப்பாகவும் வெதுவெதுப்பாகவும் வைக்கவும்",
        detail: "50 மீட்டர் முன் எச்சரிக்கை சின்னத்தை வைத்து சுவாசத்தைக் கண்காணிக்கவும்.",
      },
    },
  },
  ml: {
    appTitle: "ഫീൽഡ് ട്രോമ ട്രയാജ്",
    subtitle: "ഓഫ്‌ലൈൻ 108/112 അടിയന്തര ഡിസ്പാച്ച് പാക്കറ്റ്",
    locationLabel: "GPS സ്ഥാനം",
    pinNh16: "ഹൈവേ ബൈപ്പാസ് പിൻ സജ്ജമാക്കുക",
    refreshGps: "GPS പുതുക്കുക",
    offlineToggleLabel: "4G ഡാറ്റ നഷ്ട പരീക്ഷണം (ഓഫ്‌ലൈൻ SMS)",
    onlineLabel: "ഡാറ്റ ഓൺലൈൻ",
    offlineLabel: "SMS ബാക്കപ്പ്",
    sections: {
      avpu: "1. ബോധനില (AVPU)",
      bleeding: "2. രക്തസ്രാവം",
      head: "3. തല / കഴുത്ത് & ഹെൽമെറ്റ്",
      airway: "4. ശ്വാസം / ശ്വാസനാളം",
      vehicle: "5. വാഹന വിഭാഗവും പരിക്കേറ്റവരും",
      entrapment: "6. വാഹനത്തിൽ കുടുങ്ങിയോ",
    },
    avpuOptions: ["ജാഗ്രത", "ശബ്ദത്തിന്", "വേദനയ്ക്ക്", "അബോധാവസ്ഥ"],
    bleedingOptions: ["ഇല്ല", "മിതമായത്", "ഗുരുതരം", "അമിതം"],
    headOptions: ["പരിക്കില്ല", "സംശയം", "ഗുരുതരം"],
    helmetLabel: "ഹെൽമെറ്റ് ധരിച്ചിരുന്നോ",
    helmetYes: "ഹെൽമെറ്റ് ഉണ്ട്",
    helmetNo: "ഇല്ല / ബാധകമല്ല",
    airwayNormal: "ശ്വാസനാളം വ്യക്തമാണ്",
    airwayBlocked: "ശ്വാസതടസ്സം",
    vehicleOptions: ["കാൽനട", "ഇരുചക്രം", "മുച്ചക്രം", "കാർ", "ഭാരവാഹനം"],
    victimCountLabel: "പരിക്കേറ്റവർ",
    entrappedNo: "കുടുങ്ങിയിട്ടില്ല",
    entrappedYes: "ഉള്ളിൽ കുടുങ്ങി",
    rahVeerOptIn: "രാഹ്-വീർ സഹായ സാക്ഷ്യപത്രം",
    rahVeerDesc: "വകുപ്പ് 134A സമയമുദ്ര രസീതിന് സമ്മതം (ഹാഷ് മാത്രം, വ്യക്തിഗത വിവരങ്ങളില്ല).",
    submitOnline: "തത്സമയ ഡിസ്പാച്ച് അലേർട്ട് അയക്കുക",
    generateSms: "51-അക്ഷര SMS പാക്കറ്റ് നിർമ്മിക്കുക",
    smsDrawerTitle: "ഓഫ്‌ലൈൻ GSM-7 SMS പാക്കറ്റ്",
    smsDrawerSubtitle: "ഇന്റർനെറ്റില്ലാതെ 112/108 ഗേറ്റ്‌വേയിലേക്ക് അടിയന്തര സന്ദേശം",
    openSmsApp: "SMS ആപ്പ് തുറക്കുക (112)",
    copyPacket: "പകർത്തുക",
    copied: "പകർത്തി",
    receiptTitle: "രാഹ്-വീർ സഹായ രസീത്",
    firstAidTitle: "അടിയന്തര പ്രഥമശുശ്രൂഷ",
    newReport: "പുതിയ റിപ്പോർട്ട് തുടങ്ങുക",
    firstAid: {
      pressure: {
        title: "നേരിട്ട് ഉറച്ച സമ്മർദ്ദം നൽകുക",
        detail: "രക്തസ്രാവമുള്ള ഭാഗത്ത് വൃത്തിയുള്ള തുണി ഉപയോഗിച്ച് തുടർച്ചയായി അമർത്തുക.",
      },
      spine: {
        title: "തലയോ കഴുത്തോ അനക്കരുത്",
        detail: "ശ്വാസതടസ്സമില്ലെങ്കിൽ ഹെൽമെറ്റ് മാറ്റാതെ കഴുത്ത് സ്ഥിരമായി പിടിക്കുക.",
      },
      airway: {
        title: "ശ്വാസനാളം വൃത്തിയാക്കുക",
        detail: "വായിൽ തടസ്സമുണ്ടോ എന്ന് പരിശോധിക്കുക; കഴുത്ത് വളയ്ക്കാതെ താടി ഉയർത്തുക.",
      },
      general: {
        title: "പരിക്കേറ്റയാളെ സുരക്ഷിതമാക്കുക",
        detail: "50 മീറ്റർ മുമ്പ് മുന്നറിയിപ്പ് ചിഹ്നം വെച്ച് ശ്വാസഗതി നിരീക്ഷിക്കുക.",
      },
    },
  },
  te: {
    appTitle: "ఫీల్డ్ ట్రామా ట్రయాజ్",
    subtitle: "ఆఫ్‌లైన్ 108/112 అత్యవసర డిస్పాచ్ ప్యాకెట్",
    locationLabel: "GPS స్థానం",
    pinNh16: "హైవే బైపాస్ పిన్ సెట్ చేయండి",
    refreshGps: "GPS రిఫ్రెష్",
    offlineToggleLabel: "4G డేటా నష్ట పరీక్ష (ఆఫ్‌లైన్ SMS)",
    onlineLabel: "డేటా ఆన్‌లైన్",
    offlineLabel: "SMS బ్యాకప్",
    sections: {
      avpu: "1. స్పృహ స్థాయి (AVPU)",
      bleeding: "2. రక్తస్రావం",
      head: "3. తల / మెడ & హెల్మెట్",
      airway: "4. శ్వాస / వాయుమార్గం",
      vehicle: "5. వాహనం & గాయపడినవారు",
      entrapment: "6. వాహనంలో ఇరుక్కుపోవడం",
    },
    avpuOptions: ["అప్రమత్తం", "మాటకు", "నొప్పికి", "అపస్మారకం"],
    bleedingOptions: ["లేదు", "మధ్యస్థం", "తీవ్రం", "అత్యధికం"],
    headOptions: ["గాయం లేదు", "అనుమానం", "తీవ్రం"],
    helmetLabel: "హెల్మెట్ ధరించారా",
    helmetYes: "హెల్మెట్ అవును",
    helmetNo: "లేదు / వర్తించదు",
    airwayNormal: "శ్వాస స్పష్టం",
    airwayBlocked: "శ్వాస అడ్డంకి",
    vehicleOptions: ["పాదచారి", "ద్విచక్ర", "త్రిచక్ర", "కారు", "భారీ వాహనం"],
    victimCountLabel: "గాయపడినవారు",
    entrappedNo: "ఇరుక్కోలేదు",
    entrappedYes: "లోపల ఇరుక్కున్నారు",
    rahVeerOptIn: "రాహ్-వీర్ సహాయ ధృవీకరణ",
    rahVeerDesc: "సెక్షన్ 134A రసీదుకు సమ్మతి (హ్యాష్ మాత్రమే, వ్యక్తిగత వివరాలు నిల్వ చేయబడవు).",
    submitOnline: "లైవ్ డిస్పాచ్ అలర్ట్ పంపండి",
    generateSms: "51-అక్షరాల SMS ప్యాకెట్ తయారు చేయండి",
    smsDrawerTitle: "ఆఫ్‌లైన్ GSM-7 SMS ప్యాకెట్",
    smsDrawerSubtitle: "ఇంటర్నెట్ లేకుండా 112/108 గేట్‌వేకు అత్యవసర సందేశం",
    openSmsApp: "SMS యాప్ తెరవండి (112)",
    copyPacket: "కాపీ చేయండి",
    copied: "కాపీ అయింది",
    receiptTitle: "రాహ్-వీర్ సహాయ రసీదు",
    firstAidTitle: "తక్షణ ప్రథమ చికిత్స",
    newReport: "కొత్త నివేదిక ప్రారంభించండి",
    firstAid: {
      pressure: {
        title: "నేరుగా గట్టిగా ఒತ್ತి పట్టుకోండి",
        detail: "రక్తస్రావం ఉన్న చోట శుభ్రమైన గుడ్డతో నిరంతర ఒత్తిడి ఉంచండి.",
      },
      spine: {
        title: "తల లేదా మెడ కదపకండి",
        detail: "శ్వాస అడ్డంకి లేనంతవరకు హెల్మెట్ తీయకుండా మెడను స్థిరంగా ఉంచండి.",
      },
      airway: {
        title: "వాయుమార్గాన్ని శుభ్రపరచండి",
        detail: "నోటిలో అడ్డంకిని తొలగించి, మెడ వంచకుండా దవడను సున్నితంగా ఎత్తండి.",
      },
      general: {
        title: "సురక్షితంగా ఉంచి శ్వాస గమనించండి",
        detail: "50 మీటర్ల ముందు హెచ్చరిక సంకేతం ఉంచి శ్వాసను గమనిస్తూ ఉండండి.",
      },
    },
  },
  kn: {
    appTitle: "ಫೀಲ್ಡ್ ಟ್ರಾಮಾ ಟ್ರಯಾಜ್",
    subtitle: "ಆಫ್‌ಲೈನ್ 108/112 ತುರ್ತು ಡಿಸ್ಪ್ಯಾಚ್ ಪ್ಯಾಕೆಟ್",
    locationLabel: "GPS ಸ್ಥಳ",
    pinNh16: "ಹೈವೇ ಬೈಪಾಸ್ ಪಿನ್ ಹೊಂದಿಸಿ",
    refreshGps: "GPS ರಿಫ್ರೆಶ್",
    offlineToggleLabel: "4G ಡೇಟಾ ನಷ್ಟ ಪರೀಕ್ಷೆ (ಆಫ್‌ಲೈನ್ SMS)",
    onlineLabel: "ಡೇಟಾ ಆನ್‌ಲೈನ್",
    offlineLabel: "SMS ಬ್ಯಾಕಪ್",
    sections: {
      avpu: "1. ಪ್ರಜ್ಞೆಯ ಸ್ಥಿತಿ (AVPU)",
      bleeding: "2. ರಕ್ತಸ್ರಾವ",
      head: "3. ತಲೆ / ಕುತ್ತಿಗೆ & ಹೆಲ್ಮೆಟ್",
      airway: "4. ಉಸಿರಾಟ / ವಾಯುಮಾರ್ಗ",
      vehicle: "5. ವಾಹನ ವಿಧ & ಗಾಯಾಳುಗಳು",
      entrapment: "6. ವಾಹನದಲ್ಲಿ ಸಿಲುಕುವಿಕೆ",
    },
    avpuOptions: ["ಎಚ್ಚರ", "ಧ್ವನಿಗೆ", "ನೋವಿಗೆ", "ಪ್ರಜ್ಞಾಹೀನ"],
    bleedingOptions: ["ಇಲ್ಲ", "ಮಧ್ಯಮ", "ಗಂಭೀರ", "ಅತಿ ಹೆಚ್ಚು"],
    headOptions: ["ಗಾಯವಿಲ್ಲ", "ಶಂಕೆ", "ಗಂಭೀರ"],
    helmetLabel: "ಹೆಲ್ಮೆಟ್ ಧರಿಸಿದ್ದರಾ",
    helmetYes: "ಹೆಲ್ಮೆಟ್ ಹೌದು",
    helmetNo: "ಇಲ್ಲ / ಅನ್ವಯಿಸದು",
    airwayNormal: "ಉಸಿರಾಟ ಸರಿಯಾಗಿದೆ",
    airwayBlocked: "ಉಸಿರಾಟ ತಡೆ",
    vehicleOptions: ["ಪಾದಚಾರಿ", "ದ್ವಿಚಕ್ರ", "ತ್ರಿಚಕ್ರ", "ಕಾರು", "ಭಾರೀ ವಾಹನ"],
    victimCountLabel: "ಗಾಯಾಳುಗಳು",
    entrappedNo: "ಸಿಲುಕಿಲ್ಲ",
    entrappedYes: "ಒಳಗೆ ಸಿಲುಕಿದ್ದಾರೆ",
    rahVeerOptIn: "ರಾಹ್-ವೀರ್ ಸಹಾಯ ಪ್ರಮಾಣಪತ್ರ",
    rahVeerDesc: "ವಿಭಾಗ 134A ರಸೀದಿಗೆ ಸಮ್ಮತಿ (ಹ್ಯಾಶ್ ಮಾತ್ರ, ವೈಯಕ್ತಿಕ ಡೇಟಾ ಸಂಗ್ರಹಿಸುವುದಿಲ್ಲ).",
    submitOnline: "ಲೈವ್ ಡಿಸ್ಪ್ಯಾಚ್ ಎಚ್ಚರಿಕೆ ಕಳುಹಿಸಿ",
    generateSms: "51-ಅಕ್ಷರ SMS ಪ್ಯಾಕೆಟ್ ರಚಿಸಿ",
    smsDrawerTitle: "ಆಫ್‌ಲೈನ್ GSM-7 SMS ಪ್ಯಾಕೆಟ್",
    smsDrawerSubtitle: "ಇಂಟರ್ನೆಟ್ ಇಲ್ಲದೆ 112/108 ಗೇಟ್‌ವೇಗೆ ತುರ್ತು ಸಂದೇಶ",
    openSmsApp: "SMS ಆಪ್ ತೆರೆಯಿರಿ (112)",
    copyPacket: "ನಕಲಿಸಿ",
    copied: "ನಕಲಿಸಲಾಗಿದೆ",
    receiptTitle: "ರಾಹ್-ವೀರ್ ಸಹಾಯ ರಸೀದಿ",
    firstAidTitle: "ತಕ್ಷಣದ ಪ್ರಥಮ ಚಿಕಿತ್ಸೆ",
    newReport: "ಹೊಸ ವರದಿ ಪ್ರಾರಂಭಿಸಿ",
    firstAid: {
      pressure: {
        title: "ನೇರವಾಗಿ ದೃಢ ಒತ್ತಡ ನೀಡಿ",
        detail: "ರಕ್ತಸ್ರಾವ ಇರುವ ಸ್ಥಳದಲ್ಲಿ ಸ್ವಚ್ಛ ಬಟ್ಟೆಯಿಂದ ನಿರಂತರ ಒತ್ತಡ ಹಿಡಿಯಿರಿ.",
      },
      spine: {
        title: "ತಲೆ ಅಥವಾ ಕುತ್ತಿಗೆಯನ್ನು ಅಲುಗಾಡಿಸಬೇಡಿ",
        detail: "ಉಸಿರಾಟದ ತಡೆ ಇಲ್ಲದಿದ್ದರೆ ಹೆಲ್ಮೆಟ್ ತೆಗೆಯದೆ ಕುತ್ತಿಗೆಯನ್ನು ಸ್ಥಿರವಾಗಿಡಿ.",
      },
      airway: {
        title: "ವಾಯುಮಾರ್ಗ ಸ್ವಚ್ಛಗೊಳಿಸಿ",
        detail: "ಬಾಯಿಯಲ್ಲಿರುವ ಅಡಚಣೆ ತೆಗೆದು, ಕುತ್ತಿಗೆ ಬಾಗಿಸದೆ ದವಡೆಯನ್ನು ನಿಧಾನವಾಗಿ ಎತ್ತಿ.",
      },
      general: {
        title: "ಸುರಕ್ಷಿತವಾಗಿರಿಸಿ ಮತ್ತು ಉಸಿರಾಟ ಗಮನಿಸಿ",
        detail: "50 ಮೀಟರ್ ಹಿಂದೆ ಎಚ್ಚರಿಕೆ ಚಿಹ್ನೆ ಇಟ್ಟು ಉಸಿರಾಟವನ್ನು ನಿರಂತರ ಗಮನಿಸಿ.",
      },
    },
  },
  bn: {
    appTitle: "ফিল্ড ট্রমা ট্রায়াজ",
    subtitle: "অফলাইন 108/112 জরুরি ডিসপ্যাচ প্যাকেট",
    locationLabel: "GPS অবস্থান",
    pinNh16: "হাইওয়ে বাইপাস পিন সেট করুন",
    refreshGps: "GPS রিফ্রেশ",
    offlineToggleLabel: "4G ডেটা বিচ্ছিন্ন পরীক্ষা (অফলাইন SMS)",
    onlineLabel: "ডেটা অনলাইন",
    offlineLabel: "SMS ব্যাকআপ",
    sections: {
      avpu: "1. চেতনার স্তর (AVPU)",
      bleeding: "2. সক্রিয় রক্তক্ষরণ",
      head: "3. মাথা / ঘাড় ও হেলমেট",
      airway: "4. শ্বাস / বায়ুপথ",
      vehicle: "5. গাড়ির ধরন ও আহত সংখ্যা",
      entrapment: "6. আটকে পড়া",
    },
    avpuOptions: ["সচেতন", "ডাকে সাড়া", "ব্যথায় সাড়া", "অচেতন"],
    bleedingOptions: ["নেই", "মাঝারি", "গুরুতর", "অতিরিক্ত"],
    headOptions: ["আঘাত নেই", "সন্দেহজনক", "গুরুতর"],
    helmetLabel: "হেলমেট পরা ছিল",
    helmetYes: "হেলমেট হ্যাঁ",
    helmetNo: "না / প্রযোজ্য নয়",
    airwayNormal: "শ্বাসপথ পরিষ্কার",
    airwayBlocked: "শ্বাসপথ অবরুদ্ধ",
    vehicleOptions: ["পথচারী", "দুই-চাকা", "তিন-চাকা", "গাড়ি", "ভারী যান"],
    victimCountLabel: "আহত",
    entrappedNo: "আটকে নেই",
    entrappedYes: "ভিতরে আটকে আছেন",
    rahVeerOptIn: "রাহ-বীর সহায়তা প্রমাণপত্র",
    rahVeerDesc: "ধারা 134A সময়-চিহ্নিত রসিদে সম্মতি (শুধুমাত্র হ্যাশ, কোনো ব্যক্তিগত তথ্য নয়)।",
    submitOnline: "লাইভ ডিসপ্যাচ অ্যালার্ট পাঠান",
    generateSms: "51-অক্ষর SMS প্যাকেট তৈরি করুন",
    smsDrawerTitle: "অফলাইন GSM-7 SMS প্যাকেট",
    smsDrawerSubtitle: "ইন্টারনেট ছাড়াই 112/108 গেটওয়েতে জরুরি বার্তা",
    openSmsApp: "SMS অ্যাপ খুলুন (112)",
    copyPacket: "কপি করুন",
    copied: "কপি হয়েছে",
    receiptTitle: "রাহ-বীর সহায়তা রসিদ",
    firstAidTitle: "তাৎক্ষণিক প্রাথমিক চিকিৎসা",
    newReport: "নতুন রিপোর্ট শুরু করুন",
    firstAid: {
      pressure: {
        title: "সরাসরি দৃঢ় চাপ দিন",
        detail: "রক্তক্ষরণের স্থানে পরিষ্কার কাপড় দিয়ে একটানা চাপ ধরে রাখুন।",
      },
      spine: {
        title: "মাথা বা ঘাড় নাড়াবেন না",
        detail: "শ্বাস আটকে না গেলে হেলমেট না খুলে ঘাড় স্থির রাখুন।",
      },
      airway: {
        title: "শ্বাসপথ পরিষ্কার করুন",
        detail: "মুখে কোনো বাধা থাকলে সরিয়ে দিন, ঘাড় না বাঁকিয়ে চোয়াল হালকা তুলুন।",
      },
      general: {
        title: "আহতকে নিরাপদ ও উষ্ণ রাখুন",
        detail: "50 মিটার আগে সতর্ক চিহ্ন রাখুন এবং শ্বাস-প্রশ্বাস পর্যবেক্ষণ করুন।",
      },
    },
  },
  mr: {
    appTitle: "फील्ड ट्रॉमा ट्रायज",
    subtitle: "ऑफलाइन-सक्षम 108/112 आपत्कालीन डिस्पॅच पॅकेट",
    locationLabel: "GPS स्थान",
    pinNh16: "हायवे बायपास पिन सेट करा",
    refreshGps: "GPS रिफ्रेश करा",
    offlineToggleLabel: "इंटरनेट नाही असे समजा (SMS बॅकअप)",
    onlineLabel: "डेटा ऑनलाइन",
    offlineLabel: "SMS फेलओव्हर",
    sections: {
      avpu: "1. शुद्धता (AVPU)",
      bleeding: "2. सक्रिय रक्तस्राव",
      head: "3. डोके / मान व हेल्मेट",
      airway: "4. श्वसनमार्ग",
      vehicle: "5. वाहन प्रकार व जखमी संख्या",
      entrapment: "6. अडकलेली स्थिती",
    },
    avpuOptions: ["सावध", "आवाजाला प्रतिसाद", "वेदनेला प्रतिसाद", "बेशुद्ध"],
    bleedingOptions: ["नाही", "मध्यम", "तीव्र", "अतिप्रचंड"],
    headOptions: ["इजा नाही", "संशयित", "गंभीर"],
    helmetLabel: "हेल्मेट वापरले होते का",
    helmetYes: "होय",
    helmetNo: "नाही / लागू नाही",
    airwayNormal: "श्वासोच्छ्वास सामान्य",
    airwayBlocked: "श्वसनमार्ग बंद",
    vehicleOptions: ["पादचारी", "दुचाकी", "तीनचाकी", "कार", "जड वाहन"],
    victimCountLabel: "जखमींची संख्या",
    entrappedNo: "अडकलेले नाही",
    entrappedYes: "वाहनात अडकलेले",
    rahVeerOptIn: "राह-वीर मदत प्रमाणपत्र",
    rahVeerDesc: "कलम 134A वेळेसह पावती (फक्त हॅश, वैयक्तिक माहिती नाही).",
    submitOnline: "लाइव्ह डिस्पॅच अलर्ट पाठवा",
    generateSms: "51-अक्षरी SMS पॅकेट उघडा",
    smsDrawerTitle: "ऑफलाइन GSM-7 SMS पॅकेट",
    smsDrawerSubtitle: "मोबाइल डेटा बंद असताना 10-अंकी गेटवेवर आपत्कालीन संदेश",
    openSmsApp: "SMS अ‍ॅप उघडा",
    copyPacket: "पॅकेट कॉपी करा",
    copied: "कॉपी केले",
    receiptTitle: "राह-वीर मदत पावती",
    firstAidTitle: "त्वरित प्रथमोपचार",
    newReport: "नवीन नोंद सुरू करा",
    firstAid: {
      pressure: {
        title: "थेट दाब द्या",
        detail: "रक्तस्रावाच्या जागी स्वच्छ कापडाने सतत दाबून ठेवा.",
      },
      spine: {
        title: "डोके किंवा मान हलवू नका",
        detail: "श्वास सुरू असल्यास हेल्मेट न काढता मान स्थिर ठेवा.",
      },
      airway: {
        title: "श्वसनमार्ग मोकळा करा",
        detail: "तोंडातील अडथळा दूर करा व मान न वाकवता हनुवटी किंचित उचला.",
      },
      general: {
        title: "जखमीला सुरक्षित व उबदार ठेवा",
        detail: "50 मीटर आधी इशारा चिन्ह ठेवा आणि श्वासोच्छ्वासावर लक्ष ठेवा.",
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
