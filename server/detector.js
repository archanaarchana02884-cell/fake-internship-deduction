import dns from 'node:dns/promises';

const FREE_EMAIL_DOMAINS = new Set([
  'gmail.com', 'yahoo.com', 'yahoo.co.in', 'hotmail.com', 'outlook.com',
  'live.com', 'proton.me', 'protonmail.com', 'yandex.com', 'mail.com',
  'rediffmail.com', 'aol.com', 'icloud.com', 'gmx.com', 'zoho.com',
]);

const DISPOSABLE_EMAIL_DOMAINS = new Set([
  'tempmail.com', 'temp-mail.org', 'guerrillamail.com', 'mailinator.com',
  '10minutemail.com', 'yopmail.com', 'throwawaymail.com', 'sharklasers.com',
  'getnada.com', 'trashmail.com', 'dispostable.com', 'fakeinbox.com',
]);

const URL_SHORTENERS = new Set([
  'bit.ly', 'tinyurl.com', 't.co', 'rb.gy', 'is.gd', 'cutt.ly', 'shorturl.at',
  'ow.ly', 'buff.ly', 'tiny.cc', 'goo.gl', 'lnkd.in', 'rebrand.ly',
]);

const SUSPICIOUS_TLDS = new Set([
  'xyz', 'top', 'click', 'gq', 'tk', 'ml', 'cf', 'ga', 'zip', 'mov',
  'work', 'cam', 'buzz', 'rest', 'loan', 'win', 'monster', 'shop', 'club',
  'support', 'icu', 'info', 'online', 'site', 'website', 'space',
]);

const FREE_FORM_HOSTS = [
  'docs.google.com/forms', 'forms.gle', 'typeform.com', 'jotform.com',
  'airtable.com/shr', 'notion.site', 'wixsite.com', 'blogspot.com',
  'wordpress.com', 'netlify.app', 'vercel.app', 'pages.dev', 'weebly.com',
];

const MAJOR_BRANDS = [
  { name: 'google', domains: ['google.com', 'careers.google.com', 'about.google'] },
  { name: 'microsoft', domains: ['microsoft.com', 'careers.microsoft.com'] },
  { name: 'amazon', domains: ['amazon.com', 'amazon.jobs', 'aboutamazon.com'] },
  { name: 'meta', domains: ['meta.com', 'metacareers.com', 'facebook.com'] },
  { name: 'apple', domains: ['apple.com', 'jobs.apple.com'] },
  { name: 'netflix', domains: ['netflix.com', 'jobs.netflix.com'] },
  { name: 'stripe', domains: ['stripe.com'] },
  { name: 'adobe', domains: ['adobe.com'] },
  { name: 'ibm', domains: ['ibm.com'] },
  { name: 'deloitte', domains: ['deloitte.com'] },
  { name: 'infosys', domains: ['infosys.com'] },
  { name: 'tcs', domains: ['tcs.com'] },
  { name: 'wipro', domains: ['wipro.com'] },
  { name: 'accenture', domains: ['accenture.com'] },
  { name: 'cognizant', domains: ['cognizant.com'] },
  { name: 'oracle', domains: ['oracle.com'] },
  { name: 'salesforce', domains: ['salesforce.com'] },
  { name: 'nvidia', domains: ['nvidia.com'] },
  { name: 'intel', domains: ['intel.com'] },
  { name: 'goldman sachs', domains: ['goldmansachs.com'] },
  { name: 'jpmorgan', domains: ['jpmorgan.com', 'jpmorganchase.com'] },
  { name: 'flipkart', domains: ['flipkart.com', 'flipkartcareers.com'] },
  { name: 'swiggy', domains: ['swiggy.com', 'careers.swiggy.com'] },
  { name: 'zomato', domains: ['zomato.com'] },
];

const CURRENCY_TO_USD = {
  USD: 1,
  EUR: 1.08,
  GBP: 1.27,
  INR: 0.012,
  CAD: 0.74,
  AUD: 0.66,
};

function safeParseUrl(rawUrl) {
  if (!rawUrl || !rawUrl.trim()) return null;
  let candidate = rawUrl.trim();
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }
  try {
    const parsed = new URL(candidate);
    const hadProtocol = /^https?:\/\//i.test(rawUrl.trim());
    return { parsed, hadProtocol, original: rawUrl.trim() };
  } catch {
    return { invalid: true, original: rawUrl.trim() };
  }
}

function getRootDomain(hostname) {
  const parts = hostname.toLowerCase().replace(/^www\./, '').split('.').filter(Boolean);
  if (parts.length <= 2) return parts.join('.');
  const twoPartSuffixes = ['co.in', 'co.uk', 'com.au', 'org.in', 'ac.in', 'co.jp', 'com.br'];
  const tail2 = parts.slice(-2).join('.');
  if (twoPartSuffixes.includes(tail2) && parts.length >= 3) {
    return parts.slice(-3).join('.');
  }
  return parts.slice(-2).join('.');
}

function getEmailDomain(email) {
  if (!email || !email.includes('@')) return null;
  return email.trim().toLowerCase().split('@').pop();
}

function cleanCompanyTokens(company) {
  const stopWords = new Set(['pvt', 'ltd', 'inc', 'llc', 'corp', 'limited', 'private', 'solutions', 'technologies', 'tech', 'services', 'global', 'india', 'group', 'international', 'the', 'and', 'co']);
  return (company || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !stopWords.has(t));
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

async function checkMxRecord(domain) {
  if (!domain || process.env.ENABLE_LIVE_DNS === 'false') {
    return { checked: false, hasMx: null, status: 'skipped' };
  }
  try {
    const lookup = Promise.race([
      dns.resolveMx(domain),
      new Promise((_, reject) => setTimeout(() => reject(new Error('DNS timeout')), 1800)),
    ]);
    const records = await lookup;
    return {
      checked: true,
      hasMx: Array.isArray(records) && records.length > 0,
      recordCount: records?.length || 0,
      status: records?.length > 0 ? 'verified' : 'missing',
    };
  } catch (err) {
    if (err?.code === 'ENOTFOUND' || err?.code === 'ENODATA') {
      return { checked: true, hasMx: false, recordCount: 0, status: 'not_found' };
    }
    return { checked: false, hasMx: null, status: 'unavailable' };
  }
}

export async function analyzeInternship(input, reportedScams = []) {
  const title = (input.title || '').trim();
  const company = (input.company || '').trim();
  const rawUrl = (input.url || '').trim();
  const email = (input.email || '').trim().toLowerCase();
  const description = (input.description || '').trim();
  const stipendMonthly = Number(input.stipendMonthly) || 0;
  const currency = (input.currency || 'USD').toUpperCase();
  const workMode = (input.workMode || 'Remote').trim();
  const paymentRequested = Boolean(input.paymentRequested);

  const textBlob = `${title} ${company} ${description}`.toLowerCase();
  const flags = [];
  const positives = [];

  const categoryScores = {
    financial: { label: 'Financial & Fees', score: 0, max: 35 },
    domain: { label: 'Domain & URL Forensics', score: 0, max: 22 },
    email: { label: 'Recruiter Email Trust', score: 0, max: 18 },
    compensation: { label: 'Offer & Stipend Realism', score: 0, max: 12 },
    language: { label: 'Language & Urgency', score: 0, max: 13 },
  };

  const addFlag = (category, severity, titleText, detail, points) => {
    categoryScores[category].score = Math.min(
      categoryScores[category].max,
      categoryScores[category].score + points
    );
    flags.push({ category, severity, title: titleText, detail, impact: points });
  };

  const addPositive = (titleText, detail) => {
    positives.push({ title: titleText, detail });
  };

  // 1. FINANCIAL & PAYMENT RED FLAGS (Max 35)
  if (paymentRequested) {
    addFlag(
      'financial',
      'critical',
      'Upfront payment explicitly requested',
      'Legitimate employers never ask interns to pay registration, onboarding, or deposit fees.',
      28
    );
  }

  const feePatterns = [
    { regex: /\b(registration|onboarding|application|processing|enrollment|seat\s*confirmation|confirmation)\s*(fee|charge|amount|cost|deposit)/i, label: 'Registration or confirmation fee mentioned', points: 22, severity: 'critical' },
    { regex: /\b(security\s*deposit|refundable\s*(deposit|fee|amount)|training\s*(fee|charge|kit)|certificate\s*fee|kit\s*deposit)/i, label: 'Training/security deposit clause detected', points: 20, severity: 'critical' },
    { regex: /\b(buy\s*(a\s*)?laptop|purchase\s*(equipment|software|kit)|reimburse.*later|advance\s*payment|send\s*money)/i, label: 'Equipment purchase or advance payment request', points: 18, severity: 'critical' },
    { regex: /\b(upi|paytm|gpay|phonepe|gift\s*card|crypto|bitcoin|usdt|wire\s*transfer|western\s*union)\b/i, label: 'Informal or irreversible payment channel referenced', points: 16, severity: 'high' },
    { regex: /\bno\s+fee(\s+is)?\s+(charged|required)|completely\s+free\s+to\s+apply|zero\s+registration\s+fee/i, label: null, positive: 'Explicit no-fee policy stated' },
  ];

  for (const rule of feePatterns) {
    if (rule.regex.test(textBlob)) {
      if (rule.label) {
        addFlag('financial', rule.severity, rule.label, 'Matched known advance-fee internship scam phrasing inside the posting.', rule.points);
      } else if (rule.positive && !paymentRequested) {
        addPositive(rule.positive, 'The posting clearly states candidates are not charged any fee.');
      }
    }
  }

  // 2. DOMAIN & URL FORENSICS (Max 22)
  const urlInfo = safeParseUrl(rawUrl);
  let websiteDomain = null;
  let websiteHost = null;

  if (!rawUrl) {
    addFlag('domain', 'low', 'No official website or offer URL provided', 'Without an official career URL, domain authenticity cannot be independently verified.', 5);
  } else if (urlInfo?.invalid) {
    addFlag('domain', 'medium', 'Malformed or invalid URL syntax', 'The link could not be parsed as a valid web address.', 10);
  } else if (urlInfo?.parsed) {
    const { parsed, hadProtocol } = urlInfo;
    websiteHost = parsed.hostname.toLowerCase();
    websiteDomain = getRootDomain(websiteHost);
    const fullLower = rawUrl.toLowerCase();
    const tld = websiteHost.split('.').pop();

    if (hadProtocol && parsed.protocol === 'http:') {
      addFlag('domain', 'medium', 'Insecure HTTP connection (no HTTPS)', 'Modern legitimate career portals always use encrypted HTTPS.', 6);
    } else {
      addPositive('Uses HTTPS encrypted link', `Offer URL connects over HTTPS (${websiteHost}).`);
    }

    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(websiteHost)) {
      addFlag('domain', 'critical', 'Raw IP address used instead of domain', 'Scam pages frequently hide behind raw IP addresses.', 16);
    }

    if (URL_SHORTENERS.has(websiteHost.replace(/^www\./, ''))) {
      addFlag('domain', 'high', 'URL shortener hides true destination', `Link uses "${websiteHost}" which masks where the application actually goes.`, 12);
    }

    if (FREE_FORM_HOSTS.some((h) => fullLower.includes(h))) {
      addFlag('domain', 'medium', 'Free form or static hosting platform used', 'Be cautious when large companies collect offers solely on Google Forms, Jotform, or free hosts.', 8);
    }

    if (SUSPICIOUS_TLDS.has(tld)) {
      addFlag('domain', 'high', `High-risk domain extension (.${tld})`, `The ".${tld}" TLD is disproportionately used by disposable phishing and fake-job sites.`, 9);
    }

    const hyphenCount = (websiteHost.match(/-/g) || []).length;
    if (hyphenCount >= 2 || websiteHost.split('.').length >= 4) {
      addFlag('domain', 'medium', 'Overly complex or hyphenated domain', `Domain "${websiteHost}" uses excessive hyphens or subdomains often seen in clone sites.`, 7);
    }

    // Check brand impersonation / typosquatting
    const lowerCompany = company.toLowerCase();
    for (const brand of MAJOR_BRANDS) {
      const mentionsBrand = lowerCompany.includes(brand.name) || textBlob.includes(`${brand.name} `) && textBlob.includes('official');
      const isOfficial = brand.domains.some((d) => websiteDomain === d || websiteHost.endsWith(`.${d}`));
      if (mentionsBrand && !isOfficial) {
        addFlag(
          'domain',
          'critical',
          `Possible ${brand.name.charAt(0).toUpperCase() + brand.name.slice(1)} brand impersonation`,
          `Posting claims "${brand.name}", but URL domain "${websiteDomain}" does not match official domains (${brand.domains.join(', ')}).`,
          20
        );
      } else if (mentionsBrand && isOfficial) {
        addPositive('Official brand domain verified', `URL domain "${websiteDomain}" matches known official domains for ${brand.name}.`);
      }

      // Typosquatting check
      if (!isOfficial) {
        const hostLabel = websiteDomain.split('.')[0].replace(/-/g, '');
        const brandCompact = brand.name.replace(/\s+/g, '');
        if (brandCompact.length >= 5 && hostLabel.length >= 5) {
          const dist = levenshtein(hostLabel, brandCompact);
          if (dist > 0 && dist <= 2) {
            addFlag('domain', 'high', `Lookalike / typosquatted domain near "${brand.name}"`, `"${websiteDomain}" closely resembles the legitimate "${brand.domains[0]}" domain.`, 14);
          }
        }
      }
    }

    // Company vs domain mismatch heuristic
    const companyTokens = cleanCompanyTokens(company);
    if (companyTokens.length > 0 && !URL_SHORTENERS.has(websiteHost) && !FREE_FORM_HOSTS.some((h) => fullLower.includes(h))) {
      const domainBase = websiteDomain.split('.')[0];
      const matchesToken = companyTokens.some((tok) => domainBase.includes(tok) || tok.includes(domainBase));
      if (!matchesToken && domainBase.length >= 4 && !flags.some((f) => f.title.includes('impersonation'))) {
        addFlag('domain', 'low', 'Company name does not clearly match URL domain', `Company "${company}" and domain "${websiteDomain}" appear unrelated — verify ownership.`, 5);
      }
    }
  }

  // 3. RECRUITER EMAIL VERIFICATION (Max 18)
  const emailDomain = getEmailDomain(email);
  let dnsResult = { checked: false, hasMx: null, status: 'skipped' };

  if (!email) {
    addFlag('email', 'low', 'No recruiter email address provided', 'Genuine internship offers normally include a verifiable corporate recruiter email.', 4);
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    addFlag('email', 'medium', 'Invalid recruiter email format', `"${email}" is not formatted like a valid email address.`, 8);
  } else {
    if (DISPOSABLE_EMAIL_DOMAINS.has(emailDomain)) {
      addFlag('email', 'critical', 'Disposable temporary email detected', `"${emailDomain}" is a throwaway inbox service commonly used in scams.`, 18);
    } else if (FREE_EMAIL_DOMAINS.has(emailDomain)) {
      addFlag('email', 'high', 'Free personal email provider used for hiring', `Recruiter uses "${emailDomain}" instead of an official company email domain.`, 12);
    } else {
      addPositive('Uses corporate/custom email domain', `Recruiter email uses custom domain "@${emailDomain}".`);
    }

    const emailRoot = getRootDomain(emailDomain);
    if (websiteDomain && !FREE_EMAIL_DOMAINS.has(emailDomain) && !DISPOSABLE_EMAIL_DOMAINS.has(emailDomain)) {
      if (emailRoot !== websiteDomain && !URL_SHORTENERS.has(websiteHost || '') && !FREE_FORM_HOSTS.some((h) => rawUrl.toLowerCase().includes(h))) {
        addFlag('email', 'medium', 'Email domain does not match website domain', `Recruiter email is "@${emailRoot}", whereas offer URL is "${websiteDomain}".`, 9);
      } else if (emailRoot === websiteDomain) {
        addPositive('Email and website domains match', `Both recruiter email and offer URL belong to "${websiteDomain}".`);
      }
    }

    if (/(official|career|hr|talent|jobs|hiring).*\d{2,}|^\d{3,}/i.test(email.split('@')[0])) {
      addFlag('email', 'low', 'Suspicious numeric recruiter email handle', 'Generic handles padded with random digits often indicate spoofed HR accounts.', 4);
    }

    if (!FREE_EMAIL_DOMAINS.has(emailDomain) && !DISPOSABLE_EMAIL_DOMAINS.has(emailDomain)) {
      dnsResult = await checkMxRecord(emailDomain);
      if (dnsResult.checked && dnsResult.hasMx === false) {
        addFlag('email', 'high', 'No mail server (MX) record found for domain', `Domain "${emailDomain}" does not appear configured to receive legitimate email.`, 10);
      } else if (dnsResult.checked && dnsResult.hasMx === true) {
        addPositive('Mail server (MX) record active', `Live DNS verified ${dnsResult.recordCount} MX record(s) for "${emailDomain}".`);
      }
    }
  }

  // 4. COMPENSATION & OFFER REALISM (Max 12)
  const usdMonthly = stipendMonthly * (CURRENCY_TO_USD[currency] || 1);
  if (stipendMonthly > 0) {
    if (usdMonthly >= 12000) {
      addFlag('compensation', 'high', 'Unrealistically high internship stipend', `A monthly stipend equivalent to ~$${Math.round(usdMonthly).toLocaleString()}/mo is far above market norms for internships.`, 10);
    } else if (usdMonthly >= 8500 && workMode.toLowerCase() === 'remote') {
      addFlag('compensation', 'medium', 'Unusually high remote internship payout', `Remote offer lists ~$${Math.round(usdMonthly).toLocaleString()}/mo — verify directly on the company careers site.`, 6);
    } else if (usdMonthly > 0 && usdMonthly <= 7500) {
      addPositive('Stipend within realistic range', `Listed compensation (~$${Math.round(usdMonthly).toLocaleString()}/mo equivalent) aligns with standard internship bands.`);
    }
  }

  if (/\b(earn|make)\s*(\$|₹|rs\.?|usd|inr)?\s*\d{3,5}\s*(per|\/|a)\s*(day|hour)/i.test(textBlob)) {
    addFlag('compensation', 'high', 'Exaggerated daily/hourly income claim', 'High guaranteed daily earnings are a classic hallmark of task and data-entry scams.', 8);
  }

  if (/\b(no\s+interview(\s+required)?|direct\s+selection|skip\s+the\s+.*interview|selected\s+without\s+interview|guaranteed\s+(stipend|job|ppo|placement)|100%\s*placement)\b/i.test(textBlob)) {
    addFlag('compensation', 'high', 'Direct selection / no-interview guarantee', 'Real internships assess candidates through structured technical or behavioral interviews.', 9);
  } else if (/\b(technical\s+interview|coding\s+assessment|hiring\s+manager|code\s+review|mentorship|panel\s+interview)\b/i.test(textBlob)) {
    addPositive('Structured hiring process described', 'Posting references genuine evaluation steps such as interviews, assessments, or mentorship.');
  }

  // 5. LANGUAGE, URGENCY & SENSITIVE DATA SIGNALS (Max 13)
  const urgencyPatterns = [
    { regex: /\b(whatsapp|telegram|signal)\s*(only|number|group|me|chat)?\b|contact\s+only\s+on\s+(whatsapp|telegram)/i, label: 'Off-platform messaging app hiring (WhatsApp/Telegram)', severity: 'high', points: 8, detail: 'Scammers move conversations to WhatsApp/Telegram to evade email filters and moderation.' },
    { regex: /\b(limited\s+seats?|apply\s+within\s+\d+\s*(hour|hr|min)|urgent(ly)?\s+hiring|act\s+(now|immediately)|offer\s+expires\s+in\s+\d+\s*hour|last\s+chance|hurry\s+up)\b/i, label: 'High-pressure urgency tactics', severity: 'medium', points: 5, detail: 'Creates artificial time pressure so candidates skip due diligence.' },
    { regex: /\b(aadhaa?r|pan\s*card|ssn|social\s+security|passport\s*(copy|number)|bank\s*(details|account|otp)|credit\s*card|debit\s*card|cvv|net\s*banking)\b/i, label: 'Sensitive KYC or banking info requested early', severity: 'critical', points: 10, detail: 'Never share Aadhaar, PAN, SSN, passport, OTP, or bank details before a verified offer is signed.' },
  ];

  for (const rule of urgencyPatterns) {
    if (rule.regex.test(textBlob)) {
      addFlag('language', rule.severity, rule.label, rule.detail, rule.points);
    }
  }

  const exclamationCount = (description.match(/!/g) || []).length;
  const upperWords = (description.match(/\b[A-Z]{4,}\b/g) || []).filter((w) => !['HTTP', 'HTML', 'JAVA', 'JSON', 'REST', 'NODE', 'AWS', 'SQL', 'FULL', 'TIME', 'PART', 'USER', 'DATA'].includes(w));
  if (exclamationCount >= 4 || upperWords.length >= 4) {
    addFlag('language', 'low', 'Unprofessional formatting or excessive emphasis', `Detected ${exclamationCount} exclamation mark(s) and ${upperWords.length} ALL-CAPS word(s), unusual for formal HR communication.`, 4);
  }

  if (description.length > 0 && description.length < 40) {
    addFlag('language', 'low', 'Very vague or short job description', 'Insufficient role responsibilities or technical requirements to confirm legitimacy.', 4);
  }

  // 6. COMMUNITY THREAT DATABASE MATCH
  const matchedReports = reportedScams.filter((rep) => {
    const rDomain = (rep.domain || '').toLowerCase();
    const rEmailDomain = (rep.email_domain || '').toLowerCase();
    const rCompany = (rep.company || '').toLowerCase();
    const domainHit = rDomain && websiteDomain && (websiteDomain === rDomain || websiteHost?.includes(rDomain));
    const emailHit = rEmailDomain && emailDomain && emailDomain === rEmailDomain && !FREE_EMAIL_DOMAINS.has(rEmailDomain);
    const companyHit = rCompany && company && rCompany.length >= 4 && company.toLowerCase() === rCompany;
    return domainHit || emailHit || companyHit;
  });

  if (matchedReports.length > 0) {
    addFlag(
      'domain',
      'critical',
      `Matched ${matchedReports.length} community scam alert(s)`,
      `Similar domain, email, or company was previously reported: "${matchedReports[0].reason}"`,
      22
    );
  }

  // Final Weighted Risk Score (0 - 100)
  const rawTotal = Object.values(categoryScores).reduce((sum, c) => sum + c.score, 0);
  const riskScore = Math.max(0, Math.min(100, Math.round(rawTotal)));
  const trustScore = 100 - riskScore;

  let verdict = 'Safe';
  let verdictLabel = 'Likely Genuine';
  let verdictSummary = 'No major scam indicators detected. Still verify the listing directly on the company’s official careers portal before sharing personal documents.';

  if (riskScore >= 60) {
    verdict = 'High Risk';
    verdictLabel = 'Likely Fake / Scam';
    verdictSummary = 'Multiple critical fraud indicators were triggered. Do NOT pay any fee, click shortened links, or share sensitive personal/banking information.';
  } else if (riskScore >= 28) {
    verdict = 'Suspicious';
    verdictLabel = 'Proceed with Caution';
    verdictSummary = 'Several warning signs require independent verification. Cross-check the role, recruiter LinkedIn profile, and official domain before continuing.';
  }

  // Confidence metric based on how many fields were filled
  const providedSignals = [title, company, rawUrl, email, description.length >= 30 ? 'yes' : '', stipendMonthly > 0 ? 'yes' : ''].filter(Boolean).length;
  const confidence = Math.min(98, 42 + providedSignals * 9);

  // Actionable safety recommendations
  const recommendations = [];
  if (paymentRequested || flags.some((f) => f.category === 'financial')) {
    recommendations.push('Never pay registration, training, certificate, or equipment deposit fees for an internship.');
  }
  if (flags.some((f) => f.title.includes('impersonation') || f.title.includes('Lookalike'))) {
    recommendations.push('Visit the company’s official website by typing the address manually instead of clicking links in emails or messages.');
  }
  if (flags.some((f) => f.category === 'email')) {
    recommendations.push('Confirm the recruiter’s identity on LinkedIn and request communication from a verified corporate email address.');
  }
  if (flags.some((f) => f.title.includes('Sensitive KYC'))) {
    recommendations.push('Withhold government IDs (Aadhaar/PAN/SSN/Passport), OTPs, and bank account details until an authenticated offer letter is signed.');
  }
  if (flags.some((f) => f.title.includes('WhatsApp'))) {
    recommendations.push('Refuse off-platform interviews conducted purely via WhatsApp or Telegram chat.');
  }
  if (recommendations.length === 0) {
    recommendations.push('Double-check the exact job ID on the organization’s official careers page.');
    recommendations.push('Keep copies of all written offer terms, mentor contacts, and stipend schedules.');
    recommendations.push('Report any sudden request for money or personal documents immediately.');
  }

  const breakdown = Object.entries(categoryScores).map(([key, val]) => ({
    key,
    category: val.label,
    riskPoints: val.score,
    maxPoints: val.max,
    riskPercent: Math.round((val.score / val.max) * 100),
  }));

  flags.sort((a, b) => {
    const order = { critical: 0, high: 1, medium: 2, low: 3 };
    return (order[a.severity] ?? 4) - (order[b.severity] ?? 4);
  });

  return {
    riskScore,
    trustScore,
    verdict,
    verdictLabel,
    verdictSummary,
    confidence,
    breakdown,
    flags,
    positives,
    recommendations,
    domainInfo: {
      websiteHost,
      websiteDomain,
      emailDomain,
      dns: dnsResult,
      communityMatches: matchedReports.length,
    },
    analyzedAt: new Date().toISOString(),
  };
}
