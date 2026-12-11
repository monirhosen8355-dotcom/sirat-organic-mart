interface XMarkProps {
  className?: string
}

const XMark = ({ className }: XMarkProps) => (
  <svg
    className={className}
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 65 33"
    aria-hidden="true"
  >
    <path
      fill="currentColor"
      d="M0 32.8 C18.4 15.1 39.9 2.8 64.8 0 C44.1 3.8 26.7 16.9 11.3 32.8Z M3.4 7.1 L16.1 17.6 L22.8 13.6 L15.4 7Z M23.2 23.5 L33.7 32.8 L45.1 32.8 L29.2 18.8Z"
    />
  </svg>
)

export default XMark
