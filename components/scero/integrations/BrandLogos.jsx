'use client'

/* Crisp custom SVG brand logos for all 16 Scero Integration Connectors */
export function ConnectorLogo({ slug, size = 38 }) {
  const wrap = 'rounded-xl flex items-center justify-center shrink-0 border border-[#ececed] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.05)]'
  const style = { width: size, height: size }

  switch (slug) {
    case 'aws':
      return (
        <div className={wrap} style={style}>
          <svg width={size * 0.68} height={size * 0.68} viewBox="0 0 32 32" fill="none">
            <text x="16" y="16" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#232F3E" fontFamily="Inter, sans-serif">aws</text>
            <path d="M6 21.5 C12 26, 20 26, 26 21.5" stroke="#FF9900" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M23.5 20.5 L26.5 21.3 L25.2 24.2" stroke="#FF9900" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      )
    case 'gcp':
      return (
        <div className={wrap} style={style}>
          <svg width={size * 0.68} height={size * 0.68} viewBox="0 0 32 32" fill="none">
            <path d="M16 6 L25 11.2 V20.8 L16 26 L7 20.8 V11.2 Z" stroke="#4285F4" strokeWidth="2.6" fill="#EEF4FF" />
            <circle cx="16" cy="16" r="4" fill="#EA4335" />
            <path d="M16 6 L25 11.2" stroke="#FBBC05" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M7 20.8 L16 26" stroke="#34A853" strokeWidth="2.6" strokeLinecap="round" />
          </svg>
        </div>
      )
    case 'azure':
      return (
        <div className={wrap} style={style}>
          <svg width={size * 0.65} height={size * 0.65} viewBox="0 0 32 32" fill="none">
            <path d="M14.5 6 L6 24 H12.2 L17 13.5 Z" fill="#0078D4" />
            <path d="M17.5 8 L26 24 H13.5 L19.5 19.5 L15.5 14 Z" fill="#50E6FF" />
          </svg>
        </div>
      )
    case 'cloudflare':
      return (
        <div className={wrap} style={style}>
          <svg width={size * 0.68} height={size * 0.68} viewBox="0 0 32 32" fill="none">
            <path d="M9.5 23 H23.5 C25.7 23 27.5 21.3 27.5 19.2 C27.5 17.3 26.1 15.7 24.2 15.5 C23.6 11.8 20.4 9 16.5 9 C13 9 10 11.3 9.1 14.5 C6.8 14.8 5 16.8 5 19.2 C5 21.3 7 23 9.5 23 Z" fill="#F38020" />
            <path d="M22 23 H27 C27.8 23 28.5 22.3 28.5 21.5 C28.5 20.7 27.8 20 27 20 H22" fill="#FAAE40" />
          </svg>
        </div>
      )
    case 'okta':
      return (
        <div className={wrap} style={style}>
          <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 32 32" fill="none">
            <circle cx="16" cy="16" r="10.5" stroke="#007DC1" strokeWidth="5.2" />
          </svg>
        </div>
      )
    case 'entra':
      return (
        <div className={wrap} style={style}>
          <svg width={size * 0.64} height={size * 0.64} viewBox="0 0 32 32" fill="none">
            <path d="M16 5 L27 17.5 L16 27 L5 17.5 Z" fill="#0078D4" />
            <path d="M16 11 L22 17.5 L16 22.5 L10 17.5 Z" fill="#6CE5FF" />
          </svg>
        </div>
      )
    case 'google':
      return (
        <div className={wrap} style={style}>
          <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 32 32" fill="none">
            <path d="M26 16.3 C26 15.5 25.9 14.8 25.8 14.1 H16 V18.3 H21.6 C21.3 19.7 20.5 20.9 19.3 21.7 V24.5 H22.9 C25 22.6 26 19.7 26 16.3 Z" fill="#4285F4" />
            <path d="M16 26.5 C18.8 26.5 21.2 25.6 22.9 24.5 L19.3 21.7 C18.4 22.3 17.3 22.7 16 22.7 C13.3 22.7 11 20.9 10.2 18.4 H6.5 V21.3 C8.2 24.5 11.8 26.5 16 26.5 Z" fill="#34A853" />
            <path d="M10.2 18.4 C10 17.7 9.8 16.9 9.8 16 C9.8 15.1 10 14.3 10.2 13.6 V10.7 H6.5 C5.7 12.3 5.2 14.1 5.2 16 C5.2 17.9 5.7 19.7 6.5 21.3 L10.2 18.4 Z" fill="#FBBC05" />
            <path d="M16 9.3 C17.5 9.3 18.9 9.8 20 10.8 L23 7.8 C21.2 6.1 18.8 5.2 16 5.2 C11.8 5.2 8.2 7.2 6.5 10.7 L10.2 13.6 C11 11.1 13.3 9.3 16 9.3 Z" fill="#EA4335" />
          </svg>
        </div>
      )
    case 'jamf':
      return (
        <div className={wrap} style={style}>
          <svg width={size * 0.64} height={size * 0.64} viewBox="0 0 32 32" fill="none">
            <rect x="6" y="6" width="20" height="20" rx="6" fill="#2A3441" />
            <path d="M19 10 V18.5 C19 20.8 17.4 22 15.2 22 C13.8 22 12.8 21.4 12.2 20.5" stroke="#58B9FF" strokeWidth="2.8" strokeLinecap="round" />
            <circle cx="19" cy="10" r="1.5" fill="#FFFFFF" />
          </svg>
        </div>
      )
    case 'crowdstrike':
      return (
        <div className={wrap} style={style}>
          <svg width={size * 0.68} height={size * 0.68} viewBox="0 0 32 32" fill="none">
            <path d="M5 12 L16 15 L27 9 L21 18 L26 22 L16 20 L8 24 L12 17 Z" fill="#E01F26" />
          </svg>
        </div>
      )
    case 'scero':
      return (
        <div className={wrap} style={style}>
          <svg width={size * 0.65} height={size * 0.65} viewBox="0 0 48 48" fill="none">
            <path d="M24 3 L41 9.6 V22.5 C41 32.8 33.6 40.3 24 44 C14.4 40.3 7 32.8 7 22.5 V9.6 Z" fill="#0064e0" />
            <path d="M15 24 l6.2 6.2 L34 17" stroke="#ffffff" strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      )
    case 'github':
      return (
        <div className={wrap} style={style}>
          <svg width={size * 0.64} height={size * 0.64} viewBox="0 0 32 32" fill="none">
            <circle cx="16" cy="16" r="11" fill="#181717" />
            <circle cx="12.5" cy="12" r="2" fill="#FFFFFF" />
            <circle cx="19.5" cy="12" r="2" fill="#FFFFFF" />
            <circle cx="16" cy="21" r="2" fill="#FFFFFF" />
            <path d="M12.5 14 V16.5 C12.5 18 14 19 16 19 C18 19 19.5 18 19.5 16.5 V14" stroke="#FFFFFF" strokeWidth="2" />
          </svg>
        </div>
      )
    case 'slack':
      return (
        <div className={wrap} style={style}>
          <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 32 32" fill="none">
            <rect x="12" y="5" width="3.5" height="9" rx="1.75" fill="#36C5F0" />
            <rect x="17" y="12" width="9" height="3.5" rx="1.75" fill="#2EB67D" />
            <rect x="16.5" y="18" width="3.5" height="9" rx="1.75" fill="#ECB22E" />
            <rect x="6" y="16.5" width="9" height="3.5" rx="1.75" fill="#E01E5A" />
          </svg>
        </div>
      )
    case 'jira':
      return (
        <div className={wrap} style={style}>
          <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 32 32" fill="none">
            <path d="M16 5 L27 16 L16 27 L11 22 L17 16 L11 10 Z" fill="#0052CC" />
            <path d="M11 10 L17 16 L11 22 L5 16 Z" fill="#2684FF" />
          </svg>
        </div>
      )
    case 'datadog':
      return (
        <div className={wrap} style={style}>
          <svg width={size * 0.64} height={size * 0.64} viewBox="0 0 32 32" fill="none">
            <rect x="5" y="5" width="22" height="22" rx="6" fill="#632CA6" />
            <path d="M9 17 H13 L15 11 L18 21 L20 15 H23" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      )
    case 'workday':
      return (
        <div className={wrap} style={style}>
          <svg width={size * 0.66} height={size * 0.66} viewBox="0 0 32 32" fill="none">
            <path d="M7 12 C10 7.5, 22 7.5, 25 12" stroke="#F68D2E" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M8 15 L11.2 24 L16 16.5 L20.8 24 L24 15" stroke="#005CB9" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      )
    case 'authbridge':
      return (
        <div className={wrap} style={style}>
          <svg width={size * 0.64} height={size * 0.64} viewBox="0 0 32 32" fill="none">
            <path d="M16 4 L26 8.5 V16 C26 22 21.8 26.5 16 28.5 C10.2 26.5 6 22 6 16 V8.5 Z" fill="#0F766E" />
            <path d="M11.5 16.5 L14.8 19.8 L21 13" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      )
    default:
      return (
        <div className={wrap} style={style}>
          <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 32 32" fill="none">
            <circle cx="16" cy="16" r="10" fill="#0064e0" />
            <circle cx="16" cy="16" r="4" fill="#ffffff" />
          </svg>
        </div>
      )
  }
}
