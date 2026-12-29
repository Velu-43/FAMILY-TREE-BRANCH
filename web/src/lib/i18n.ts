"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type Locale = "en" | "ta" | "hi" | "te" | "ml" | "kn";

const DICTIONARY: Record<Locale, Record<string, string>> = {
  en: {
    brand: "FAMILY TREE BRANCH",
    tagline: "India-first global family heritage & connected family networks",
    heroTitle: "Preserve Every Branch of Your Family Story",
    heroSubtitle:
      "Build multi-generational trees with Indian naming conventions, native scripts, ancestral villages, and privacy-first protection for living relatives and minors.",
    ctaStart: "Create Your Family Tree",
    ctaLogin: "Sign In",
    ctaDashboard: "My Dashboard",
    publicSearchTitle: "Search Public Deceased Ancestors",
    publicSearchPlaceholder: "Search ancestor name (e.g., Subramanian or சுப்ரமணியன்)",
    searchBtn: "Search",
    livingPrivateNote: "Living people & minors are private by default and never appear in public search.",
    navDashboard: "Dashboard",
    navSettings: "Settings",
    navLogout: "Sign Out",
    createFamily: "Create Family",
    openTree: "Open Interactive Tree",
    manageFamily: "Manage Family",
  },
  ta: {
    brand: "குடும்ப மரம் (FAMILY TREE BRANCH)",
    tagline: "இந்திய மரபையும் உலகளாவிய குடும்பங்களையும் இணைக்கும் தளம்",
    heroTitle: "உங்கள் குடும்ப வரலாற்றின் ஒவ்வொரு கிளையையும் பாதுகாக்கவும்",
    heroSubtitle:
      "பூர்வீக ஊர்கள், தமிழ் மற்றும் பிற மொழிப் பெயர்கள், மற்றும் உயிருடன் இருப்பவர்களுக்கான தனியுரிமைப் பாதுகாப்புடன் பல தலைமுறை குடும்ப மரத்தை உருவாக்குங்கள்.",
    ctaStart: "குடும்ப மரத்தைத் தொடங்குங்கள்",
    ctaLogin: "உள்நுழைய",
    ctaDashboard: "என் டாஷ்போர்டு",
    publicSearchTitle: "பொது முன்னோர் தேடல்",
    publicSearchPlaceholder: "முன்னோர் பெயரைத் தேடவும் (எ.கா., சுப்ரமணியன்)",
    searchBtn: "தேடுக",
    livingPrivateNote: "உயிருடன் இருப்பவர்களும் சிறுவர்களும் எப்போதும் தனிப்பட்ட முறையில் பாதுகாக்கப்படுகிறார்கள்.",
    navDashboard: "டாஷ்போர்டு",
    navSettings: "அமைப்புகள்",
    navLogout: "வெளியேறு",
    createFamily: "குடும்பத்தை உருவாக்கு",
    openTree: "குடும்ப மரத்தைத் திற",
    manageFamily: "குடும்ப மேலாண்மை",
  },
  hi: {
    brand: "परिवार वृक्ष (FAMILY TREE BRANCH)",
    tagline: "भारत-प्रथम वैश्विक परिवार विरासत और जुड़े परिवारों का नेटवर्क",
    heroTitle: "अपने परिवार के इतिहास की हर शाखा को सहेजें",
    heroSubtitle:
      "पैतृक गाँव, स्थानीय भाषाओं के नाम और जीवित सदस्यों व नाबालिगों की गोपनीयता सुरक्षा के साथ बहु-पीढ़ी परिवार वृक्ष बनाएँ।",
    ctaStart: "अपना परिवार वृक्ष शुरू करें",
    ctaLogin: "लॉग इन करें",
    ctaDashboard: "मेरा डैशबोर्ड",
    publicSearchTitle: "सार्वजनिक पूर्वज खोज",
    publicSearchPlaceholder: "पूर्वज का नाम खोजें (उदा., सुब्रमण्यम या Subramanian)",
    searchBtn: "खोजें",
    livingPrivateNote: "जीवित सदस्य और नाबालिग डिफ़ॉल्ट रूप से निजी रहते हैं और सार्वजनिक खोज में नहीं दिखते।",
    navDashboard: "डैशबोर्ड",
    navSettings: "सेटिंग्स",
    navLogout: "लॉग आउट",
    createFamily: "परिवार बनाएँ",
    openTree: "इंटरैक्टिव वृक्ष खोलें",
    manageFamily: "परिवार प्रबंधन",
  },
  te: {
    brand: "కుటుంబ వృక్షం (FAMILY TREE BRANCH)",
    tagline: "భారతీయ వారసత్వం మరియు కుటుంబ నెట్‌వర్క్ వేదిక",
    heroTitle: "మీ కుటుంబ చరిత్రలోని ప్రతి కొమ్మను భద్రపరచండి",
    heroSubtitle:
      "పూర్వీకుల గ్రామాలు, స్థానిక భాషా పేర్లు మరియు గోప్యతా రక్షణతో తరతరాల కుటుంబ వృక్షాన్ని నిర్మించండి.",
    ctaStart: "కుటుంబ వృక్షాన్ని ప్రారంభించండి",
    ctaLogin: "లాగిన్",
    ctaDashboard: "నా డాష్‌బోర్డ్",
    publicSearchTitle: "పబ్లిక్ పూర్వీకుల శోధన",
    publicSearchPlaceholder: "పూర్వీకుల పేరు శోధించండి (ఉదా., Subramanian)",
    searchBtn: "వెతకండి",
    livingPrivateNote: "జీవించి ఉన్నవారు మరియు మైనర్లు డిఫాల్ట్‌గా ప్రైవేట్‌గా ఉంచబడతారు.",
    navDashboard: "డాష్‌బోర్డ్",
    navSettings: "సెట్టింగ్స్",
    navLogout: "లాగ్ అవుట్",
    createFamily: "కుటుంబం సృష్టించండి",
    openTree: "వృక్షం తెరవండి",
    manageFamily: "నిర్వహణ",
  },
  ml: {
    brand: "കുടുംബ വൃക്ഷം (FAMILY TREE BRANCH)",
    tagline: "ഇന്ത്യൻ പാരമ്പര്യവും ബന്ധിപ്പിച്ച കുടുംബ ശൃംഖലകളും",
    heroTitle: "നിങ്ങളുടെ കുടുംബ ചരിത്രത്തിന്റെ ഓരോ ശാഖയും സംരക്ഷിക്കുക",
    heroSubtitle:
      "പൂർവിക ഗ്രാമങ്ങളും പ്രാദേശിക ഭാഷാ പേരുകളും സ്വകാര്യതാ സംരക്ഷണവുമുള്ള കുടുംബ വൃക്ഷം നിർമ്മിക്കുക.",
    ctaStart: "കുടുംബ വൃക്ഷം തുടങ്ങുക",
    ctaLogin: "ലോഗിൻ",
    ctaDashboard: "ഡാഷ്‌ബോർഡ്",
    publicSearchTitle: "പൂർവികരെ തിരയുക",
    publicSearchPlaceholder: "പൂർവികരുടെ പേര് നൽകുക (ഉദാ., Subramanian)",
    searchBtn: "തിരയുക",
    livingPrivateNote: "ജീവിച്ചിരിക്കുന്നവരും പ്രായപൂർത്തിയാകാത്തവരും എപ്പോഴും സ്വകാര്യമായിരിക്കും.",
    navDashboard: "ഡാഷ്‌ബോർഡ്",
    navSettings: "ക്രമീകരണങ്ങൾ",
    navLogout: "ലോഗ് ഔട്ട്",
    createFamily: "കുടുംബം സൃഷ്ടിക്കുക",
    openTree: "വൃക്ഷം തുറക്കുക",
    manageFamily: "നിയന്ത്രിക്കുക",
  },
  kn: {
    brand: "ಕುಟುಂಬ ವೃಕ್ಷ (FAMILY TREE BRANCH)",
    tagline: "ಭಾರತೀಯ ಪರಂಪರೆ ಮತ್ತು ಸಂಪರ್ಕಿತ ಕುಟುಂಬಗಳ ಜಾಲ",
    heroTitle: "ನಿಮ್ಮ ಕುಟುಂಬ ಇತಿಹಾಸದ ಪ್ರತಿಯೊಂದು ಶಾಖೆಯನ್ನು ಸಂರಕ್ಷಿಸಿ",
    heroSubtitle:
      "ಪೂರ್ವಜರ ಗ್ರಾಮಗಳು, ಸ್ಥಳೀಯ ಭಾಷೆಯ ಹೆಸರುಗಳು ಮತ್ತು ಗೌಪ್ಯತಾ ರಕ್ಷಣೆಯೊಂದಿಗೆ ಕುಟುಂಬ ವೃಕ್ಷವನ್ನು ನಿರ್ಮಿಸಿ.",
    ctaStart: "ಕುಟುಂಬ ವೃಕ್ಷ ಪ್ರಾರಂಭಿಸಿ",
    ctaLogin: "ಲಾಗಿನ್",
    ctaDashboard: "ಡ್ಯಾಶ್‌ಬೋರ್ಡ್",
    publicSearchTitle: "ಸಾರ್ವಜನಿಕ ಪೂರ್ವಜರ ಹುಡುಕಾಟ",
    publicSearchPlaceholder: "ಪೂರ್ವಜರ ಹೆಸರನ್ನು ಹುಡುಕಿ (ಉದಾ., Subramanian)",
    searchBtn: "ಹುಡುಕಿ",
    livingPrivateNote: "ಜೀವಂತ ಸದಸ್ಯರು ಮತ್ತು ಅಪ್ರಾಪ್ತ ವಯಸ್ಕರು ಪೂರ್ವನಿಯೋಜಿತವಾಗಿ ಖಾಸಗಿಯಾಗಿರುತ್ತಾರೆ.",
    navDashboard: "ಡ್ಯಾಶ್‌ಬೋರ್ಡ್",
    navSettings: "ಸೆಟ್ಟಿಂಗ್ಸ್",
    navLogout: "ಲಾಗ್ ಔಟ್",
    createFamily: "ಕುಟುಂಬ ರಚಿಸಿ",
    openTree: "ವೃಕ್ಷ ತೆರೆಯಿರಿ",
    manageFamily: "ನಿರ್ವಹಣೆ",
  },
};

interface LocaleCtx {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (key: string) => string;
}

const LocaleContext = createContext<LocaleCtx>({
  locale: "en",
  setLocale: () => {},
  t: (k) => k,
});

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem("ftb_locale") : null;
    if (saved === "ta" || saved === "hi" || saved === "te" || saved === "ml" || saved === "kn" || saved === "en") {
      setLocaleState(saved);
    }
  }, []);

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    if (typeof window !== "undefined") localStorage.setItem("ftb_locale", next);
  };

  const t = (key: string) => DICTIONARY[locale][key] ?? DICTIONARY.en[key] ?? key;

  return React.createElement(
    LocaleContext.Provider,
    { value: { locale, setLocale, t } },
    children
  );
}

export const useLocale = () => useContext(LocaleContext);
