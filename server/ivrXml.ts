export interface XmlPrompt {
  lang: 'en' | 'te';
  text: string;
}

export function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function voiceFor(lang: 'en' | 'te'): { language: string; voice: string } {
  if (lang === 'te') {
    return { language: 'te-IN', voice: 'alice' };
  }
  return { language: 'en-IN', voice: 'alice' };
}

export function buildTwimlGather(params: {
  actionUrl: string;
  numDigits?: number;
  finishOnKey?: string;
  timeoutSec?: number;
  prompts: XmlPrompt[];
  fallbackRedirectUrl?: string;
}): string {
  const safeAction = escapeXml(params.actionUrl);
  const numAttr =
    typeof params.numDigits === 'number'
      ? ` numDigits="${params.numDigits}"`
      : '';
  const finishAttr = params.finishOnKey
    ? ` finishOnKey="${escapeXml(params.finishOnKey)}"`
    : '';
  const timeoutAttr = ` timeout="${params.timeoutSec ?? 7}"`;

  const says = params.prompts
    .map((p) => {
      const { language, voice } = voiceFor(p.lang);
      return `    <Say language="${language}" voice="${voice}">${escapeXml(p.text)}</Say>`;
    })
    .join('\n');

  const fallback = params.fallbackRedirectUrl
    ? `\n  <Redirect method="POST">${escapeXml(params.fallbackRedirectUrl)}</Redirect>`
    : '';

  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Gather input="dtmf" method="POST" action="${safeAction}"${numAttr}${finishAttr}${timeoutAttr}>
${says}
  </Gather>${fallback}
</Response>`;
}

export function buildTwimlRecord(params: {
  actionUrl: string;
  prompts: XmlPrompt[];
  maxLengthSec?: number;
}): string {
  const safeAction = escapeXml(params.actionUrl);
  const says = params.prompts
    .map((p) => {
      const { language, voice } = voiceFor(p.lang);
      return `  <Say language="${language}" voice="${voice}">${escapeXml(p.text)}</Say>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
${says}
  <Record action="${safeAction}" method="POST" maxLength="${params.maxLengthSec ?? 60}" finishOnKey="#" playBeep="true" trim="trim-silence" />
  <Redirect method="POST">${safeAction}</Redirect>
</Response>`;
}

export function buildTwimlDial(params: {
  phoneNumber: string;
  prompts: XmlPrompt[];
  afterUrl?: string;
}): string {
  const safeNum = escapeXml(params.phoneNumber);
  const says = params.prompts
    .map((p) => {
      const { language, voice } = voiceFor(p.lang);
      return `  <Say language="${language}" voice="${voice}">${escapeXml(p.text)}</Say>`;
    })
    .join('\n');

  const after = params.afterUrl
    ? `\n  <Redirect method="POST">${escapeXml(params.afterUrl)}</Redirect>`
    : '';

  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
${says}
  <Dial timeout="25">${safeNum}</Dial>${after}
</Response>`;
}

export function buildTwimlHangup(prompts: XmlPrompt[]): string {
  const says = prompts
    .map((p) => {
      const { language, voice } = voiceFor(p.lang);
      return `  <Say language="${language}" voice="${voice}">${escapeXml(p.text)}</Say>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
${says}
  <Hangup />
</Response>`;
}
