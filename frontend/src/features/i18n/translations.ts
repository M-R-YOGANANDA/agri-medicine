export type SupportedLanguage = 'en' | 'kn' | 'hi';

export interface LanguageOption {
  code: SupportedLanguage;
  name: string;
  nativeName: string;
  flag: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', name: 'English', nativeName: 'English', flag: '🇬🇧' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', flag: '🇮🇳' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', flag: '🇮🇳' },
];

export const translations: Record<SupportedLanguage, Record<string, string>> = {
  en: {
    // Brand
    systemTitle: 'Agricultural Chemical Management',
    brandName: 'AgriSafe',
    officialCompliance: 'Crop Protection & Chemical Safety',

    // Top Nav
    navHome: 'Home',
    navOverview: 'Overview',
    navCapabilities: 'Capabilities',
    marketplace: 'Crop Traceability',
    signInLogin: 'Login',
    getStarted: 'Get Started',
    farmerRegister: 'Farmer Register',
    backToHome: 'Back to Home',
    backToPortals: 'All Portals',
    selectRole: 'Select Portal',
    viewAllLogins: 'View All Portals',
    language: 'Language',

    // Hero
    heroTitle: 'Smarter Agricultural Chemical Management',
    heroDescription:
      'Helping farmers make informed decisions about agricultural chemical application, purchase requirements and crop safety.',
    loginToPortal: 'Login to Portal',
    learnMore: 'Learn More',
    heroImageAlt: 'Farmer preparing crop protection spray in an agricultural field',

    // Core Capabilities (Two Primary Cards)
    coreCapabilitiesHeading: 'Core Capabilities',
    capTimingTitle: 'Application Timing',
    capTimingDesc:
      'Guidance on when pesticides or fertilizers should or should not be applied based on weather conditions, crop growth stage and safety intervals.',
    capPurchaseTitle: 'Purchase Verification',
    capPurchaseDesc:
      'Support to determine which agricultural products are appropriate to buy, authorized and safe for active cultivated land before purchase.',

    // Supporting System Capabilities
    systemCapabilitiesHeading: 'System Capabilities',
    sysCapWeather: 'Weather-based advisories',
    sysCapTracking: 'Application and harvest safety tracking',
    sysCapLab: 'Laboratory residue reporting',
    sysCapOfficer: 'Agricultural officer verification',
    sysCapTraceability: 'Crop traceability',

    // Roles Section
    rolesSectionHeading: 'Select Your Portal',
    rolesSectionSub:
      'Sign in to your AgriSafe workspace for crop management, chemical checks, lab testing, or field verification.',
    enterPortal: 'Open Portal',

    // Role Names & Descriptions
    roleFarmer: 'Farmer',
    roleFarmerBadge: 'Cultivation & Sprays',
    roleFarmerDesc: 'Manage land and crop details, schedule sprays, review purchases, and check harvest safety intervals.',

    roleLab: 'Testing Laboratory',
    roleLabBadge: 'Residue Analysis',
    roleLabDesc: 'Track sample custody, run residue analysis, and publish certified laboratory test reports.',

    roleStaff: 'Agricultural Officer',
    roleStaffBadge: 'Field Verification',
    roleStaffDesc: 'Verify field boundaries, inspect reported crop loss, and issue weather and spray advisories.',

    roleShopkeeper: 'Shopkeeper',
    roleShopkeeperBadge: 'Authorized Retail',
    roleShopkeeperDesc: 'Verify farmer eligibility, run purchase checks against label limits, calculate dosage, and manage stock.',

    roleAdmin: 'Administrator',
    roleAdminBadge: 'System Oversight',
    roleAdminDesc: 'Approve land records and area changes, maintain standards and product catalogues, and view activity history.',

    // Marketplace Card
    marketplaceCardTitle: 'Crop Traceability',
    marketplaceCardDesc:
      'For crop buyers: review verified harvest dates, chemical application status, and residue test results.',
    browseHarvests: 'View Traceable Crops',

    // Footer
    footerDescription: 'Practical guidance for safer crop protection, harvest timing, and crop traceability.',
    footerCopy: 'AgriSafe. All rights reserved.',
    footerCompliance: 'Aligned with CIB&RC label rules & FSSAI MRL standards.',
  },

  kn: {
    // Brand
    systemTitle: 'ಕೃಷಿ ರಾಸಾಯನಿಕ ನಿರ್ವಹಣೆ',
    brandName: 'AgriSafe',
    officialCompliance: 'ಬೆಳೆ ಸಂರಕ್ಷಣೆ ಮತ್ತು ರಾಸಾಯನಿಕ ಸುರಕ್ಷತೆ',

    // Top Nav
    navHome: 'ಮುಖಪುಟ',
    navOverview: 'ಅವಲೋಕನ',
    navCapabilities: 'ಸಾಮರ್ಥ್ಯಗಳು',
    marketplace: 'ಬೆಳೆ ಪತ್ತೆಹಚ್ಚುವಿಕೆ',
    signInLogin: 'ಲಾಗಿನ್',
    getStarted: 'ಪ್ರಾರಂಭಿಸಿ',
    farmerRegister: 'ರೈತರ ನೋಂದಣಿ',
    backToHome: 'ಮುಖಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ',
    backToPortals: 'ಎಲ್ಲಾ ಪೋರ್ಟಲ್‌ಗಳು',
    selectRole: 'ಪೋರ್ಟಲ್ ಆಯ್ಕೆಮಾಡಿ',
    viewAllLogins: 'ಎಲ್ಲಾ ಪೋರ್ಟಲ್‌ಗಳು',
    language: 'ಭಾಷೆ',

    // Hero
    heroTitle: 'ಚುರುಕಾದ ಕೃಷಿ ರಾಸಾಯನಿಕ ನಿರ್ವಹಣೆ',
    heroDescription:
      'ಕೃಷಿ ರಾಸಾಯನಿಕ ಸಿಂಪರಣೆ, ಖರೀದಿ ಅಗತ್ಯತೆಗಳು ಮತ್ತು ಬೆಳೆ ಸುರಕ್ಷತೆಯ ಬಗ್ಗೆ ರೈತರು ಸರಿಯಾದ ನಿರ್ಧಾರಗಳನ್ನು ತೆಗೆದುಕೊಳ್ಳಲು ಸಹಾಯ ಮಾಡುತ್ತದೆ.',
    loginToPortal: 'ಪೋರ್ಟಲ್‌ಗೆ ಲಾಗಿನ್ ಮಾಡಿ',
    learnMore: 'ಇನ್ನಷ್ಟು ತಿಳಿಯಿರಿ',
    heroImageAlt: 'ಕೃಷಿ ಭೂಮಿಯಲ್ಲಿ ರೈತ ಬೆಳೆ ಸಂರಕ್ಷಣೆ ಮಾಡುತ್ತಿರುವುದು',

    // Core Capabilities
    coreCapabilitiesHeading: 'ಪ್ರಮುಖ ಸಾಮರ್ಥ್ಯಗಳು',
    capTimingTitle: 'ಸಿಂಪರಣಾ ಸಮಯ (Application Timing)',
    capTimingDesc:
      'ಹವಾಮಾನ ಪರಿಸ್ಥಿತಿ, ಬೆಳೆ ಬೆಳವಣಿಗೆಯ ಹಂತ ಮತ್ತು ಸುರಕ್ಷತಾ ಅವಧಿಯನ್ನು ಆಧರಿಸಿ ಕೀಟನಾಶಕ ಅಥವಾ ರಸಗೊಬ್ಬರವನ್ನು ಯಾವಾಗ ಬಳಸಬೇಕು ಅಥವಾ ಬಳಸಬಾರದು ಎಂಬ ಮಾರ್ಗದರ್ಶನ.',
    capPurchaseTitle: 'ಖರೀದಿ ಪರಿಶೀಲನೆ (Purchase Verification)',
    capPurchaseDesc:
      'ಖರೀದಿಸುವ ಮೊದಲು ಸಕ್ರಿಯ ಕೃಷಿ ಭೂಮಿಗೆ ಯಾವ ಕೃಷಿ ಉತ್ಪನ್ನಗಳು ಸೂಕ್ತ, ಅಧಿಕೃತ ಮತ್ತು ಸುರಕ್ಷಿತವಾಗಿವೆ ಎಂಬುದನ್ನು ನಿರ್ಧರಿಸಲು ಸಹಾಯ.',

    // Supporting System Capabilities
    systemCapabilitiesHeading: 'ವ್ಯವಸ್ಥೆಯ ಸಾಮರ್ಥ್ಯಗಳು',
    sysCapWeather: 'ಹವಾಮಾನ ಆಧಾರಿತ ಸಲಹೆಗಳು',
    sysCapTracking: 'ಸಿಂಪರಣೆ ಮತ್ತು ಕೊಯ್ಲು ಸುರಕ್ಷತೆ ಟ್ರ್ಯಾಕಿಂಗ್',
    sysCapLab: 'ಪ್ರಯೋಗಾಲಯ ಶೇಷ ವರದಿ',
    sysCapOfficer: 'ಕೃಷಿ ಅಧಿಕಾರಿಗಳ ಪರಿಶೀಲನೆ',
    sysCapTraceability: 'ಬೆಳೆ ಪತ್ತೆಹಚ್ಚುವಿಕೆ (Traceability)',

    // Roles Section
    rolesSectionHeading: 'ನಿಮ್ಮ ಪೋರ್ಟಲ್ ಆಯ್ಕೆಮಾಡಿ',
    rolesSectionSub:
      'ಬೆಳೆ ನಿರ್ವಹಣೆ, ರಾಸಾಯನಿಕ ಪರಿಶೀಲನೆ, ಲ್ಯಾಬ್ ಪರೀಕ್ಷೆ ಅಥವಾ ಕ್ಷೇತ್ರ ಪರಿಶೀಲನೆಗಾಗಿ ನಿಮ್ಮ AgriSafe ಖಾತೆಗೆ ಲಾಗಿನ್ ಮಾಡಿ.',
    enterPortal: 'ಪೋರ್ಟಲ್ ತೆರೆಯಿರಿ',

    // Role Names & Descriptions
    roleFarmer: 'ರೈತರು',
    roleFarmerBadge: 'ಬೆಳೆ ಮತ್ತು ಸಿಂಪರಣೆ',
    roleFarmerDesc: 'ಭೂಮಿ ಮತ್ತು ಬೆಳೆ ವಿವರಗಳು, ಸಿಂಪರಣಾ ವೇಳಾಪಟ್ಟಿ, ಖರೀದಿ ದಾಖಲೆ ಮತ್ತು ಕೊಯ್ಲು ಸುರಕ್ಷತೆಯನ್ನು ನಿರ್ವಹಿಸಿ.',

    roleLab: 'ಪರೀಕ್ಷಾ ಪ್ರಯೋಗಾಲಯ',
    roleLabBadge: 'ಶೇಷ ವಿಶ್ಲೇಷಣೆ',
    roleLabDesc: 'ಮಾದರಿ ದಾಖಲೆ, ಶೇಷ ಪರೀಕ್ಷೆ ಮತ್ತು ಪ್ರಮಾಣೀಕೃತ ಲ್ಯಾಬ್ ವರದಿಗಳನ್ನು ಪ್ರಕಟಿಸಿ.',

    roleStaff: 'ಕೃಷಿ ಅಧಿಕಾರಿಗಳು',
    roleStaffBadge: 'ಕ್ಷೇತ್ರ ಪರಿಶೀಲನೆ',
    roleStaffDesc: 'ಹೊಲ ಪರಿಶೀಲನೆ, ಬೆಳೆ ಹಾನಿ ದೃಢೀಕರಣ ಮತ್ತು ಹವಾಮಾನ ಹಾಗೂ ಸಿಂಪರಣಾ ಸಲಹೆಗಳನ್ನು ನೀಡಿ.',

    roleShopkeeper: 'ಅಂಗಡಿಕಾರರು',
    roleShopkeeperBadge: 'ಅಧಿಕೃತ ಮಾರಾಟ',
    roleShopkeeperDesc: 'ರೈತರ ಪರಿಶೀಲನೆ, ಲೇಬಲ್ ನಿಯಮದಂತೆ ಖರೀದಿ ಪರಿಶೀಲನೆ, ಡೋಸೇಜ್ ಲೆಕ್ಕಾಚಾರ ಮತ್ತು ದಾಸ್ತಾನು ನಿರ್ವಹಿಸಿ.',

    roleAdmin: 'ವ್ಯವಸ್ಥಾಪಕರು (ಅಡ್ಮಿನ್)',
    roleAdminBadge: 'ಆಡಳಿತ ಮೇಲ್ವಿಚಾರಣೆ',
    roleAdminDesc: 'ಭೂ ದಾಖಲೆ ಮತ್ತು ಪ್ರದೇಶ ಬದಲಾವಣೆ ಅನುಮೋದನೆ, ಮಾನದಂಡಗಳು ಹಾಗೂ ಚಟುವಟಿಕೆ ಇತಿಹಾಸವನ್ನು ನಿರ್ವಹಿಸಿ.',

    // Marketplace Card
    marketplaceCardTitle: 'ಬೆಳೆ ಪತ್ತೆಹಚ್ಚುವಿಕೆ',
    marketplaceCardDesc:
      'ಖರೀದಿದಾರರಿಗಾಗಿ: ಪರಿಶೀಲಿಸಿದ ಕೊಯ್ಲು ದಿನಾಂಕಗಳು ಮತ್ತು ಲ್ಯಾಬ್ ಶೇಷ ವರದಿಗಳನ್ನು ವೀಕ್ಷಿಸಿ.',
    browseHarvests: 'ಬೆಳೆ ವಿವರಗಳನ್ನು ನೋಡಿ',

    // Footer
    footerDescription: 'ಸುರಕ್ಷಿತ ಬೆಳೆ ಸಂರಕ್ಷಣೆ, ಕೊಯ್ಲು ಸಮಯ ಮತ್ತು ಬೆಳೆ ಪತ್ತೆಹಚ್ಚುವಿಕೆಗಾಗಿ ಸರಳ ಮಾರ್ಗದರ್ಶನ.',
    footerCopy: 'AgriSafe. ಎಲ್ಲಾ ಹಕ್ಕುಗಳನ್ನು ಕಾಯ್ದಿರಿಸಲಾಗಿದೆ.',
    footerCompliance: 'CIB&RC ಮತ್ತು FSSAI MRL ಮಾನದಂಡಗಳಿಗೆ ಅನುಗುಣವಾಗಿದೆ.',
  },

  hi: {
    // Brand
    systemTitle: 'कृषि रसायन प्रबंधन',
    brandName: 'AgriSafe',
    officialCompliance: 'फसल सुरक्षा और रासायनिक मार्गदर्शन',

    // Top Nav
    navHome: 'होम',
    navOverview: 'परिचय',
    navCapabilities: 'क्षमताएँ',
    marketplace: 'फसल ट्रेसेबिलिटी',
    signInLogin: 'लॉग इन',
    getStarted: 'शुरू करें',
    farmerRegister: 'किसान पंजीकरण',
    backToHome: 'होम पेज पर जाएं',
    backToPortals: 'सभी पोर्टल',
    selectRole: 'पोर्टल चुनें',
    viewAllLogins: 'सभी पोर्टल देखें',
    language: 'भाषा',

    // Hero
    heroTitle: 'स्मार्ट कृषि रसायन प्रबंधन',
    heroDescription:
      'किसानों को कृषि रसायन के छिड़काव, खरीद आवश्यकताओं और फसल सुरक्षा के बारे में सही निर्णय लेने में मदद करना।',
    loginToPortal: 'पोर्टल में लॉग इन करें',
    learnMore: 'और जानें',
    heroImageAlt: 'खेत में फसल सुरक्षा छिड़काव की तैयारी करता किसान',

    // Core Capabilities
    coreCapabilitiesHeading: 'मुख्य क्षमताएँ',
    capTimingTitle: 'छिड़काव का समय (Application Timing)',
    capTimingDesc:
      'मौसम की स्थिति, फसल की अवस्था और सुरक्षा अंतराल के आधार पर कीटनाशक या उर्वरक कब डालें और कब न डालें, इसका मार्गदर्शन।',
    capPurchaseTitle: 'खरीद सत्यापन (Purchase Verification)',
    capPurchaseDesc:
      'खरीदने से पहले यह तय करने में सहायता कि सक्रिय खेती योग्य भूमि के लिए कौन से कृषि उत्पाद उपयुक्त, अधिकृत और सुरक्षित हैं।',

    // Supporting System Capabilities
    systemCapabilitiesHeading: 'प्रणाली की क्षमताएँ',
    sysCapWeather: 'मौसम आधारित सलाह',
    sysCapTracking: 'छिड़काव और कटाई सुरक्षा ट्रैकिंग',
    sysCapLab: 'प्रयोगशाला अवशेष रिपोर्टिंग',
    sysCapOfficer: 'कृषि अधिकारी सत्यापन',
    sysCapTraceability: 'फसल ट्रेसेबिलिटी',

    // Roles Section
    rolesSectionHeading: 'अपना पोर्टल चुनें',
    rolesSectionSub:
      'फसल प्रबंधन, रसायन जांच, लैब परीक्षण या खेत सत्यापन के लिए अपने AgriSafe पोर्टल में साइन इन करें।',
    enterPortal: 'पोर्टल खोलें',

    // Role Names & Descriptions
    roleFarmer: 'किसान',
    roleFarmerBadge: 'खेती और छिड़काव',
    roleFarmerDesc: 'भूमि व फसल विवरण, छिड़काव कार्यक्रम, खरीद रिकॉर्ड और कटाई सुरक्षा अवधि प्रबंधित करें।',

    roleLab: 'परीक्षण प्रयोगशाला',
    roleLabBadge: 'अवशेष विश्लेषण',
    roleLabDesc: 'नमूना हिरासत, अवशेष जांच और प्रमाणित प्रयोगशाला रिपोर्ट जारी करें।',

    roleStaff: 'कृषि अधिकारी',
    roleStaffBadge: 'खेत सत्यापन',
    roleStaffDesc: 'खेत सीमाओं का निरीक्षण, फसल क्षति जांच और मौसम व छिड़काव सलाह जारी करें।',

    roleShopkeeper: 'दुकानदार',
    roleShopkeeperBadge: 'अधिकृत बिक्री',
    roleShopkeeperDesc: 'किसान सत्यापन, लेबल नियमों के अनुसार खरीद जांच, खुराक गणना और स्टॉक प्रबंधित करें।',

    roleAdmin: 'प्रशासक',
    roleAdminBadge: 'प्रणाली निगरानी',
    roleAdminDesc: 'भूमि रिकॉर्ड व क्षेत्र परिवर्तन स्वीकृति, सुरक्षा मानक, उत्पाद सूची और गतिविधि इतिहास देखें।',

    // Marketplace Card
    marketplaceCardTitle: 'फसल ट्रेसेबिलिटी',
    marketplaceCardDesc:
      'फसल खरीदारों के लिए: सत्यापित कटाई तिथियाँ, छिड़काव स्थिति और लैब परीक्षण परिणाम देखें।',
    browseHarvests: 'सत्यापित फसलें देखें',

    // Footer
    footerDescription: 'सुरक्षित फसल संरक्षण, कटाई समय और फसल ट्रेसेबिलिटी के लिए व्यावहारिक मार्गदर्शन।',
    footerCopy: 'AgriSafe. सर्वाधिकार सुरक्षित।',
    footerCompliance: 'CIB&RC और FSSAI MRL मानकों के अनुरूप।',
  },
};

