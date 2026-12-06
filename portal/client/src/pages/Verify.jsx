import React from 'react';
import VerifyHandle from '../components/VerifyHandle.jsx';
import { useI18n } from '../i18n.jsx';

// Where a fresh account lands after signing up, and where the navbar banner
// points until the handle is proven.
export default function Verify() {
  const { t } = useI18n();
  return (
    <div className="page">
      <div className="page-kicker">{t('verify.pageKicker')}</div>
      <h1 className="page-title">{t('verify.pageTitle')}</h1>
      <p className="page-sub">{t('verify.pageSub')}</p>
      <VerifyHandle />
    </div>
  );
}
