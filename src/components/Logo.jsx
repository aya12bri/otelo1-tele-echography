export default function Logo({ className = 'h-8 w-8' }) {
    return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
            <rect width="64" height="64" rx="16" fill="#071118" />
            <rect x=".75" y=".75" width="62.5" height="62.5" rx="15.3" fill="none" stroke="#4de8ff" strokeOpacity=".35" strokeWidth="1.5" />
            <path d="M10 47c7-5 15-7.4 22-7.4S47 42 54 47" fill="none" stroke="#4de8ff" strokeWidth="3.4" strokeLinecap="round" />
            <path d="M19 17 32 41.5 45 17" fill="none" stroke="#4de8ff" strokeWidth="2" strokeDasharray="3 4" strokeLinecap="round" opacity=".6" />
            <path d="M41.5 11 32 39" stroke="#f3f7f5" strokeWidth="7.5" strokeLinecap="round" />
            <circle cx="32" cy="41.5" r="5" fill="#ff4d5e" />
        </svg>
    );
}
