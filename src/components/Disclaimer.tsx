// frontend/src/components/Disclaimer.tsx
import React from 'react';
import styles from './Disclaimer.module.css';

interface DisclaimerProps {
  /** `banner` is a prominent notice for AI content, `footer` is a small line for every page. */
  variant?: 'banner' | 'footer';
}

const Disclaimer: React.FC<DisclaimerProps> = ({ variant = 'banner' }) => {
  if (variant === 'footer') {
    return (
      <footer className={styles.footer} role="contentinfo">
        MSignalAI is a portfolio project. Information and AI-generated content are for educational purposes
        only, may be delayed or inaccurate, and are not financial or investment advice.
      </footer>
    );
  }

  return (
    <div className={styles.banner} role="note">
      <strong>Not financial advice.</strong> AI-generated analysis can be wrong or incomplete. It is based on
      delayed market data and automated rules, and is not a recommendation to buy or sell any security.
    </div>
  );
};

export default Disclaimer;
