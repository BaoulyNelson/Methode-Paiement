import React from 'react';
import moncashImg from '../assets/logos/moncash.svg';
import natcashImg from '../assets/logos/natcash.svg';
import sogebankGdsImg from '../assets/logos/sogebank-gds.svg';
import sogebankUsdImg from '../assets/logos/sogebank-usd.svg';
import unibankGdsImg from '../assets/logos/unibank-gds.svg';
import unibankUsdImg from '../assets/logos/unibank-usd.svg';
import zelleUsdImg from '../assets/logos/zelle-usd.svg';

interface LogoProps {
  className?: string;
}

export const VisaLogo: React.FC<LogoProps> = ({ className = 'h-5 w-auto' }) => (
  <svg
    viewBox="0 0 64 20"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="Visa"
    role="img"
  >
    <rect width="64" height="20" rx="3" fill="#FFFFFF" />
    <path
      d="M25.6 15.6H22.2L24.3 4.4H27.7L25.6 15.6ZM40.3 4.7C39.6 4.4 38.6 4.1 37.3 4.1C34 4.1 31.7 5.7 31.7 8C31.7 9.7 33.4 10.6 34.7 11.2C36 11.8 36.4 12.2 36.4 12.7C36.4 13.5 35.3 13.9 34.3 13.9C32.9 13.9 32.1 13.7 30.9 13.2L30.4 13L29.9 15.9C30.8 16.3 32.4 16.6 34.1 16.6C37.6 16.6 39.9 15 39.9 12.5C39.9 11.1 39 10.1 36.9 9.2C35.7 8.6 35 8.2 35 7.6C35 7 35.7 6.5 37.1 6.5C38.3 6.5 39.1 6.7 39.8 7L40.1 7.1L40.3 4.7ZM48.9 4.4H46.3C45.5 4.4 44.9 4.6 44.5 5.4L39.6 15.6H43.1C43.1 15.6 43.7 14.1 43.8 13.8H48.1C48.2 14.2 48.5 15.6 48.5 15.6H51.6L48.9 4.4ZM44.8 11.4C45.1 10.7 46.1 8.1 46.1 8.1C46.1 8.1 46.4 7.4 46.5 7L46.7 8C46.7 8 47.4 10.8 47.5 11.4H44.8ZM19.5 4.4L16.2 12L15.8 10.2C15.2 8.4 13.3 6.4 11.2 5.4L14.2 15.6H17.7L23 4.4H19.5Z"
      fill="#1434CB"
    />
    <path
      d="M13.2 4.4H7.8L7.7 4.7C11.9 5.7 14.7 8 15.8 10.9L14.6 5.4C14.4 4.7 13.9 4.4 13.2 4.4Z"
      fill="#F9A51A"
    />
  </svg>
);

export const MastercardLogo: React.FC<LogoProps> = ({ className = 'h-5 w-auto' }) => (
  <svg
    viewBox="0 0 48 30"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="Mastercard"
    role="img"
  >
    <circle cx="17.5" cy="15" r="10.5" fill="#EB001B" />
    <circle cx="30.5" cy="15" r="10.5" fill="#F79E1B" />
    <path
      d="M24 6.72A10.48 10.48 0 0 1 28 15a10.48 10.48 0 0 1-4 8.28A10.48 10.48 0 0 1 20 15a10.48 10.48 0 0 1 4-8.28Z"
      fill="#FF5F00"
    />
  </svg>
);

export const AmexLogo: React.FC<LogoProps> = ({ className = 'h-5 w-auto' }) => (
  <svg
    viewBox="0 0 48 30"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="American Express"
    role="img"
  >
    <rect width="48" height="30" rx="4" fill="#006FCF" />
    <text
      x="24"
      y="18.5"
      textAnchor="middle"
      fill="#FFFFFF"
      fontSize="9.5"
      fontWeight="800"
      fontFamily="system-ui, -apple-system, sans-serif"
      letterSpacing="0.5"
    >
      AMEX
    </text>
  </svg>
);

export const PayPalLogo: React.FC<LogoProps> = ({ className = 'h-5 w-auto' }) => (
  <svg
    viewBox="0 0 64 22"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="PayPal"
    role="img"
  >
    <text
      x="2"
      y="16.5"
      fill="#003087"
      fontSize="14.5"
      fontWeight="800"
      fontStyle="italic"
      fontFamily="system-ui, -apple-system, sans-serif"
    >
      Pay
    </text>
    <text
      x="29"
      y="16.5"
      fill="#0079C1"
      fontSize="14.5"
      fontWeight="800"
      fontStyle="italic"
      fontFamily="system-ui, -apple-system, sans-serif"
    >
      Pal
    </text>
  </svg>
);

export const ApplePayLogo: React.FC<LogoProps> = ({ className = 'h-5 w-auto' }) => (
  <svg
    viewBox="0 0 58 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="Apple Pay"
    role="img"
  >
    <rect x="0.75" y="0.75" width="56.5" height="22.5" rx="4" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.2" />
    <path
      d="M15.8 11.4c0-1.5 1.2-2.2 1.3-2.3-.7-1-1.8-1.2-2.2-1.2-.9-.1-1.8.6-2.3.6-.5 0-1.2-.5-2-.5-1 0-1.9.6-2.5 1.5-1.1 1.9-.3 4.6.8 6.1.5.7 1.1 1.6 1.9 1.5.8 0 1.1-.5 2-.5.9 0 1.2.5 2 .5.8 0 1.4-.7 1.9-1.5.6-.9.8-1.7.9-1.8-.1 0-1.8-.7-1.8-2.4ZM14.3 6.8c.4-.5.7-1.2.6-1.9-.6 0-1.4.4-1.8.9-.4.4-.7 1.2-.6 1.9.7 0 1.4-.4 1.8-.9Z"
      fill="#0F172A"
    />
    <text
      x="22"
      y="16.2"
      fill="#0F172A"
      fontSize="11.5"
      fontWeight="600"
      fontFamily="system-ui, -apple-system, sans-serif"
    >
      Pay
    </text>
  </svg>
);

export const GooglePayLogo: React.FC<LogoProps> = ({ className = 'h-5 w-auto' }) => (
  <svg
    viewBox="0 0 60 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="Google Pay"
    role="img"
  >
    <rect x="0.75" y="0.75" width="58.5" height="22.5" rx="4" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.2" />
    <text
      x="11"
      y="16.2"
      fill="#4285F4"
      fontSize="11.5"
      fontWeight="700"
      fontFamily="system-ui, -apple-system, sans-serif"
    >
      G
    </text>
    <text
      x="22"
      y="16.2"
      fill="#3C4043"
      fontSize="11"
      fontWeight="600"
      fontFamily="system-ui, -apple-system, sans-serif"
    >
      Pay
    </text>
  </svg>
);

export const MoncashLogo: React.FC<LogoProps> = ({ className = 'h-7 w-auto' }) => (
  <img
    src={moncashImg}
    alt="MonCash by Digicel"
    className={`object-contain rounded-sm ${className}`}
  />
);

export const NatcashLogo: React.FC<LogoProps> = ({ className = 'h-7 w-auto' }) => (
  <img
    src={natcashImg}
    alt="NatCash"
    className={`object-contain rounded-sm ${className}`}
  />
);

export const SogebankLogo: React.FC<LogoProps & { variant?: 'gds' | 'usd' }> = ({
  className = 'h-7 w-auto',
  variant = 'gds',
}) => (
  <img
    src={variant === 'usd' ? sogebankUsdImg : sogebankGdsImg}
    alt={variant === 'usd' ? 'Sogebank USD' : 'Sogebank GDS'}
    className={`object-contain rounded-sm ${className}`}
  />
);

export const UnibankLogo: React.FC<LogoProps & { variant?: 'gds' | 'usd' }> = ({
  className = 'h-7 w-auto',
  variant = 'usd',
}) => (
  <img
    src={variant === 'gds' ? unibankGdsImg : unibankUsdImg}
    alt={variant === 'gds' ? 'Unibank GDS' : 'Unibank USD'}
    className={`object-contain rounded-sm ${className}`}
  />
);

export const ZelleLogo: React.FC<LogoProps> = ({ className = 'h-6 w-auto' }) => (
  <img
    src={zelleUsdImg}
    alt="Zelle USD"
    className={`object-contain ${className}`}
  />
);

export const CardBadge: React.FC<{
  brand:
    | 'Visa'
    | 'Mastercard'
    | 'Amex'
    | 'PayPal'
    | 'ApplePay'
    | 'GooglePay'
    | 'Moncash'
    | 'Natcash'
    | 'Sogebank'
    | 'Unibank'
    | 'Zelle';
  className?: string;
}> = ({ brand, className = '' }) => (
  <span
    className={`inline-flex items-center justify-center bg-white border border-[#E2E8F0] rounded-md px-2 py-1 h-7 shrink-0 ${className}`}
  >
    {brand === 'Visa' && <VisaLogo className="h-3.5 w-auto" />}
    {brand === 'Mastercard' && <MastercardLogo className="h-4 w-auto" />}
    {brand === 'Amex' && <AmexLogo className="h-4 w-auto" />}
    {brand === 'PayPal' && <PayPalLogo className="h-4 w-auto" />}
    {brand === 'ApplePay' && <ApplePayLogo className="h-4 w-auto" />}
    {brand === 'GooglePay' && <GooglePayLogo className="h-4 w-auto" />}
    {brand === 'Moncash' && <MoncashLogo className="h-5 w-auto" />}
    {brand === 'Natcash' && <NatcashLogo className="h-5 w-auto" />}
    {brand === 'Sogebank' && <SogebankLogo className="h-5 w-auto" variant="gds" />}
    {brand === 'Unibank' && <UnibankLogo className="h-5 w-auto" variant="usd" />}
    {brand === 'Zelle' && <ZelleLogo className="h-4 w-auto" />}
  </span>
);
