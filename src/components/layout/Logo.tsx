/** IC-IT logo mark (exported from Figma component "Logo / Mark"). */
export function LogoMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size * 0.875} height={size} viewBox="0 0 25 28" fill="none" aria-hidden>
      <path d="M15.8203 27.9789H8.51844C8.51844 19.2589 15.6158 12.1642 24.339 12.1642V19.4633C19.6415 19.4633 15.8203 23.2832 15.8203 27.9789Z" fill="#FF6D19" />
      <path d="M0 19.4643V12.1652C3.01888 12.1652 5.75056 10.6186 7.30912 8.02747L13.5675 11.7881C12.1867 14.0849 10.2306 16.007 7.91105 17.3475C5.51529 18.7319 2.78036 19.4643 0.000812098 19.4643H0Z" fill="#FF6D19" />
      <path d="M12.1694 7.29911C14.1857 7.29911 15.8203 5.66513 15.8203 3.64954C15.8203 1.63395 14.1857 0 12.1694 0C10.153 0 8.51844 1.63395 8.51844 3.64954C8.51844 5.66513 10.153 7.29911 12.1694 7.29911Z" fill="#FF6D19" />
    </svg>
  )
}

export function Logo() {
  return <span className="row" style={{ gap: 8 }}><LogoMark /><b style={{ font: '700 18px/1 var(--font-sans)', letterSpacing: '-0.4px' }}>intercomputer</b><small className="t-mono c-tertiary">portal</small></span>
}
