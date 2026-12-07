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
    systemTitle: 'Smart Pesticide & Fertilizer Management System',
    brandName: 'Smart AgriTrace',
    officialCompliance: 'Official Agricultural Compliance & Traceability',

    // Top Nav
    features: 'Core Features',
    marketplace: 'Buyer Marketplace',
    portalRoles: 'Portal Roles',
    standards: 'CIB&RC & FSSAI Standards',
    signInLogin: 'Sign In / Login',
    farmerRegister: 'Farmer Register',
    backToHome: 'Back to Home',
    selectRole: 'Select Your Role Portal',
    viewAllLogins: 'View All Login Options',
    language: 'Language',

    // Hero
    heroPill: 'Official Agricultural Compliance & Traceability',
    heroTitlePrefix: 'Responsible Crop Protection, ',
    heroTitleHighlight: 'Verified From Field to Table',
    heroDescription:
      'An integrated platform connecting farmers, testing laboratories, government field officers, and input shopkeepers. Ensuring chemical application dosage is strictly calculated on active cultivated land, adhering to official CIB&RC labels, and validated with accredited residue testing.',
    accessPortals: 'Access Role Portals',
    browseMarketplace: 'Public Marketplace',

    // Trust Chips
    statCibrc: '100% CIB&RC Compliance',
    statCibrcDesc: 'Official Registered Labels',
    statLab: 'LC-MS/MS Accredited',
    statLabDesc: 'Residue Safety Testing',
    statArea: 'GPS & Active Area',
    statAreaDesc: 'Damage Verification',

    // Hero Image Card
    activeLandPill: 'Active Cultivated Land Application',
    fieldSafetyTitle: 'Field-Level Application Safety',
    fieldSafetyDesc:
      'Chemical purchases are strictly distinguished from actual field spray logs. Dosages follow active cultivated acreage to prevent over-application.',
    phiBadgeTitle: 'Pre-Harvest Interval (PHI)',
    phiBadgeDesc: 'Automated harvest delay safeguards',

    // Roles Section
    rolesSectionTitle: 'Integrated User Roles',
    rolesSectionHeading: 'Select Your Designated Portal to Sign In',
    rolesSectionSub:
      'Each stakeholder participates in an unbroken chain of custody, ensuring agricultural safety, validation, and fair commerce.',
    enterPortal: 'Sign In to Portal',

    // Role Names & Descriptions
    roleFarmer: 'Farmer Portal',
    roleFarmerBadge: 'Producers & Growers',
    roleFarmerDesc: 'Register land, manage crops, request lab tests, track harvest, and plan applications based on active acreage.',

    roleLab: 'Laboratory Personnel',
    roleLabBadge: 'Quality & Testing',
    roleLabDesc: 'Manage sample testing, LC-MS/MS residue checks, publish certified reports and food safety advice.',

    roleStaff: 'Agricultural Staff',
    roleStaffBadge: 'Field Officers & Experts',
    roleStaffDesc: 'Conduct field inspections, verify crop-failure claims with GPS evidence, and issue advisory guidance.',

    roleShopkeeper: 'Agricultural Shopkeeper',
    roleShopkeeperBadge: 'Input Retailers',
    roleShopkeeperDesc: 'Stock verified products, validate intended uses, calculate dosages, and register authorized sales.',

    roleAdmin: 'System Administrator',
    roleAdminBadge: 'Governance & Security',
    roleAdminDesc: 'Review land verifications, configure food safety standards, approve area changes & inspect audit trails.',

    // Marketplace Card
    marketplaceCardTitle: 'Buyer Crop Marketplace',
    marketplaceCardDesc:
      'Explore verified, lab-tested crops ready for purchase with full chemical spray timelines and downloadable residue certificates.',
    browseHarvests: 'Browse Traceable Harvests',

    // Core Pillars
    pillarsTitle: 'Agricultural Rigor',
    pillarsHeading: 'Designed for Authentic Indian Farming Realities',

    pillarAreaTitle: 'Active Cultivated Area',
    pillarAreaDesc:
      'Dosage calculations strictly adjust if a crop portion suffers partial failure, preventing dangerous over-concentration.',

    pillarLabelTitle: 'CIB&RC Label Strictness',
    pillarLabelDesc:
      'Every pesticide application is validated against registered government labels for targeted pest, dilution, and dosage limits.',

    pillarPhiTitle: 'Pre-Harvest Interval (PHI)',
    pillarPhiDesc:
      'Harvesting cannot be confirmed if the safety breakdown interval of any applied chemical has not safely elapsed.',

    pillarLabTitle: 'LC-MS/MS Residue Testing',
    pillarLabDesc:
      'Accredited testing labs log quantitative pesticide residue levels compared directly with official FSSAI/Codex MRL standards.',

    // Footer
    footerCopy: 'Smart AgriTrace Platform. All rights reserved.',
    footerCompliance: 'Compliant with CIB&RC & FSSAI Standards',
    footerDemo: 'Demo Credentials available for testing across all 5 roles.',
  },

  kn: {
    // Brand
    systemTitle: 'ಸ್ಮಾರ್ಟ್ ಕೀಟನಾಶಕ ಮತ್ತು ರಸಗೊಬ್ಬರ ನಿರ್ವಹಣಾ ವ್ಯವಸ್ಥೆ',
    brandName: 'ಸ್ಮಾರ್ಟ್ ಅಗ್ರಿ-ಟ್ರೇಸ್',
    officialCompliance: 'ಅಧಿಕೃತ ಕೃಷಿ ಅನುಸರಣೆ ಮತ್ತು ಪತ್ತೆಹಚ್ಚುವಿಕೆ',

    // Top Nav
    features: 'ಮುಖ್ಯ ವೈಶಿಷ್ಟ್ಯಗಳು',
    marketplace: 'ಖರೀದಿದಾರರ ಮಾರುಕಟ್ಟೆ',
    portalRoles: 'ಪೋರ್ಟಲ್ ಪಾತ್ರಗಳು',
    standards: 'CIB&RC ಮತ್ತು FSSAI ಮಾನದಂಡಗಳು',
    signInLogin: 'ಸೈನ್ ಇನ್ / ಲಾಗಿನ್',
    farmerRegister: 'ರೈತರ ನೋಂದಣಿ',
    backToHome: 'ಮುಖಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ',
    selectRole: 'ನಿಮ್ಮ ಪಾತ್ರದ ಪೋರ್ಟಲ್ ಆಯ್ಕೆಮಾಡಿ',
    viewAllLogins: 'ಎಲ್ಲಾ ಲಾಗಿನ್ ಆಯ್ಕೆಗಳು',
    language: 'ಭಾಷೆ',

    // Hero
    heroPill: 'ಅಧಿಕೃತ ಕೃಷಿ ಅನುಸರಣೆ ಮತ್ತು ಪಾರದರ್ಶಕತೆ',
    heroTitlePrefix: 'ಜವಾಬ್ದಾರಿಯುತ ಬೆಳೆ ಸಂರಕ್ಷಣೆ, ',
    heroTitleHighlight: 'ಹೊಲದಿಂದ ಗ್ರಾಹಕರ ತಟ್ಟೆಯವರೆಗೆ ಪರಿಶೀಲನೆ',
    heroDescription:
      'ರೈತರು, ಗುಣಮಟ್ಟ ಪರೀಕ್ಷಾ ಪ್ರಯೋಗಾಲಯಗಳು, ಕೃಷಿ ಅಧಿಕಾರಿಗಳು ಮತ್ತು ರಸಗೊಬ್ಬರ ವ್ಯಾಪಾರಿಗಳನ್ನು ಸಂಪರ್ಕಿಸುವ ಸಂಯೋಜಿತ ವ್ಯವಸ್ಥೆ. ರಾಸಾಯನಿಕ ಬಳಕೆಯನ್ನು ಕೇವಲ ಸಕ್ರಿಯ ಕೃಷಿ ಭೂಮಿಗೆ ಮಾತ್ರ ಲೆಕ್ಕಹಾಕಿ, ಅಧಿಕೃತ CIB&RC ಲೇಬಲ್‌ಗಳ ಪ್ರಕಾರ ಮತ್ತು ಲ್ಯಾಬ್ ಪರೀಕ್ಷೆಗಳ ಮೂಲಕ ಸುರಕ್ಷತೆಯನ್ನು ಖಚಿತಪಡಿಸುತ್ತದೆ.',
    accessPortals: 'ಪಾತ್ರ ಪೋರ್ಟಲ್‌ಗಳಿಗೆ ಪ್ರವೇಶಿಸಿ',
    browseMarketplace: 'ಸಾರ್ವಜನಿಕ ಮಾರುಕಟ್ಟೆ',

    // Trust Chips
    statCibrc: '100% CIB&RC ಅನುಸರಣೆ',
    statCibrcDesc: 'ನೋಂದಾಯಿತ ಅಧಿಕೃತ ಲೇಬಲ್‌ಗಳು',
    statLab: 'LC-MS/MS ಮಾನ್ಯತೆ',
    statLabDesc: 'ಕೀಟನಾಶಕ ಶೇಷ ಪರೀಕ್ಷೆ',
    statArea: 'ಜಿಪಿಎಸ್ ಮತ್ತು ಸಕ್ರಿಯ ಪ್ರದೇಶ',
    statAreaDesc: 'ಬೆಳೆ ಹಾನಿ ಪರಿಶೀಲನೆ',

    // Hero Image Card
    activeLandPill: 'ಸಕ್ರಿಯ ಕೃಷಿ ಭೂಮಿಯ ಬಳಕೆ',
    fieldSafetyTitle: 'ಕ್ಷೇತ್ರ ಮಟ್ಟದ ಸಿಂಪರಣಾ ಸುರಕ್ಷತೆ',
    fieldSafetyDesc:
      'ರಾಸಾಯನಿಕ ಖರೀದಿಗಳನ್ನು ನಿಜವಾದ ಹೊಲದ ಸಿಂಪರಣೆಯಿಂದ ಪ್ರತ್ಯೇಕಿಸಲಾಗುತ್ತದೆ. ಅಧಿಕ ಪ್ರಮಾಣದ ಸಿಂಪರಣೆ ತಡೆಗಟ್ಟಲು ಕೇವಲ ಸಕ್ರಿಯ ಬೆಳೆ ಪ್ರದೇಶಕ್ಕೆ ಡೋಸೇಜ್ ಲೆಕ್ಕಹಾಕಲಾಗುತ್ತದೆ.',
    phiBadgeTitle: 'ಕೊಯ್ಲು ಪೂರ್ವ ವಿಶ್ರಾಂತಿ ಅವಧಿ (PHI)',
    phiBadgeDesc: 'ಸ್ವಯಂಚಾಲಿತ ಕೊಯ್ಲು ವಿಳಂಬ ಸುರಕ್ಷತೆ',

    // Roles Section
    rolesSectionTitle: 'ಸಂಯೋಜಿತ ಬಳಕೆದಾರ ಪಾತ್ರಗಳು',
    rolesSectionHeading: 'ಲಾಗಿನ್ ಮಾಡಲು ನಿಮ್ಮ ಗೊತ್ತುಪಡಿಸಿದ ಪೋರ್ಟಲ್ ಆಯ್ಕೆಮಾಡಿ',
    rolesSectionSub:
      'ಪ್ರತಿಯೊಬ್ಬ ಪಾಲುದಾರರೂ ಕೃಷಿ ಸುರಕ್ಷತೆ, ಗುಣಮಟ್ಟ ಪರಿಶೀಲನೆ ಮತ್ತು ನ್ಯಾಯಯುತ ವ್ಯಾಪಾರವನ್ನು ಖಚಿತಪಡಿಸುವ ಸರಪಳಿಯಲ್ಲಿ ಭಾಗವಹಿಸುತ್ತಾರೆ.',
    enterPortal: 'ಪೋರ್ಟಲ್‌ಗೆ ಲಾಗಿನ್ ಮಾಡಿ',

    // Role Names & Descriptions
    roleFarmer: 'ರೈತರ ಪೋರ್ಟಲ್',
    roleFarmerBadge: 'ಬೆಳೆಗಾರರು & ಉತ್ಪಾದಕರು',
    roleFarmerDesc: 'ಭೂಮಿ ನೋಂದಣಿ, ಬೆಳೆ ನಿರ್ವಹಣೆ, ಲ್ಯಾಬ್ ಪರೀಕ್ಷೆ ವಿನಂತಿ, ಕೊಯ್ಲು ಮತ್ತು ಸಕ್ರಿಯ ಪ್ರದೇಶಕ್ಕೆ ಡೋಸೇಜ್ ಯೋಜನೆ.',

    roleLab: 'ಪ್ರಯೋಗಾಲಯ ಸಿಬ್ಬಂದಿ',
    roleLabBadge: 'ಗುಣಮಟ್ಟ ಮತ್ತು ಪರೀಕ್ಷೆ',
    roleLabDesc: 'ಮಾದರಿ ಪರೀಕ್ಷೆ, LC-MS/MS ಕೀಟನಾಶಕ ಶೇಷ ವಿಶ್ಲೇಷಣೆ, ಪ್ರಮಾಣೀಕೃತ ವರದಿಗಳು ಮತ್ತು ಆಹಾರ ಸುರಕ್ಷತಾ ಸಲಹೆ.',

    roleStaff: 'ಕೃಷಿ ಅಧಿಕಾರಿಗಳು & ಸಿಬ್ಬಂದಿ',
    roleStaffBadge: 'ಕ್ಷೇತ್ರ ಅಧಿಕಾರಿಗಳು & ತಜ್ಞರು',
    roleStaffDesc: 'ಸ್ಥಳೀಯ ಕ್ಷೇತ್ರ ತಪಾಸಣೆ, ಜಿಪಿಎಸ್ ಆಧಾರಿತ ಬೆಳೆ ಹಾನಿ ಪರಿಶೀಲನೆ ಮತ್ತು ತಾಂತ್ರಿಕ ಕೃಷಿ ಮಾರ್ಗದರ್ಶನ.',

    roleShopkeeper: 'ಕೃಷಿ ಅಂಗಡಿಕಾರರು',
    roleShopkeeperBadge: 'ರಸಗೊಬ್ಬರ ಚಿಲ್ಲರೆ ವ್ಯಾಪಾರಿಗಳು',
    roleShopkeeperDesc: 'ನೋಂದಾಯಿತ ರಾಸಾಯನಿಕ ದಾಸ್ತಾನು, ಸರಿಯಾದ ಬಳಕೆ ಪರಿಶೀಲನೆ, ಡೋಸೇಜ್ ಲೆಕ್ಕಾಚಾರ ಮತ್ತು ಅಧಿಕೃತ ಮಾರಾಟ.',

    roleAdmin: 'ವ್ಯವಸ್ಥಾಪಕರು (ಅಡ್ಮಿನ್)',
    roleAdminBadge: 'ಆಡಳಿತ ಮತ್ತು ಸುರಕ್ಷತೆ',
    roleAdminDesc: 'ಭೂ ದಾಖಲೆ ಪರಿಶೀಲನೆ, ಆಹಾರ ಸುರಕ್ಷತಾ ಮಾನದಂಡಗಳ ನಿರ್ವಹಣೆ, ಪ್ರದೇಶ ಬದಲಾವಣೆ ಅನುಮೋದನೆ ಮತ್ತು ಲೆಕ್ಕಪರಿಶೋಧನೆ.',

    // Marketplace Card
    marketplaceCardTitle: 'ಖರೀದಿದಾರರ ಬೆಳೆ ಮಾರುಕಟ್ಟೆ',
    marketplaceCardDesc:
      'ರಾಸಾಯನಿಕ ಸಿಂಪರಣೆಯ ಸಂಪೂರ್ಣ ಇತಿಹಾಸ ಮತ್ತು ಡೌನ್‌ಲೋಡ್ ಮಾಡಬಹುದಾದ ಲ್ಯಾಬ್ ಪ್ರಮಾಣಪತ್ರಗಳೊಂದಿಗೆ ಪರಿಶೀಲಿಸಿದ ಬೆಳೆಗಳನ್ನು ಖರೀದಿಸಿ.',
    browseHarvests: 'ಪರಿಶೀಲಿಸಿದ ಬೆಳೆಗಳನ್ನು ನೋಡಿ',

    // Core Pillars
    pillarsTitle: 'ಕೃಷಿ ನಿಖರತೆ',
    pillarsHeading: 'ಭಾರತೀಯ ಕೃಷಿ ವಾಸ್ತವಗಳಿಗೆ ತಕ್ಕಂತೆ ರೂಪಿಸಲಾಗಿದೆ',

    pillarAreaTitle: 'ಸಕ್ರಿಯ ಕೃಷಿ ಪ್ರದೇಶ',
    pillarAreaDesc:
      'ಬೆಳೆಯ ಒಂದು ಭಾಗ ಹಾನಿಗೊಳಗಾದರೆ ಡೋಸೇಜ್ ಲೆಕ್ಕಾಚಾರವು ಸರಿಹೊಂದುತ್ತದೆ, ಇದು ಅಪಾಯಕಾರಿ ಅಧಿಕ ಸಿಂಪರಣೆಯನ್ನು ತಡೆಯುತ್ತದೆ.',

    pillarLabelTitle: 'ಕಟ್ಟುನಿಟ್ಟಾದ ಲೇಬಲ್ ಅನುಸರಣೆ',
    pillarLabelDesc:
      'ಪ್ರತಿಯೊಂದು ಕೀಟನಾಶಕ ಬಳಕೆಯನ್ನು ಕೀಟ, ಪ್ರಮಾಣ ಮತ್ತು ಮಿತಿಗಳಿಗಾಗಿ ಅಧಿಕೃತ ಸರ್ಕಾರಿ ಲೇಬಲ್‌ಗಳೊಂದಿಗೆ ತಾಳೆ ನೋಡಲಾಗುತ್ತದೆ.',

    pillarPhiTitle: 'ಕೊಯ್ಲು ಪೂರ್ವ ವಿಶ್ರಾಂತಿ ಅವಧಿ (PHI)',
    pillarPhiDesc:
      'ಬಳಸಿದ ರಾಸಾಯನಿಕದ ಸುರಕ್ಷಿತ ವಿಘಟನೆಯ ಅವಧಿ ಮುಗಿಯುವವರೆಗೆ ಕೊಯ್ಲನ್ನು ದೃಢೀಕರಿಸಲು ವ್ಯವಸ್ಥೆಯು ಅನುಮತಿಸುವುದಿಲ್ಲ.',

    pillarLabTitle: 'LC-MS/MS ಶೇಷ ಪರೀಕ್ಷೆ',
    pillarLabDesc:
      'ಮಾನ್ಯತೆ ಪಡೆದ ಪರೀಕ್ಷಾ ಪ್ರಯೋಗಾಲಯಗಳು FSSAI / ಕೋಡೆಕ್ಸ್ ಮಾನದಂಡಗಳ ಪ್ರಕಾರ ಕೀಟನಾಶಕ ಶೇಷಗಳ ನಿಖರ ಮಟ್ಟವನ್ನು ಪರೀಕ್ಷಿಸುತ್ತವೆ.',

    // Footer
    footerCopy: 'ಸ್ಮಾರ್ಟ್ ಅಗ್ರಿ-ಟ್ರೇಸ್ ಪ್ಲಾಟ್‌ಫಾರ್ಮ್. ಎಲ್ಲಾ ಹಕ್ಕುಗಳನ್ನು ಕಾಯ್ದಿರಿಸಲಾಗಿದೆ.',
    footerCompliance: 'CIB&RC ಮತ್ತು FSSAI ಮಾನದಂಡಗಳಿಗೆ ಅನುಗುಣವಾಗಿದೆ',
    footerDemo: 'ಎಲ್ಲಾ 5 ಪಾತ್ರಗಳಿಗೆ ಡೆಮೊ ಲಾಗಿನ್ ಲಭ್ಯವಿದೆ.',
  },

  hi: {
    // Brand
    systemTitle: 'स्मार्ट कीटनाशक एवं उर्वरक प्रबंधन प्रणाली',
    brandName: 'स्मार्ट एग्री-ट्रेस',
    officialCompliance: 'आधिकारिक कृषि अनुपालन एवं ट्रेसेबिलिटी',

    // Top Nav
    features: 'मुख्य विशेषताएं',
    marketplace: 'क्रेता बाज़ार',
    portalRoles: 'पोर्टल भूमिकाएँ',
    standards: 'CIB&RC और FSSAI मानक',
    signInLogin: 'साइन इन / लॉग इन',
    farmerRegister: 'किसान पंजीकरण',
    backToHome: 'होम पेज पर वापस जाएं',
    selectRole: 'अपना पोर्टल चुनें',
    viewAllLogins: 'सभी लॉगिन विकल्प',
    language: 'भाषा',

    // Hero
    heroPill: 'आधिकारिक कृषि अनुपालन एवं प्रमाणिकता',
    heroTitlePrefix: 'जिम्मेदार फसल सुरक्षा, ',
    heroTitleHighlight: 'खेत से लेकर थाली तक सत्यापित',
    heroDescription:
      'किसानों, परीक्षण प्रयोगशालाओं, कृषि अधिकारियों और खुदरा विक्रेताओं को जोड़ने वाला एक एकीकृत मंच। यह सुनिश्चित करता है कि रासायनिक छिड़काव की खुराक सक्रिय खेती योग्य क्षेत्र पर आधारित हो और अधिकृत सीआईबी और आरसी लेबलों के अनुसार हो।',
    accessPortals: 'पोर्टल में प्रवेश करें',
    browseMarketplace: 'सार्वजनिक बाज़ार',

    // Trust Chips
    statCibrc: '100% CIB&RC अनुपालन',
    statCibrcDesc: 'आधिकारिक पंजीकृत लेबल',
    statLab: 'LC-MS/MS मान्यता प्राप्त',
    statLabDesc: 'अवशेष सुरक्षा परीक्षण',
    statArea: 'जीपीएस एवं सक्रिय क्षेत्र',
    statAreaDesc: 'फसल क्षति सत्यापन',

    // Hero Image Card
    activeLandPill: 'सक्रिय खेती योग्य भूमि पर अनुप्रयोग',
    fieldSafetyTitle: 'खेत स्तर पर छिड़काव सुरक्षा',
    fieldSafetyDesc:
      'रासायनिक खरीद को वास्तविक खेत छिड़काव से अलग रखा जाता है। अधिक मात्रा से बचने के लिए खुराक की गणना केवल सक्रिय फसल क्षेत्र के अनुसार होती है।',
    phiBadgeTitle: 'कटाई-पूर्व प्रतीक्षा अवधि (PHI)',
    phiBadgeDesc: 'सुरक्षित कटाई विलंब प्रणाली',

    // Roles Section
    rolesSectionTitle: 'एकीकृत उपयोगकर्ता भूमिकाएँ',
    rolesSectionHeading: 'लॉग इन करने के लिए अपना निर्दिष्ट पोर्टल चुनें',
    rolesSectionSub:
      'प्रत्येक हितधारक कृषि सुरक्षा, गुणवत्ता सत्यापन और निष्पक्ष व्यापार को बनाए रखने में महत्वपूर्ण भूमिका निभाता है।',
    enterPortal: 'पोर्टल में लॉग इन करें',

    // Role Names & Descriptions
    roleFarmer: 'किसान पोर्टल',
    roleFarmerBadge: 'उत्पादक एवं किसान',
    roleFarmerDesc: 'भूमि पंजीकरण, फसल चक्र प्रबंधन, लैब परीक्षण अनुरोध, कटाई और सक्रिय क्षेत्र पर खुराक योजना।',

    roleLab: 'प्रयोगशाला कर्मी',
    roleLabBadge: 'गुणवत्ता एवं परीक्षण',
    roleLabDesc: 'नमूना परीक्षण, LC-MS/MS अवशेष विश्लेषण, प्रमाणित रिपोर्ट और खाद्य सुरक्षा सलाह जारी करना।',

    roleStaff: 'कृषि अधिकारी एवं कर्मचारी',
    roleStaffBadge: 'क्षेत्रीय अधिकारी एवं विशेषज्ञ',
    roleStaffDesc: 'खेत निरीक्षण, जीपीएस साक्ष्य के साथ फसल क्षति सत्यापन और तकनीकी कृषि मार्गदर्शन।',

    roleShopkeeper: 'कृषि दुकानदार / विक्रेता',
    roleShopkeeperBadge: 'इनपुट खुदरा विक्रेता',
    roleShopkeeperDesc: 'पंजीकृत रासायनिक स्टॉक, उपयोग सत्यापन, अनुशंसित खुराक गणना और अधिकृत बिक्री रिकॉर्ड।',

    roleAdmin: 'सिस्टम व्यवस्थापक',
    roleAdminBadge: 'प्रशासन एवं सुरक्षा',
    roleAdminDesc: 'भूमि दस्तावेज़ सत्यापन, खाद्य सुरक्षा मानक विन्यास, क्षेत्र परिवर्तन अनुमोदन और ऑडिट लॉग।',

    // Marketplace Card
    marketplaceCardTitle: 'क्रेता फसल बाज़ार',
    marketplaceCardDesc:
      'रासायनिक छिड़काव के पूरे इतिहास और डाउनलोड करने योग्य लैब प्रमाणपत्रों के साथ प्रमाणित फसलें खरीदें।',
    browseHarvests: 'प्रमाणित फसलें देखें',

    // Core Pillars
    pillarsTitle: 'कृषि परिशुद्धता',
    pillarsHeading: 'भारतीय कृषि की वास्तविकताओं के अनुकूल',

    pillarAreaTitle: 'सक्रिय खेती योग्य क्षेत्र',
    pillarAreaDesc:
      'यदि फसल का कुछ हिस्सा क्षतिग्रस्त हो जाता है, तो खुराक केवल बचे हुए स्वस्थ क्षेत्र के लिए पुनर्गणित होती है।',

    pillarLabelTitle: 'सख्त लेबल अनुपालन',
    pillarLabelDesc:
      'प्रत्येक कीटनाशक का उपयोग लक्षित कीट, घोल और खुराक सीमा के लिए पंजीकृत सरकारी लेबलों से जाँचा जाता है।',

    pillarPhiTitle: 'कटाई-पूर्व प्रतीक्षा अवधि (PHI)',
    pillarPhiDesc:
      'जब तक छिड़के गए रसायन की सुरक्षित अपघटन अवधि पूरी नहीं होती, तब तक प्रणाली फसल कटाई की पुष्टि नहीं करती।',

    pillarLabTitle: 'LC-MS/MS अवशेष परीक्षण',
    pillarLabDesc:
      'मान्यता प्राप्त प्रयोगशालाएँ FSSAI / कोडेक्स मानकों के अनुसार कीटनाशक अवशेषों की सटीक मात्रा की पुष्टि करती हैं।',

    // Footer
    footerCopy: 'स्मार्ट एग्री-ट्रेस प्लेटफॉर्म। सर्वाधिकार सुरक्षित।',
    footerCompliance: 'CIB&RC एवं FSSAI मानकों के अनुरूप',
    footerDemo: 'सभी 5 भूमिकाओं के लिए डेमो लॉगिन क्रेडेंशियल्स उपलब्ध हैं।',
  },
};

