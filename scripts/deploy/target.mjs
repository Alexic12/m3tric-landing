// Validates the EAFIT deployment before the workflow requests AWS credentials.
import { pathToFileURL } from 'node:url';

const EAFIT = {
  profile: 'eafit-staging',
  account: '914800441297',
  environment: 'landing-eafit-staging',
  region: 'us-east-2',
  distribution: 'E1EXSNY8BIV6RS',
  bucket: 'm3tric-staging-landing-site-914800441297-us-east-2',
  site: 'https://m3tric.io',
};

export function resolveTarget(profile, { ref, platformUrl = '', bucket, distribution, site } = {}) {
  if (profile !== EAFIT.profile) throw new Error('Unknown deployment profile');
  if (ref !== 'refs/heads/main') throw new Error('Delivery requires refs/heads/main');
  const url = new URL(platformUrl);
  if (url.hostname.replace(/\.$/, '') === 'd3pz2gipvkcx1b.cloudfront.net') {
    throw new Error('EAFIT delivery cannot link to the Flypark platform');
  }
  if (url.protocol !== 'https:' || url.username || url.password || /[\r\n]/.test(platformUrl)
      || !url.hostname.includes('.') || url.hostname.endsWith('.') || /^\d{1,3}(\.\d{1,3}){3}$/.test(url.hostname)
      || /(^|\.)(localhost|local|internal|example|test|invalid)$|(^|\.)example\.(com|net|org)$/.test(url.hostname)) {
    throw new Error('An actual HTTPS platform URL without userinfo is required');
  }
  if (bucket !== undefined || distribution !== undefined || site !== undefined) {
    if (distribution !== EAFIT.distribution) throw new Error('Distribution differs from the observed profile');
    if (bucket !== EAFIT.bucket) throw new Error('Site bucket differs from the selected profile');
    if (site !== EAFIT.site) throw new Error('Site URL differs from the selected profile');
  }
  return { profile, account: EAFIT.account, environment: EAFIT.environment, region: EAFIT.region };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const selected = resolveTarget(process.env.DEPLOYMENT_TARGET, {
    ref: process.env.GITHUB_REF, platformUrl: process.env.PLATFORM_URL,
    ...(process.env.VALIDATE_PUBLISH === 'true' ? {
      bucket: process.env.BUCKET_NAME ?? '', distribution: process.env.DISTRIBUTION_ID, site: process.env.SITE_URL,
    } : {}),
  });
  for (const [key, value] of Object.entries(selected)) console.log(`${key}=${value}`);
}
