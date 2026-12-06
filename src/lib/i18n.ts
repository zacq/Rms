export type Lang = 'en' | 'sw';

export const DICT: Record<
  Lang,
  {
    portalTitle: string;
    scamProofBadge: string;
    myHome: string;
    availableUnits: string;
    payNow: string;
    verifyRequest: string;
    repairs: string;
    agreement: string;
    moveOut: string;
    currentBalance: string;
    creditAvailable: string;
    allPaid: string;
    nextDueDate: string;
    statementBreakdown: string;
    rentLabel: string;
    waterLabel: string;
    garbageLabel: string;
    wifiLabel: string;
    payWithMpesa: string;
    expectedBizNotice: string;
    guardianLinkTitle: string;
    guardianLinkDesc: string;
    verifyTitle: string;
    verifySubtitle: string;
    verifyBtn: string;
    reportScamBtn: string;
    agreementAcceptLabel: string;
    agreementScrollHint: string;
    agreementOtpLabel: string;
    agreementSignBtn: string;
    agreementSignedBadge: string;
    ratibaTitle: string;
    ratibaDesc: string;
    waterUsageTitle: string;
    noticesTitle: string;
    languageToggle: string;
  }
> = {
  en: {
    portalTitle: 'Tenant Self-Service Portal',
    scamProofBadge: 'Verified Owner Paybill Only',
    myHome: 'My Home',
    availableUnits: 'Available Units',
    payNow: 'Pay Rent & Bills',
    verifyRequest: 'Verify Request',
    repairs: 'Repairs',
    agreement: 'Agreement',
    moveOut: 'Move-out',
    currentBalance: 'Current Balance Due',
    creditAvailable: 'Credit Carried Forward',
    allPaid: 'Cleared (KSh 0)',
    nextDueDate: 'Next Due Date',
    statementBreakdown: 'Itemised Statement (Rent, Water & Garbage Separate)',
    rentLabel: 'Monthly / Term Rent',
    waterLabel: 'Metered Water',
    garbageLabel: 'Garbage Collection',
    wifiLabel: 'Wi-Fi / Extras',
    payWithMpesa: 'Send M-Pesa STK Prompt',
    expectedBizNotice: 'On your M-Pesa PIN prompt, confirm the exact business name:',
    guardianLinkTitle: 'Pay for My Child (Guardian Link)',
    guardianLinkDesc: 'Share this verified link with a parent or sponsor to pay directly and view receipts.',
    verifyTitle: 'Verify Any Payment Request',
    verifySubtitle: 'Paste any phone number, Paybill, SMS message, or link before sending money.',
    verifyBtn: 'Check Authenticity',
    reportScamBtn: 'Report Scam & Warn Building',
    agreementAcceptLabel: 'I have read and accept the tenancy terms, official paybill rule, and deposit receipt policy.',
    agreementScrollHint: 'Scroll to the bottom of the agreement to unlock acceptance.',
    agreementOtpLabel: 'Enter 6-digit SMS Verification Code (Demo: 482910)',
    agreementSignBtn: 'Sign Electronically',
    agreementSignedBadge: 'Signed & Tamper-Evident (SHA-256)',
    ratibaTitle: 'Set Up M-Pesa Ratiba (Standing Order)',
    ratibaDesc: 'Automate rent on the 1st of every month: Dial *334# → M-Pesa Ratiba → Paybill → Enter official Paybill & Unit Code.',
    waterUsageTitle: 'Metered Water Usage History',
    noticesTitle: 'Official Notices from Management',
    languageToggle: 'Kiswahili',
  },
  sw: {
    portalTitle: 'Tovuti ya Mpangaji',
    scamProofBadge: 'Paybill Rasmi ya Mmiliki Pekee',
    myHome: 'Nyumba Yangu',
    availableUnits: 'Nyumba Wazi',
    payNow: 'Lipa Kodi & Maji',
    verifyRequest: 'Hakiki Ombi',
    repairs: 'Matengenezo',
    agreement: 'Mkataba',
    moveOut: 'Kuhama',
    currentBalance: 'Salio Linalodaiwa',
    creditAvailable: 'Salio la Ziada (Mkopo)',
    allPaid: 'Imelipwa Yote (KSh 0)',
    nextDueDate: 'Tarehe ya Kulipa',
    statementBreakdown: 'Taarifa ya Malipo (Kodi, Maji na Taka Kando)',
    rentLabel: 'Kodi ya Nyumba',
    waterLabel: 'Maji ya Mita',
    garbageLabel: 'Uzoaji wa Taka',
    wifiLabel: 'Wi-Fi / Ziada',
    payWithMpesa: 'Tuma Ombi la M-Pesa STK',
    expectedBizNotice: 'Kwenye ujumbe wa kuingiza PIN ya M-Pesa, hakikisha jina kamili la biashara ni:',
    guardianLinkTitle: 'Lipa kwa Niaba ya Mwanafunzi (Kiungo cha Mzazi)',
    guardianLinkDesc: 'Tuma kiungo hiki salama kwa mzazi au mfadhili alipe moja kwa moja na kuona risiti.',
    verifyTitle: 'Hakiki Ombi Lolote la Malipo',
    verifySubtitle: 'Bandika nambari ya simu, Paybill, ujumbe wa SMS au kiungo kabla ya kutuma pesa.',
    verifyBtn: 'Kagua Uhalali',
    reportScamBtn: 'Ripoti Ulaghai & Onya Wapangaji',
    agreementAcceptLabel: 'Nimesoma na nakubali masharti ya upangaji, sheria ya Paybill rasmi, na risiti za amana.',
    agreementScrollHint: 'Sogeza hadi mwisho wa mkataba ili kuruhusu uthibitisho.',
    agreementOtpLabel: 'Weka Nambari ya Siri ya SMS (Mfano: 482910)',
    agreementSignBtn: 'Saini Kielektroniki',
    agreementSignedBadge: 'Imesainiwa & Salama (SHA-256)',
    ratibaTitle: 'Weka M-Pesa Ratiba (Malipo ya Kila Mwezi)',
    ratibaDesc: 'Lipa kodi moja kwa moja tarehe 1: Piga *334# → M-Pesa Ratiba → Paybill → Weka Paybill rasmi na Nambari ya Nyumba.',
    waterUsageTitle: 'Historia ya Matumizi ya Maji',
    noticesTitle: 'Matangazo Rasmi kutoka Usimamizi',
    languageToggle: 'English',
  },
};
