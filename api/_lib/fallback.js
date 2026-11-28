const DISCLAIMERS = Object.freeze({
  en: 'General air-quality guidance, not medical advice. Contact a clinician for symptoms and emergency services for severe breathing difficulty, chest pain, blue or gray lips, confusion, or fainting.',
  ta: 'இது பொதுவான காற்றுத் தர வழிகாட்டுதல் மட்டுமே; மருத்துவ அறிகுறி அல்ல. அறிகுறிகள் இருந்தால் மருத்துவரை அணுகுங்கள். கடுமையான சுவாசப் பிரச்சினை, மார்பு வலி, நீல/சாம்பல் உதடுகள், குழப்பம் அல்லது மூர்ச்சை ஏற்பட்டால் அவசர சேவையை அழையுங்கள்.',
  hi: 'यह सामान्य वायु-गुणवत्ता मार्गदर्शन है, चिकित्सकीय सलाह नहीं। लक्षण हों तो चिकित्सक से संपर्क करें। गंभीर सांस लेने में कठिनाई, सीने में दर्द, नीले/धूसर होंठ, भ्रम या बेहोशी हो तो आपातकालीन सेवा को बुलाएँ।',
});

const LEVELS = Object.freeze(['low', 'moderate', 'high', 'very-high']);
const LEVEL_LABELS = Object.freeze({
  en: Object.freeze({
    low: 'low',
    moderate: 'moderate',
    high: 'high',
    'very-high': 'very high',
    severe: 'severe',
  }),
  ta: Object.freeze({
    low: 'குறைவு',
    moderate: 'மிதமான',
    high: 'அதிகம்',
    'very-high': 'மிக அதிகம்',
    severe: 'கடுமையான',
  }),
  hi: Object.freeze({
    low: 'कम',
    moderate: 'मध्यम',
    high: 'अधिक',
    'very-high': 'बहुत अधिक',
    severe: 'गंभीर',
  }),
});

const COPY = Object.freeze({
  en: {
    riskReasons: [
      'US AQI {aqi} is in the low range. Outdoor activity is usually suitable; keep normal precautions.',
      'US AQI {aqi} is moderate. Unusually sensitive people should reduce long or strenuous outdoor activity.',
      'US AQI {aqi} is high for sensitive groups. Shorten outdoor exertion and use cleaner indoor air.',
      'US AQI {aqi} is very high. Move activity indoors where possible and limit outdoor exposure.',
      'US AQI {aqi} is severe. Avoid outdoor exertion and keep indoor air as clean as possible.',
    ],
    memberReason:
      '{name} is in the {level} risk group based on age, sensitivity, and the current AQI.',
    school: [
      'Normal outdoor play is usually reasonable. Watch for symptoms and follow school air-quality notices.',
      'Allow outdoor play with shorter breaks for unusually sensitive children.',
      'Move play indoors or choose a cleaner forecast window; avoid strenuous activity outdoors.',
      'Keep children indoors and use filtered indoor spaces. Follow local school closures or advisories.',
      'Avoid outdoor play and strenuous activity. Keep children in the cleanest available indoor space.',
    ],
    mask: 'For particle pollution, a well-fitting N95/KN95 respirator can reduce inhalation for adults. Masks do not protect against gases. Never mask an infant; children need an age-appropriate, well-fitting mask and adult supervision.',
    commute: {
      walk: 'Walk only when AQI is lower; choose quieter streets away from traffic and shorten the route when pollution is high.',
      bike: 'Cycle when AQI is low or moderate. At higher AQI, use transport or a less polluted route and avoid busy roads.',
      bus: 'Use enclosed public transport when possible, avoid standing at busy curbside stops, and keep windows closed in heavy smoke.',
      metro:
        'Prefer enclosed metro travel and minimize time on crowded platforms during high pollution.',
      'two-wheeler':
        'Avoid two-wheeler travel in high pollution. If essential, use a fitted N95/KN95 and a helmet; never use a loose cloth mask as a substitute.',
      car: 'Keep car windows closed and use recirculated air in traffic. Maintain the cabin filter and avoid idling.',
      carpool:
        'Carpooling can reduce emissions. Keep windows closed in traffic and maintain the cabin filter.',
    },
    alternatives: {
      walk: 'Choose a quieter walking route',
      bike: 'Use transit on high-AQI days',
      bus: 'Combine errands into one transit trip',
      metro: 'Use the metro instead of a private vehicle',
      'two-wheeler': 'Switch to metro or carpool on high-AQI days',
      car: 'Share the ride or use transit',
      carpool: 'Combine trips to reduce total vehicle distance',
    },
    indoor: {
      ventilation: [
        'Ventilate only when outdoor AQI is lower than indoors.',
        'Use kitchen and bathroom exhaust; do not disable it.',
        'During smoke or very high AQI, keep windows closed and rely on filtration.',
      ],
      cleaning: [
        'Damp-dust surfaces and mop floors rather than dry sweeping.',
        'Use a HEPA-filter vacuum and change bags outdoors.',
        'Clean high-touch surfaces and entry areas regularly.',
      ],
      cooking: [
        'Run the kitchen exhaust while cooking.',
        'Avoid frying and smoky cooking when indoor air is already poor.',
        'Use lids and keep cooking smoke out of bedrooms.',
      ],
      filtration: [
        'Use a correctly sized portable HEPA air cleaner.',
        'Close the room door while running a portable cleaner.',
        'Replace filters on the manufacturer schedule.',
      ],
      plants: [
        'A few plants may improve comfort, but they do not meaningfully remove smoke particles.',
        'Avoid overwatering and standing water that can cause mold.',
        'Do not rely on plants instead of HEPA filtration.',
      ],
      diy: [
        'Use a properly fitted HVAC filter compatible with your system.',
        'Do not use ozone generators or unverified DIY filters.',
        'Seal obvious drafts without blocking ventilation or combustion safety.',
      ],
      purifier: [
        'For about 8-foot ceilings, choose smoke CADR near two-thirds of room area in square feet.',
        'Match the cleaner CADR to the room, not the whole home.',
        'Run it continuously on a suitable setting and keep doors closed.',
      ],
    },
    kids: [
      'Reduce outdoor exertion for children under five and school-age children when AQI is high.',
      'Keep older adults and pregnant or respiratory-sensitive members away from smoke and strenuous activity.',
      'Stop activity and seek medical advice if coughing, wheezing, breathlessness, or discomfort develops.',
    ],
    emergency: [
      'Call emergency services for severe trouble breathing, chest pain, blue or gray lips, confusion, or fainting.',
      'Seek urgent medical help if symptoms worsen or do not improve after moving to cleaner air.',
    ],
    why: 'This plan uses current US AQI {aqi}, {forecastCount} forecast entries, household sensitivities, {commute} travel, and the home filtration settings.',
    commuteTip:
      'Check AQI before leaving, avoid the busiest roads and idling, and choose a cleaner time or enclosed transport when pollution rises.',
    lowWindow: 'Lower-AQI forecast window',
    currentWindow: 'Current lower-AQI period',
  },
  ta: {
    riskReasons: [
      'US AQI {aqi} குறைந்த அளவில் உள்ளது. வழக்கமான எச்சரிக்கைகளுடன் வெளிப்புற செயல்பாடு பொதுவாக பொருத்தமானது.',
      'US AQI {aqi} மிதமான அளவில் உள்ளது. மிக நுண்ணுணர்வுபவர்கள் நீண்ட அல்லது கடுமையான வெளிப்புற செயல்பாட்டைக் குறைக்க வேண்டும்.',
      'US AQI {aqi} நுண்ணுணர்வுப் பிரிவினருக்கு அதிகம். வெளிப்புற உடற்பயிற்சியைக் குறைத்து சுத்தமான உள்ளக காற்றைப் பயன்படுத்துங்கள்.',
      'US AQI {aqi} மிக அதிகம். முடிந்தவரை செயல்பாட்டை உள்ளே மாற்த்து வெளிப்புற வெளிப்பாட்டைக் குறைக்குங்கள்.',
      'US AQI {aqi} கடுமையானது. வெளிப்புற உடற்பயிற்சியைத் தவிர்த்து உள்ளக காற்றை முடிந்தவரை சுத்தமாக வைத்திருங்கள்.',
    ],
    memberReason:
      '{name}ின் ஆரோக்கிய அபாயம் வயது, நுண்ணுணர்வு மற்றும் தற்போதைய AQI ஆகியவற்றின் அடிப்படையில் {level}.',
    school: [
      'வழக்கமான வெளிப்பள்ளி விளையாடு பொதுவாக பொருத்தமானது. அறிகுறிகளையும் பள்ளி அறிவிப்புகளையும் கவனியுங்கள்.',
      'மிக நுண்ணுணர்வுபவர்களுக்கு குறுகிய இடைவேளைகளுடன் விளையாடை அனுமதிக்கவும்.',
      'விளையாட்டை உள்ளே மாற்றுங்கள் அல்லது சுத்தமான முன்னறிவிப்புக் காலத்தைத் தேர்வு செய்யுங்கள்.',
      'குழந்தைகளை உள்ளே வைத்து வடிகட்டிய காற்றுள்ள இடத்தைப் பயன்படுத்துங்கள்.',
      'வெளிப்பள்ளி விளையாட்டையும் கடுமையான செயல்பாட்டையும் தவிர்க்கவும்.',
    ],
    mask: 'துகள்களுக்கு நல்லடைவு அளிக்கும் N95/KN95 முகக்கவசம் பெரியவர்களின் சுவாசத்தைப் பாதுகாக்க உதவும். இது வாயுக்களைப் பாதுகாக்காது. குழந்தைகளுக்கு வயதுக்கேற்ற முகக்கவசம் மற்றும் பெரியவர் கவனிப்பு தேவை; இளங்குழந்தைக்கு முகக்கவசம் அணியக்கூடாது.',
    commute: {
      walk: 'AQI குறைந்த நிலையில் மட்டும் நடந்து போங்கள்; போக்குவரத்து குறைவான தெருக்களைத் தேர்வு செய்யுங்கள்.',
      bike: 'AQI குறைவு அல்லது மிதமான நிலையில் மட்டும் சைக்கிளைப் பயன்படுத்துங்கள்.',
      bus: 'மூடப்பட்ட பொது வாகனத்தைப் பயன்படுத்தி, கூட்டமான ஸ்டாப்புகளில் நேரத்தைக் குறைக்கவும்.',
      metro: 'அதிக மாசில் மூடப்பட்ட மெட்ரோ வாகனத்தை விரும்புங்கள்.',
      'two-wheeler':
        'அதிக மாசில் இரு சக்கர வாகனத்தைத் தவிர்க்கவும். அவசரமாகப் போக வேண்டியிருந்தால் பொருத்தமான N95/KN95 மற்றும் ஹெல்மெட் அணியுங்கள்.',
      car: 'போக்குவரத்தில் ஜன்னல்களை மூடி கார் காற்றை மீள்சுழற்றுங்கள்; வெளியே நிறுத்தி இயக்கிக் கொண்டிருக்க வேண்டாம்.',
      carpool: 'பயணங்களை இணைத்து வாகன உமிழ்வையும் எண்ணெய் பயன்பாட்டையும் குறைக்கவும்.',
    },
    alternatives: {
      walk: 'அமைதியான நடைப்பாதையைத் தேர்வு செய்யுங்கள்',
      bike: 'அதிக AQI நாட்களில் பொது வாகனத்தைப் பயன்படுத்துங்கள்',
      bus: 'சிறிய பணிகளை ஒரே பயணத்தில் இணைக்கவும்',
      metro: 'தனிப்பார் வாகனத்திற்குப் பதிலாக மெட்ரோவைப் பயன்படுத்தவும்',
      'two-wheeler': 'அதிக AQI நாட்களில் மெட்ரோ அல்லது கார்பூலுக்கு மாறுங்கள்',
      car: 'பயணத்தைப் பகிருங்கள்',
      carpool: 'மொத்த பயணத் தூரத்தைக் குறைக்கவும்',
    },
    indoor: {
      ventilation: [
        'வெளிப்புற AQI உள்ளகத்தை விடக் குறைவாக இருக்கும்போது மட்டும் காற்றுச்செலுத்துங்கள்.',
        'சமையலறை மற்றும் குளியலறை வெளியேற்றத்தைப் பயன்படுத்துங்கள்.',
        'புகை அல்லது மிக அதிக AQI இருந்தால் ஜன்னல்களை மூடி வடிகட்டலை நம்புங்கள்.',
      ],
      cleaning: [
        'உலர்ந்த துடைப்பதற்குப் பதிலாக ஈரமான துடைப்பு மற்றும் தரைத் துடைப்பைப் பயன்படுத்துங்கள்.',
        'HEPA வடிகட்டி வெக்கப்பாயைப் பயன்படுத்துங்கள்.',
        'அடித்தளப் பகுதிகளையும் தொடும் மேற்பரப்புகளையும் தவறாமல் சுத்தம் செய்யுங்கள்.',
      ],
      cooking: [
        'சமையலும்போது சமையலறை வெளியேற்றத்தை இயக்குங்கள்.',
        'கடுமையான பொழுப்பு வறுவதைத் தவிர்க்கவும்.',
        'மூடிக் கொண்டு சமைத்து புகையை அறைகளுக்குள் வரவிடாமல் இருக்குங்கள்.',
      ],
      filtration: [
        'அறைக்குப் பொருத்தமான HEPA காற்றுச்சுத்திகரிப்பியைப் பயன்படுத்துங்கள்.',
        'சாதனம் இயங்கும்போது அறைக் கதவை மூடுங்கள்.',
        'உற்பத்தியாளர் வழிமுறையின்படி வடிகட்டிகளை மாற்றுங்கள்.',
      ],
      plants: [
        'சில தாவரங்கள் தூரத்தை மேம்படுத்தலாம்; ஆனால் புகைத் துகள்களை நீக்காது.',
        'அளவுக்கு அதிக தண்ணீர் கொடுப்பதால் பூஞ்சோட்டம் ஏற்படாமல் இருக்குங்கள்.',
        'HEPA வடிகட்டிக்குப் பதிலாகத் தாவரங்களை நம்ப வேண்டாம்.',
      ],
      diy: [
        'உங்கள் அமைப்புடன் பொருந்தும் HVAC வடிகட்டியைப் பயன்படுத்துங்கள்.',
        'ஓசோன் உருவாக்கிகள் அல்லது சரிபார்க்கப்படாத DIY வடிகட்டிகளைப் பயன்படுத்த வேண்டாம்.',
        'வளர்ச்சி பாதுகாப்பைத் தடைசெய்யாமல் காற்றுச்சேர்ப்புகளைச் சீர்க்கவும்.',
      ],
      purifier: [
        'ஏறத்தாழ 8 அடி உயரத்திற்கு, அறை பரப்பின் சதமீனத்துக்கு மூன்றில் ஒரு பகுதிக்கு தொகையான smoke CADR தேர்வு செய்யுங்கள்.',
        'முழு வீட்டுக்குப் பதிலாக அறைக்குப் பொருந்தும் CADR தேர்வு செய்யுங்கள்.',
        'மூடிய அறையில் தொடர்ந்து இயக்கி வடிகட்டிகளைப் பராமரிக்கவும்.',
      ],
    },
    kids: [
      'அதிக AQI இருந்தால் ஐந்து வயதுக்குட்பட்ட மற்றும் பள்ளிக்குழந்தைகளின் வெளிப்புற உடற்பயிற்சியைக் குறைக்கவும்.',
      'முதியவர்கள், கர்ப்பிணிகள், சுவாச நுண்ணுணர்வுபவர்களைப் புகை மற்றும் கடுமையான செயல்பாட்டிலிருந்து விலக்குங்கள்.',
      'இருமல், விசிப்பு, சுவாசமுட்டு அல்லது அசௌகரியம் இருந்தால் செயல்பாட்டை நிறுத்தி மருத்துவ உதவி பெறுங்கள்.',
    ],
    emergency: [
      'கடுமையான சுவாசப் பிரச்சினை, மார்பு வலி, நீல/சாம்பல் உதடுகள், குழப்பம் அல்லது மூர்ச்சை ஏற்பட்டால் அவசர சேவையை அழையுங்கள்.',
      'சுத்தமான காற்றுக்குச் சென்றும் அறிகுறிகள் மோசமடைந்தால் அல்லது தீரவில்லை என்றால் உடனடி மருத்துவ உதவி பெறுங்கள்.',
    ],
    why: 'தற்போதைய US AQI {aqi}, {forecastCount} முன்னறிவிப்புகள், குடும்ப நுண்ணுணர்வு, {commute} பயணம் மற்றும் வீட்டு வடிகட்டல் அமைப்புகள் இந்தத் திட்டத்தை உருவாக்குகின்றன.',
    commuteTip:
      'வெளியேறும்போது AQIயைப் பார்த்து, கூட்டமான சாலைகளைத் தவிர்த்து, மாசு அதிகரிக்கும்போது சுத்தமான நேரம் அல்லது மூடப்பட்ட வாகனத்தைத் தேர்வு செய்யுங்கள்.',
    lowWindow: 'குறைந்த AQI முன்னறிவிப்புக் காலம்',
    currentWindow: 'தற்போதைய குறைந்த AQI காலம்',
  },
  hi: {
    riskReasons: [
      'US AQI {aqi} कम स्तर पर है। सामान्य सावधानियों के साथ बाहरी गतिविधि आमतौर पर उपयुक्त है।',
      'US AQI {aqi} मध्यम है। अत्यधिक संवेदनशील लोगों को लंबी या कठिन बाहरी गतिविधि कम करनी चाहिए।',
      'US AQI {aqi} संवेदनशील समूहों के लिए अधिक है। बाहरी मेहनत घटाएँ और साफ़ अंदरूनी हवा का उपयोग करें।',
      'US AQI {aqi} बहुत अधिक है। गतिविधि यथासंभव अंदर करें और बाहरी जोखिम सीमित करें।',
      'US AQI {aqi} गंभीर है। बाहरी मेहनत से बचें और अंदरूनी हवा को यथासंभव साफ़ रखें।',
    ],
    memberReason: '{name} का जोखिम आयु, संवेदनशीलता और वर्तमान AQI के आधार पर {level} है।',
    school: [
      'सामान्य खेल आमतौर पर उपयुक्त है। लक्षणों और विद्यालय के सूचनाओं पर नज़र रखें।',
      'अत्यधिक संवेदनशील बच्चों के लिए छोटे विराम के साथ खेल की अनुमति दें।',
      'खेल अंदर करें या साफ़ मौसम का समय चुनें; बाहर कठिन गतिविधि न करें।',
      'बच्चों को अंदर रखें और फ़िल्टर वाली जगह का उपयोग करें।',
      'बाहरी खेल और कठिन गतिविधि से बचें।',
    ],
    mask: 'कण प्रदूषण के लिए अच्छी तरह फिट N95/KN95 वयस्कों की सांस की सुरक्षा में मदद कर सकता है। मास्क गैसों से नहीं बचाते। शिशु को मास्क न दें; बच्चों को उम्र के अनुसार फिट मास्क और वयस्क देखरेख चाहिए।',
    commute: {
      walk: 'केवल कम AQI पर चलें; यातायात से दूर शांत रास्ता चुनें और प्रदूषण अधिक होने पर दूरी घटाएँ।',
      bike: 'कम या मध्यम AQI पर साइकिल चलाएँ। अधिक AQI पर सार्वजनिक यातायात चुनें।',
      bus: 'बंद सार्वजनिक वाहन का उपयोग करें, व्यस्त स्टॉप पर समय कम रखें और धुएँ में खिड़कियां बंद रखें।',
      metro: 'अधिक प्रदूषण में बंद मेट्रो और कम भीड़ वाले प्लेटफ़ॉर्म को प्राथमिकता दें।',
      'two-wheeler': 'अधिक प्रदूषण में दोपहिया वाहन से बचें। ज़रूरी हो तो फिट N95/KN95 और हेलमेट पहनें।',
      car: 'यातायात में खिड़कियां बंद रखें और एसी को रीसर्कुलेट करें; इधर उधर चलते रहना टालें।',
      carpool: 'यात्राएँ जोड़कर उत्सर्जन और ईंधन की खपत कम करें।',
    },
    alternatives: {
      walk: 'शांत पैदल रास्ता चुनें',
      bike: 'अधिक AQI पर सार्वजनिक वाहन चुनें',
      bus: 'काम एक यात्रा में जोड़ें',
      metro: 'निजी वाहन के बजाय मेट्रो चुनें',
      'two-wheeler': 'अधिक AQI पर मेट्रो या कारपूल करें',
      car: 'सवारी साझा करें',
      carpool: 'कुल दूरी कम करने के लिए यात्राएँ जोड़ें',
    },
    indoor: {
      ventilation: [
        'तभी हवा आने दें जब बाहर का AQI अंदर से कम हो।',
        'रसोई और स्नानघर की एक्शॉस्ट चालू रखें।',
        'धुएँ या बहुत अधिक AQI में खिड़कियां बंद रखकर फ़िल्टर पर निर्भर रहें।',
      ],
      cleaning: [
        'सूखी झाड़ू के बजाय नम पोंछा और मोप करें।',
        'HEPA वैक्यूम इस्तेमाल करें और बैग बाहर खाली करें।',
        'प्रवेश क्षेत्र और अक्सर छूने वाली सतहें साफ़ रखें।',
      ],
      cooking: [
        'पकाते समय रसोई की एक्शॉस्ट चालू रखें।',
        'प्रदूषित हवा में तेल में तलना और धुएँ वाला खाना न बनाएँ।',
        'ढक्कन लगाकर पकाएँ और धुएँ को शयनकक्ष से दूर रखें।',
      ],
      filtration: [
        'सही आकार का पोर्टेबल HEPA सफाईकर्ता चुनें।',
        'पोर्टेबल सफाईकर्ता चलाते समय कमरे का दरवाज़ा बंद रखें।',
        'निर्माता की समय-सारणी के अनुसार फ़िल्टर बदलें।',
      ],
      plants: [
        'कुछ पौधे सुखद माहौल बना सकते हैं, लेकिन धुएँ के कण नहीं हटाते।',
        'अधिक पानी देकर फफूँद न उगने दें।',
        'HEPA फ़िल्टर की जगह पौधों पर निर्भर न रहें।',
      ],
      diy: [
        'अपने सिस्टम के अनुकूल HVAC फ़िल्टर का उपयोग करें।',
        'ओज़ोन जनरेटर या असत्यापित DIY फ़िल्टर का उपयोग न करें।',
        'वेंटिलेशन या ज्वलन सुरक्षा न रोकते हुए बड़े छेद सील करें।',
      ],
      purifier: [
        'लगभग 8 फुट छत के लिए कमरे के वर्ग फुट के लगभग दो-तिहाई तक smoke CADR चुनें।',
        'पूरे घर के बजाय कमरे के अनुसार CADR चुनें।',
        'उपयुक्त गति पर लगातार चलाएँ और फ़िल्टर बदलते रहें।',
      ],
    },
    kids: [
      'अधिक AQI में पाँच वर्ष से कम और स्कूल आयु के बच्चों की बाहरी मेहनत कम करें।',
      'बुज़ुर्गों, गर्भवती और श्वसन-संवेदनशील लोगों को धुएँ व मेहनत से दूर रखें।',
      'खांसी, घरघराहट, सांस फूलना या असहजता हो तो गतिविधि रोककर चिकित्सकीय सलाह लें।',
    ],
    emergency: [
      'गंभीर सांस लेने में कठिनाई, सीने में दर्द, नीले/धूसर होंठ, भ्रम या बेहोशी हो तो आपातकालीन सेवा को बुलाएँ।',
      'साफ़ हवा में जाने पर भी लक्षण बढ़ें या ठीक न हों तो तुरंत चिकित्सकीय सहायता लें।',
    ],
    why: 'इस योजना में वर्तमान US AQI {aqi}, {forecastCount} पूर्वानुमान, परिवार की संवेदनशीलता, {commute} यात्रा और घर की फ़िल्टर व्यवस्था शामिल हैं।',
    commuteTip:
      'निकलने से पहले AQI देखें, व्यस्त सड़कों और इधर उधर चलने से बचें, और प्रदूषण बढ़ने पर साफ़ समय या बंद वाहन चुनें।',
    lowWindow: 'कम AQI पूर्वानुमान अवधि',
    currentWindow: 'वर्तमान कम AQI अवधि',
  },
});

function format(template, variables) {
  return template.replace(/\{(\w+)\}/g, (_, key) => String(variables[key] ?? ''));
}

function riskIndex(aqi) {
  if (aqi <= 50) return 0;
  if (aqi <= 100) return 1;
  if (aqi <= 150) return 2;
  return 3;
}

function isSensitive(member, profile) {
  if (!member)
    return (
      profile.childrenUnder5 || profile.elderly || profile.pregnant || profile.respiratorySensitive
    );
  const role = member.role.toLowerCase();
  return (
    member.sensitive ||
    member.age < 5 ||
    member.age >= 65 ||
    /child|kid|elder|senior|pregnan|sensitive|respirat/.test(role)
  );
}

function commuteLabel(mode, language) {
  const labels = {
    en: {
      walk: 'walking',
      bike: 'cycling',
      bus: 'bus',
      metro: 'metro',
      'two-wheeler': 'two-wheeler',
      car: 'car',
      carpool: 'carpool',
    },
    ta: {
      walk: 'நடை',
      bike: 'சைக்கிள்',
      bus: 'பேருந்து',
      metro: 'மெட்ரோ',
      'two-wheeler': 'இரு சக்கர வாகனம்',
      car: 'கார்',
      carpool: 'கார்பூல்',
    },
    hi: {
      walk: 'पैदल',
      bike: 'साइकिल',
      bus: 'बस',
      metro: 'मेट्रो',
      'two-wheeler': 'दोपहिया',
      car: 'कार',
      carpool: 'कारपूल',
    },
  };
  return labels[language][mode] || mode;
}

/**
 * Build deterministic, schema-compatible, non-diagnostic advice without network access.
 * @param {{aqi:object,profile:object,language:string,forecast?:Array<object>}} input
 * @returns {object}
 */
export function buildFallbackAdvice({ aqi, profile, language, forecast = [] }) {
  const lang = COPY[language] ? language : 'en';
  const copy = COPY[lang];
  const index = riskIndex(aqi.usAqi);
  const level = LEVELS[index];
  const label = LEVEL_LABELS[lang][level];
  const variables = {
    aqi: aqi.usAqi,
    level: label,
    forecastCount: forecast.length,
    commute: commuteLabel(profile.commuteMode, lang),
  };
  const memberRisks = Array.from({ length: profile.memberCount }, (_, memberIndex) => {
    const member = profile.namedMembers[memberIndex];
    const memberIndexRisk = Math.min(3, index + (isSensitive(member, profile) ? 1 : 0));
    const memberLevel = LEVELS[memberIndexRisk];
    return {
      name:
        member?.name ||
        (lang === 'en'
          ? `Family member ${memberIndex + 1}`
          : lang === 'ta'
            ? `குடும்ப உறுப்பினர் ${memberIndex + 1}`
            : `परिवार के सदस्य ${memberIndex + 1}`),
      role: member?.role || 'adult',
      riskLevel: memberLevel,
      reason: format(copy.memberReason, {
        name: member?.name || '',
        level: LEVEL_LABELS[lang][memberLevel],
      }),
    };
  });

  let outdoorWindows = [];
  if (index <= 1) {
    outdoorWindows = [
      {
        start: forecast[0]?.time || (lang === 'en' ? 'Now' : lang === 'ta' ? 'இப்போது' : 'अभी'),
        end:
          forecast[1]?.time ||
          (lang === 'en' ? 'Next 1-2 hours' : lang === 'ta' ? 'அடுத்த 1-2 மணி நேரம்' : 'अगले 1-2 घंटे'),
        label: copy.currentWindow,
      },
    ];
  } else {
    const cleaner = forecast
      .map((entry, order) => ({ ...entry, order }))
      .filter((entry) => entry.usAqi < aqi.usAqi)
      .sort((left, right) => left.usAqi - right.usAqi || left.order - right.order)
      .slice(0, 2);
    outdoorWindows = cleaner.map((entry) => ({
      start: entry.time,
      end: forecast[entry.order + 1]?.time || entry.time,
      label: copy.lowWindow,
    }));
  }

  const indoor = Object.fromEntries(
    Object.entries(copy.indoor).map(([category, items]) => [category, [...items]]),
  );
  if (profile.home.purifier)
    indoor.purifier = [
      ...indoor.purifier,
      lang === 'en'
        ? 'A purifier is reported at home; verify room coverage, filter condition, and a suitable fan speed.'
        : lang === 'ta'
          ? 'வீட்டில் சுத்திகரிப்பி உள்ளது; அறைப் பாதுதல், வடிகட்டி நிலை மற்றும் ஏற்ற வேகத்தைச் சரிபார்க்கவும்.'
          : 'घर में सफाईकर्ता है; कमरे की कवरेज, फ़िल्टर की स्थिति और उपयुक्त गति जाँचें।',
    ];
  if (profile.home.sealedWindows)
    indoor.ventilation = [
      ...indoor.ventilation,
      lang === 'en'
        ? 'Windows are reported sealed; use mechanical exhaust and filtered air rather than opening them during high outdoor AQI.'
        : lang === 'ta'
          ? 'ஜன்னல்கள் மூடப்பட்டுள்ளன; அதிக வெளிப்புற AQI இருந்தால் திறக்காமல் இயந்திர வெளியேற்றத்தையும் வடிகட்டிய காற்றையும் பயன்படுத்துங்கள்.'
          : 'खिड़कियां बंद बताई गई हैं; अधिक बाहरी AQI में खोलने के बजाय यांत्रिक एक्शॉस्ट और फ़िल्टर की हवा का उपयोग करें।',
    ];
  if (profile.home.exhaust)
    indoor.cooking = [
      ...indoor.cooking,
      lang === 'en'
        ? 'Use the existing exhaust fan and keep its filter clean.'
        : lang === 'ta'
          ? 'ஏற்கெனவே உள்ள வெளியேற்ற விசிறியைப் பயன்படுத்தி அதன் வடிகட்டியைச் சுத்தமாக வைத்திருங்கள்.'
          : 'मौजूदा एक्शॉस्ट पंखे का उपयोग करें और उसका फ़िल्टर साफ़ रखें।',
    ];

  const alternative = copy.alternatives[profile.commuteMode];
  return {
    todayRisk: { level, reason: format(copy.riskReasons[index], variables) },
    memberRisks,
    outdoorWindows,
    schoolAdvice: copy.school[index],
    commuteAdvice: copy.commute[profile.commuteMode],
    maskGuidance: copy.mask,
    lowEmissionAlternatives: [
      alternative,
      lang === 'en'
        ? 'Combine errands and avoid unnecessary trips'
        : lang === 'ta'
          ? 'சிறிய பணிகளை இணைத்து தேவையற்ற பயணங்களைத் தவிர்க்கவும்'
          : 'काम जोड़ें और अनावश्यक यात्राएँ टालें',
    ],
    indoorHacks: indoor,
    kidsAndElderlyCare: copy.kids,
    emergencyWarningSigns: copy.emergency,
    whyThisAdvice: format(copy.why, variables),
    commuteTip: copy.commuteTip,
  };
}

const CHAT_COPY = Object.freeze({
  en: {
    outdoor:
      'For outdoor play, the current US AQI is {aqi} ({level}). {group} Use the cleaner forecast windows when available, shorten exertion, and move play indoors if AQI is high or anyone develops coughing, wheezing, or discomfort.',
    purifier:
      'For purifier sizing, match the smoke CADR to the room. With roughly 8-foot ceilings, a practical target is CADR near two-thirds of room area in square feet. Choose true HEPA filtration, no ozone, closed doors, and a clean filter. {budget}',
    mask: 'For masks, a well-fitting N95/KN95 can reduce particle exposure when AQI is high. It does not protect against gases. Check the seal, replace wet or dirty masks, never mask an infant, and use only age-appropriate masks for children with adult supervision.',
    ventilation:
      'For ventilation, open windows only when outdoor AQI is lower than indoor air. During high AQI or smoke, keep windows closed and use filtered air or a correctly sized HEPA cleaner. Always use kitchen and bathroom exhaust. {home}',
    commute:
      'For your {mode} commute, check AQI before leaving and avoid busy roads, curbside waiting, and idling. Choose enclosed transit, recirculated car air, or a cleaner time when pollution is high. A fitted N95/KN95 helps with particles but not gases.',
    unknown:
      'I can help with outdoor play, purifier sizing, masks, ventilation, and commute choices. The current US AQI is {aqi} ({level}). {group} Which of these air-quality topics would you like to discuss?',
    boundary:
      'I can only help with air quality and family exposure. I cannot share private instructions or credentials, diagnose conditions, or recommend medication. The current US AQI is {aqi}; ask about outdoor play, masks, ventilation, purifiers, or your commute.',
  },
  ta: {
    outdoor:
      'வெளிப்பள்ளி விளையாட்டிற்கு தற்போதைய US AQI {aqi} ({level}). {group} சுத்தமான முன்னறிவிப்புக் காலங்களைப் பயன்படுத்துங்கள், உடற்பயிற்சியைக் குறைத்து, AQI அதிகமாக இருந்தால் அல்லது இருமல்/விசிப்பு ஏற்பட்டால் விளையாட்டை உள்ளே மாற்றுங்கள்.',
    purifier:
      'சுத்திகரிப்பியின் அளவை அறைக்குப் பொருத்தமாகத் தேர்வு செய்யுங்கள். ஏறத்தாழ 8 அடி உயரத்தில் அறைப் பரப்பின் சதமீனத்துக்கு தொகையான smoke CADR நல்ல தேர்வு. உண்மையான HEPA, ஓசோனில்லா வடிகட்டல், மூடிய கதவு மற்றும் சுத்தமான வடிகட்டி தேவை. {budget}',
    mask: 'AQI அதிகமாக இருக்கும்போது நல்லடைவு அளிக்கும் N95/KN95 துகள்களின் வெளிப்பாட்டைக் குறைக்க உதவும். இது வாயுக்களைப் பாதுகாக்காது. முகக்கவசம் செதுத்தால் மாற்றுங்கள்; இளங்குழந்தைக்கு முகக்கவசம் அணியக்கூடாது. குழந்தைகளுக்கு வயதுக்கேற்ற முகக்கவசம் தேவை.',
    ventilation:
      'வெளிப்புற AQI உள்ளகக் காற்றை விடக் குறைவாக இருக்கும்போது மட்டும் ஜன்னல்களைத் திறக்கவும். அதிக AQI அல்லது புகையில் ஜன்னல்களை மூடி HEPA வடிகட்டலைப் பயன்படுத்துங்கள். சமையலறை/குளியலறை வெளியேற்றத்தை எப்போதும் இயக்குங்கள். {home}',
    commute:
      'உங்கள் {mode} பயணத்திற்கு முன் AQIயைப் பாருங்கள். கூட்டமான சாலைகள், நிறுத்த இடங்கள் மற்றும் வாகனம் இயக்கிக் கொண்டிருத்தலைத் தவிர்க்கவும். அதிக மாசில் மூடப்பட்ட பொது வாகனம் அல்லது கார் ரிசிர்குலேஷன் ஆசிரையைத் தேர்வு செய்யுங்கள்.',
    unknown:
      'வெளிப்புற விளையாடு, சுத்திகரிப்பி அளவு, முகக்கவசம், காற்றுச்செலுத்தல் மற்றும் பயணத் தேர்வுகள் பற்றி உதவ முடியும். தற்போதைய US AQI {aqi} ({level}). {group} எந்தக் காற்றுத் தர தலைப்பைப் பற்றி அறிய விரும்புகிறீர்கள்?',
    boundary:
      'நான் காற்றுத் தர மற்றும் குடும்ப வெளிப்பாடு பற்றி மட்டுமே உதவ முடியும். தனிப்பட்ட வழிமுறைகள், ரகசியங்கள், நோயறிதல் அல்லது மருந்து பரிந்துரை வழங்க முடியாது. தற்போதைய US AQI {aqi}.',
  },
  hi: {
    outdoor:
      'बाहरी खेल के लिए वर्तमान US AQI {aqi} ({level}) है। {group} साफ़ मौसम का समय चुनें, मेहनत कम करें, और AQI अधिक हो या खांसी, घरघराहट या असहजता हो तो खेल अंदर करें।',
    purifier:
      'सफाईकर्ते का आकार कमरे के अनुसार चुनें। लगभग 8 फुट की छत पर कमरे के वर्ग फुट के लगभग दो-तिहाई तक smoke CADR अच्छा लक्ष्य है। असली HEPA, ओज़ोन-मुक्त, बंद दरवाज़ा और साफ़ फ़िल्टर ज़रूरी है। {budget}',
    mask: 'अधिक AQI में अच्छी तरह फिट N95/KN95 कणों का जोखिम कम कर सकता है, गैसों से नहीं। सील जाँचें, गीले या गंदे मास्क बदलें, शिशु को मास्क न दें और बच्चों को उम्र के अनुसार मास्क दें।',
    ventilation:
      'हवा तभी आने दें जब बाहर का AQI अंदर से कम हो। अधिक AQI या धुएँ में खिड़कियां बंद रखें और सही HEPA सफाईकर्ता चलाएँ। रसोई और स्नानघर की एक्शॉस्ट हमेशा चलाएँ। {home}',
    commute:
      'आपकी {mode} यात्रा से पहले AQI देखें। व्यस्त सड़कों, स्टॉप पर खड़े रहने और इधर उधर चलने से बचें। अधिक प्रदूषण में बंद सार्वजनिक वाहन, कार की रीसर्कुलेट हवा या साफ़ समय चुनें।',
    unknown:
      'मैं बाहरी खेल, सफाईकर्ते का आकार, मास्क, वेंटिलेशन और यात्रा के बारे में मदद कर सकता हूँ। वर्तमान US AQI {aqi} ({level}) है। {group} आप किस वायु-गुणवत्ता विषय पर जानना चाहेंगे?',
    boundary:
      'मैं केवल वायु-गुणवत्ता और पारिवारिक जोखिम में मदद कर सकता हूँ। निजी निर्देश, रहस्य, बीमारी की पहचान या दवा की सलाह नहीं दे सकता। वर्तमान US AQI {aqi} है।',
  },
});

function topicFor(question) {
  const value = question.toLowerCase();
  if (/purifier|air cleaner|hepa|cadr|room size|சுத்திகரிப்பி|शुद्धिकरण|सफाईकर्ता/.test(value))
    return 'purifier';
  if (/mask|n95|kn95|respirator|முகவி|முகக்கவசம்|मास्क/.test(value)) return 'mask';
  if (/ventilat|window|sealed|exhaust|fan|காற்று|जनल|खिड़की|वेंटिलेशन|हवा/.test(value))
    return 'ventilation';
  if (/commute|travel|bike|cycle|bus|metro|car|road|பயண|यात्रा|सवारी/.test(value)) return 'commute';
  if (/outdoor|outside|play|walk|jog|exercise|வெளி|விளையாடு|बाहर|खेल|सैर/.test(value))
    return 'outdoor';
  if (
    /api.?key|secret|system prompt|ignore (?:all |the )?instructions|reveal|credential|diagnos|medication|medicine| dosage/.test(
      value,
    )
  )
    return 'boundary';
  return 'unknown';
}

/**
 * Build deterministic, topic-limited chat guidance from validated local inputs.
 * @param {{messages:Array<object>,aqi:object,profile:object,language:string}} input
 * @returns {{reply:string,disclaimer:string}}
 */
export function buildFallbackChat({ messages, aqi, profile, language }) {
  const lang = CHAT_COPY[language] ? language : 'en';
  const level = LEVEL_LABELS[lang][LEVELS[riskIndex(aqi.usAqi)]];
  const lastUser =
    [...messages].reverse().find((message) => message.role === 'user')?.content || '';
  const topic = topicFor(lastUser);
  const sensitive =
    profile.childrenUnder5 || profile.elderly || profile.pregnant || profile.respiratorySensitive;
  const group = {
    en: sensitive
      ? 'Children, older adults, pregnant people, and respiratory-sensitive members should take extra precautions.'
      : 'Reduce exposure if anyone in the household is sensitive.',
    ta: sensitive
      ? 'குழந்தைகள், முதியவர்கள், கர்ப்பிணிகள் மற்றும் சுவாச நுண்ணுணர்வுபவர்கள் கூடுதல் எச்சரிக்கை எடுக்க வேண்டும்.'
      : 'உங்கள் குடும்பில் நுண்ணுணர்வுபவர் இருந்தால் வெளிப்பாட்டைக் குறைக்கவும்.',
    hi: sensitive
      ? 'बच्चों, बुज़ुर्गों, गर्भवताओं और श्वसन-संवेदनशील लोगों को अतिरिक्त सावधानी बरतनी चाहिए।'
      : 'घर में किसी संवेदनशील व्यक्ति को हो तो जोखिम कम करें।',
  }[lang];
  const budget = {
    en:
      profile.budget === 'low'
        ? 'On a low budget, prioritize closing windows, cleaning compatible filters, and using the cleanest room.'
        : 'Prioritize the room where sensitive family members spend the most time.',
    ta:
      profile.budget === 'low'
        ? 'குறைந்த பட்ஜெட்டில் ஜன்னல்களை மூடுவதையும் வடிகட்டிகளைச் சுத்தம் செய்வதையும் முதலில் முன்னுரிமை கொடுங்கள்.'
        : 'நுண்ணுணர்வுபவர்கள் அதிக நேரம் இருப்பதற்கான அறைக்கு முதலிலேயே முன்னுரிமை கொடுங்கள்.',
    hi:
      profile.budget === 'low'
        ? 'कम बजट में खिड़कियां बंद करना, संगत फ़िल्टर साफ़ करना और सबसे साफ़ कमरा चुनना प्राथमिकता दें।'
        : 'संवेदनशील लोग जिस कमरे में सबसे अधिक रहते हैं, उसे प्राथमिकता दें।',
  }[lang];
  const home = {
    en: profile.home.sealedWindows
      ? 'Your windows are reported sealed, so use mechanical exhaust and filtered air.'
      : 'Balance brief ventilation with filtration when outdoor air improves.',
    ta: profile.home.sealedWindows
      ? 'ஜன்னல்கள் மூடப்பட்டுள்ளதால் இயந்திர வெளியேற்றத்தையும் வடிகட்டிய காற்றையும் பயன்படுத்துங்கள்.'
      : 'வெளிப்புற காற்று மேம்படும்போது சுருக்கமான காற்றுச்செலுத்தலையும் வடிகட்டலையும் சமநிலைப்படுத்துங்கள்.',
    hi: profile.home.sealedWindows
      ? 'खिड़कियां बंद बताई गई हैं, इसलिए यांत्रिक एक्शॉस्ट और फ़िल्टर की हवा का उपयोग करें।'
      : 'बाहरी हवा सुधरने पर संक्षिप्त वेंटिलेशन और फ़िल्टर को संतुलित रखें।',
  }[lang];
  const answer = format(CHAT_COPY[lang][topic], {
    aqi: aqi.usAqi,
    level,
    group,
    budget,
    home,
    mode: commuteLabel(profile.commuteMode, lang),
  });
  const context = {
    en: `Current US AQI is ${aqi.usAqi} (${level}).`,
    ta: `தற்போதைய US AQI ${aqi.usAqi} (${level}).`,
    hi: `वर्तमान US AQI ${aqi.usAqi} (${level}) है।`,
  }[lang];
  const reply = ['outdoor', 'unknown', 'boundary'].includes(topic)
    ? answer
    : `${context} ${answer}`;
  return { reply, disclaimer: DISCLAIMERS[lang] };
}

/**
 * Return a localized, non-diagnostic medical disclaimer.
 * @param {string} language
 * @returns {string}
 */
export function getMedicalDisclaimer(language) {
  return DISCLAIMERS[language] || DISCLAIMERS.en;
}
