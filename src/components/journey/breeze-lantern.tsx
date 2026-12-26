/** A lantern carried by one continuous breeze; shared by the entry and card. */
export default function BreezeLantern({ className = '' }: { className?: string }) {
  return <svg className={`breeze-lantern ${className}`} viewBox="0 0 40 40" fill="none" aria-hidden="true" focusable="false">
    <path className="breeze-lantern-trail" d="M3 25.5C10 19.5 16 30.5 26 26.5C32 24.1 34.3 19.5 31.6 17.3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
    <path d="M7 31C13.2 28 17.7 34 24.6 30.7" stroke="currentColor" strokeOpacity=".42" strokeWidth="1.4" strokeLinecap="round"/>
    <g className="breeze-lantern-paper">
      <path d="M21 7.4C23.7 5.7 29.4 6.5 31.6 8.7L29.1 21.2C27.1 22.4 22.9 21.7 21.5 20L21 7.4Z" fill="currentColor" fillOpacity=".11" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/>
      <path d="M21 7.4C23.6 9.5 28.7 10.2 31.6 8.7M25.9 9.4L24.9 18.9" stroke="currentColor" strokeOpacity=".6" strokeWidth="1.1" strokeLinecap="round"/>
      <path d="M25.3 17.4C25.4 18.7 27.1 19.3 26.4 20.6C26 21.5 24.1 21.3 23.9 20.3C23.7 19.4 24.9 18.8 25.3 17.4Z" fill="#C6A66C"/>
    </g>
  </svg>;
}
