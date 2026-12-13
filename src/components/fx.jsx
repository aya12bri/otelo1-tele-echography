/* Site-wide motion helpers built on React Bits components (GSAP based), tuned to the OTELO 1 theme. */
import SplitText from './bits/SplitText.jsx';
import AnimatedContent from './bits/AnimatedContent.jsx';
import SpotlightCard from './bits/SpotlightCard.jsx';
import ShinyText from './bits/ShinyText.jsx';
import Magnet from './bits/Magnet.jsx';
import { useTheme } from '../lib/theme.js';

/** section heading whose words rise in when it scrolls into view (re-splits when the text changes language) */
export function Heading({ children, className = '', as = 'h2' }) {
    return (
        <SplitText key={children} text={children} tag={as} splitType="words" effect="rise" mask delay={45} duration={1}
            textAlign="left" rootMargin="-60px" className={`!block text-left ${className}`} />
    );
}

/** children fade and rise in one after the other when the group scrolls into view */
export function Reveal({ children, className = '', as = 'div', stagger = 0.08, distance = 36, delay = 0 }) {
    return (
        <AnimatedContent as={as} className={className} distance={distance} duration={0.9} stagger={stagger} delay={delay} threshold={0.12}>
            {children}
        </AnimatedContent>
    );
}

/** glass card with a soft cursor spotlight and a glowing edge */
export function Card({ children, className = '', color = 'var(--color-cyan)', ...rest }) {
    const light = useTheme() === 'light';
    return (
        <SpotlightCard theme={light ? 'light' : 'dark'} spotlightColor={color} intensity={light ? 0.35 : 0.14} borderGlow={0.8} spotlightSize={260}
            className={`glass ${className}`}
            style={{ '--spotlight-card-surface': 'transparent', '--spotlight-card-border': 'transparent', '--spotlight-card-shadow': 'none' }} {...rest}>
            {children}
        </SpotlightCard>
    );
}

/** small label with a light sweep */
export function Shine({ children, className = '' }) {
    const light = useTheme() === 'light';
    return <ShinyText text={children} className={className} color={light ? '#0e7490' : '#7fdcec'} shineColor={light ? '#5eead4' : '#ffffff'} speed={3} />;
}

/** button that leans towards the cursor */
export function Magnetic({ children, strength = 4 }) {
    return <Magnet padding={60} magnetStrength={strength}>{children}</Magnet>;
}
