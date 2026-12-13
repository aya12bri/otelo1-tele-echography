/* OTELO 1 mark: the probe held in the robot's ring, sending an ultrasound fan into the skin */
export default function Logo({ className = 'h-8 w-8' }) {
    return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
            <defs>
                <linearGradient id="lg-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#5ff0ff" /><stop offset="1" stopColor="#14b8c8" /></linearGradient>
                <linearGradient id="lg-fan" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" stopOpacity=".95" /><stop offset="1" stopColor="#ffffff" stopOpacity="0" /></linearGradient>
            </defs>
            <rect width="64" height="64" rx="18" fill="url(#lg-bg)" />
            <path d="M32 38 19 56h26z" fill="url(#lg-fan)" opacity=".55" />
            <ellipse cx="32" cy="38" rx="17" ry="6" fill="none" stroke="#04222a" strokeWidth="4" />
            <rect x="26" y="9" width="12" height="30" rx="6" fill="#ffffff" />
            <rect x="26" y="9" width="12" height="9" rx="4.5" fill="#04222a" />
        </svg>
    );
}
